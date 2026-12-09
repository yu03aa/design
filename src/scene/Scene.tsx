import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Grid,
  Lightformer,
  TransformControls,
} from "@react-three/drei";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { TransformControls as TransformControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import { evaluateCamera } from "../engine/motion";
import {
  applyLayerPose,
  frontDistance,
  setHelperLayer,
} from "../engine/sceneMath";
import { LayerView } from "./LayerView";
import { sceneBridge, type SceneRuntime } from "./bridge";
import { getFinderRect } from "./finder";
import type { Project, Vec3 } from "../model/project";
import { cssColor } from "../styles/tokens";
function Lighting({
  environment,
}: {
  environment: Project["canvas"]["environment"];
}) {
  const colors =
    environment === "sunset"
      ? ["#ffb07b", "#ffdacf"]
      : environment === "night"
        ? ["#80dfff", "#afb4ff"]
        : ["#ffffff", "#e1e8ff"];
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 12]} intensity={2.5} />
      <Environment key={environment} resolution={256} frames={1}>
        <Lightformer
          intensity={5}
          position={[-5, 4, 7]}
          rotation={[0, Math.PI / 4, 0]}
          scale={[3, 10, 1]}
          color={colors[0]}
        />
        <Lightformer
          intensity={3}
          position={[6, 2, 2]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[2, 12, 1]}
          color={colors[1]}
        />
        <Lightformer
          intensity={2}
          position={[0, -5, 6]}
          rotation={[Math.PI / 4, 0, 0]}
          scale={[8, 2, 1]}
        />
        <Lightformer
          intensity={2}
          position={[0, 6, -3]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 2, 1]}
        />
      </Environment>
    </>
  );
}
function Gizmo({ object }: { object: THREE.Group }) {
  const controls = useRef<TransformControlsImpl>(null);
  const mode = useEditor((s) => s.transformMode),
    snap = useEditor((s) => s.snap);
  const start = useRef<{
    position: THREE.Vector3;
    rotation: THREE.Euler;
    scale: THREE.Vector3;
    transform: { position: Vec3; rotation: Vec3; scale: Vec3 };
  } | null>(null);
  useEffect(() => {
    const control = controls.current;
    if (!control) return;
    setHelperLayer(control);
    // three-stdlib keeps its picker raycaster private; it must see helper layer 1.
    const raycaster: unknown = Reflect.get(control, "raycaster");
    if (raycaster instanceof THREE.Raycaster) raycaster.layers.enable(1);
    return () => {
      control.dispose();
      if (sceneBridge.current?.dragging) {
        sceneBridge.current.dragging = false;
        useEditor.getState().commit();
      }
    };
  }, []);
  return (
    <TransformControls
      ref={controls}
      object={object}
      mode={mode}
      size={0.75}
      translationSnap={snap ? 0.1 : null}
      rotationSnap={snap ? Math.PI / 12 : null}
      scaleSnap={snap ? 0.1 : null}
      onMouseDown={() => {
        const s = useEditor.getState(),
          l = s.project.layers.find((l) => l.id === s.selectedId);
        if (!l) return;
        useClock.getState().pause();
        s.begin();
        if (sceneBridge.current) sceneBridge.current.dragging = true;
        start.current = {
          position: object.position.clone(),
          rotation: object.rotation.clone(),
          scale: object.scale.clone(),
          transform: structuredClone(l.transform),
        };
      }}
      onObjectChange={() => {
        const b = start.current,
          s = useEditor.getState();
        if (!b || !s.selectedId) return;
        s.updateLayer(s.selectedId, (l) => {
          for (let i = 0; i < 3; i++) {
            l.transform.position[i] =
              b.transform.position[i] +
              (object.position.getComponent(i) - b.position.getComponent(i)) *
                100;
            l.transform.rotation[i] =
              b.transform.rotation[i] +
              (((object.rotation.toArray()[i] as number) -
                (b.rotation.toArray()[i] as number)) *
                180) /
                Math.PI;
            l.transform.scale[i] = Math.min(
              100,
              Math.max(
                0.01,
                (b.transform.scale[i] * object.scale.getComponent(i)) /
                  b.scale.getComponent(i),
              ),
            );
          }
        });
      }}
      onMouseUp={() => {
        start.current = null;
        if (sceneBridge.current) sceneBridge.current.dragging = false;
        useEditor.getState().commit();
      }}
    />
  );
}
export function Scene() {
  const { gl, scene, camera: rawCamera, size } = useThree();
  const camera = rawCamera as THREE.PerspectiveCamera;
  const project = useEditor((s) => s.project),
    selectedId = useEditor((s) => s.selectedId),
    exporting = useEditor((s) => s.exporting);
  const projectRef = useRef(project);
  projectRef.current = project;
  const [objects] = useState(() => new Map<string, THREE.Group>()),
    [objectVersion, setObjectVersion] = useState(0);
  const register = useCallback(
    (id: string, o: THREE.Group | null) => {
      if (o) objects.set(id, o);
      else objects.delete(id);
      setObjectVersion((n) => n + 1);
    },
    [objects],
  );
  const orbit = useMemo(
    () => new OrbitControls(camera, gl.domElement),
    [camera, gl],
  );
  const pose = useRef({
    mix: project.view.mode === "2d" ? 0 : 1,
    base: new THREE.Vector3(),
    target: new THREE.Vector3(),
    orbitPosition: camera.position.clone(),
    orbitTarget: new THREE.Vector3(),
    previousMode: project.view.mode,
    smoothedBase: camera.position.clone(),
    smoothedTarget: new THREE.Vector3(),
    initialized: false,
  });
  const runtime = useMemo<SceneRuntime>(
    () => ({
      gl,
      scene,
      camera,
      objects,
      size,
      finder: getFinderRect(
        size.width,
        size.height,
        project.canvas.width / project.canvas.height,
      ),
      pending: new Set(),
      errors: new Map(),
      dragging: false,
      update: () => {},
    }),
    [gl, scene, camera, objects],
  );
  const accent = cssColor("--color-accent");
  const selection = useMemo(() => {
    const h = new THREE.BoxHelper(new THREE.Object3D(), accent);
    h.layers.set(1);
    h.visible = false;
    return h;
  }, [accent]);
  const frameColor = cssColor("--color-line-strong");
  const frame = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(12), 3),
    );
    const line = new THREE.LineLoop(
      geometry,
      new THREE.LineBasicMaterial({
        color: frameColor,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    line.frustumCulled = false;
    line.renderOrder = 10000;
    setHelperLayer(line);
    return line;
  }, [frameColor]);
  useLayoutEffect(() => {
    sceneBridge.current = runtime;
    camera.layers.enable(1);
    gl.localClippingEnabled = true;
    scene.add(selection, frame);
    return () => {
      sceneBridge.current = null;
      scene.remove(selection, frame);
      selection.dispose();
      frame.geometry.dispose();
      frame.material.dispose();
    };
  }, [runtime, camera, gl, scene, selection, frame]);
  useEffect(() => {
    orbit.enableDamping = false;
    orbit.enablePan = true;
    orbit.minDistance = 2;
    orbit.maxDistance = 150;
    return () => orbit.dispose();
  }, [orbit]);
  useEffect(() => {
    const changed = () => {
      if (orbit.enabled && !runtime.dragging) {
        const motion = evaluateCamera(
          projectRef.current,
          useClock.getState().phase,
        );
        pose.current.orbitPosition
          .copy(camera.position)
          .sub(new THREE.Vector3(...motion.position));
        pose.current.orbitTarget.copy(orbit.target);
      }
    };
    orbit.addEventListener("change", changed);
    return () => orbit.removeEventListener("change", changed);
  }, [orbit, runtime, camera]);
  runtime.size = size;
  runtime.finder = getFinderRect(
    size.width,
    size.height,
    project.canvas.width / project.canvas.height,
  );
  runtime.update = (phase, delta = 0) => {
    const p = projectRef.current,
      state = pose.current,
      mode = p.view.mode;
    if (mode !== state.previousMode) {
      if (mode === "orbit") {
        const motion = evaluateCamera(p, phase);
        state.orbitPosition
          .copy(camera.position)
          .sub(new THREE.Vector3(...motion.position));
        state.orbitTarget.copy(state.smoothedTarget);
        orbit.target.copy(state.smoothedTarget);
      }
      state.previousMode = mode;
    }
    const goal = mode === "2d" ? 0 : 1;
    // Exponential interpolation reaches 99% in about 600ms.
    state.mix = THREE.MathUtils.lerp(
      state.mix,
      goal,
      1 - Math.exp(-Math.max(0, delta) * 8),
    );
    if (Math.abs(state.mix - goal) < 0.0001) state.mix = goal;
    const evaluated = evaluateCamera(p, phase);
    p.layers.forEach((layer, index) => {
      const object = objects.get(layer.id);
      if (
        !object ||
        (runtime.dragging && layer.id === useEditor.getState().selectedId)
      )
        return;
      applyLayerPose(object, layer, index, p, phase, state.mix);
    });
    const distance = frontDistance(p, camera.fov, size.height, runtime.finder);
    const centerZ = (((p.layers.length - 1) * p.view.depth) / 200) * state.mix;
    state.target.set(0, 0, centerZ);
    state.base.set(
      -distance * 0.42 * state.mix,
      distance * 0.2 * state.mix,
      distance + centerZ,
    );
    const orbiting = mode === "orbit";
    orbit.enabled =
      orbiting && !runtime.dragging && !useEditor.getState().exporting;
    if (orbiting) {
      state.base.copy(state.orbitPosition);
      state.target.copy(state.orbitTarget);
    }
    if (!state.initialized || orbiting) {
      state.smoothedBase.copy(state.base);
      state.smoothedTarget.copy(state.target);
      state.initialized = true;
    } else if (delta > 0) {
      const alpha = 1 - Math.exp(-delta * 12);
      state.smoothedBase.lerp(state.base, alpha);
      state.smoothedTarget.lerp(state.target, alpha);
      if (state.smoothedBase.distanceTo(state.base) < 0.00001)
        state.smoothedBase.copy(state.base);
      if (state.smoothedTarget.distanceTo(state.target) < 0.00001)
        state.smoothedTarget.copy(state.target);
    }
    camera.position
      .copy(state.smoothedBase)
      .add(new THREE.Vector3(...evaluated.position));
    camera.lookAt(
      state.smoothedTarget.clone().add(new THREE.Vector3(...evaluated.target)),
    );
    camera.updateMatrixWorld();
    const rect = runtime.finder,
      vertices = frame.geometry.attributes.position;
    const corners = [
      [rect.x, rect.y],
      [rect.x + rect.width, rect.y],
      [rect.x + rect.width, rect.y + rect.height],
      [rect.x, rect.y + rect.height],
    ];
    corners.forEach(([x, y], i) => {
      const point = new THREE.Vector3(
        (x / size.width) * 2 - 1,
        1 - (y / size.height) * 2,
        -0.9,
      ).unproject(camera);
      vertices.setXYZ(i, point.x, point.y, point.z);
    });
    vertices.needsUpdate = true;
    const selected = objects.get(useEditor.getState().selectedId ?? "");
    selection.visible =
      Boolean(selected?.visible) && !useEditor.getState().exporting;
    if (selected && selection.visible) {
      selected.updateWorldMatrix(true, true);
      selection.setFromObject(selected);
    }
  };
  useFrame((_state, delta) => {
    if (!useEditor.getState().exporting) {
      useClock.getState().tick(delta, projectRef.current.loop.duration);
      runtime.update(useClock.getState().phase, delta);
    }
  });
  // objectVersion ensures newly registered objects can immediately receive a gizmo.
  void objectVersion;
  const selected = objects.get(selectedId ?? "");
  return (
    <>
      <color attach="background" args={[cssColor("--color-workspace")]} />
      <Lighting environment={project.canvas.environment} />
      <Grid
        args={[100, 100]}
        position={[0, 0, -0.08]}
        rotation={[Math.PI / 2, 0, 0]}
        cellSize={0.5}
        sectionSize={2.5}
        cellColor={cssColor("--color-grid-minor")}
        sectionColor={cssColor("--color-grid-major")}
        fadeDistance={65}
        fadeStrength={1.5}
        infiniteGrid
        onUpdate={setHelperLayer}
        side={THREE.DoubleSide}
      />
      {project.layers.map((l, i) => (
        <LayerView
          key={l.id}
          layer={l}
          project={project}
          index={i}
          register={register}
        />
      ))}
      {selected && selected.visible && !exporting && (
        <Gizmo key={selectedId} object={selected} />
      )}
    </>
  );
}
