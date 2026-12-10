import { WorkspaceGrid } from "./WorkspaceGrid";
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
  Html,
  Lightformer,
  TransformControls,
  useFBO,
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
  centerCameraOnFinder,
  fitFinderDistance,
  setHelperLayer,
} from "../engine/sceneMath";
import { Contact } from "./Contact";
import { expoOut, layerTransition, reducedMotion } from "../engine/transitions";
import { LayerView } from "./LayerView";
import { sceneBridge, type SceneRuntime } from "./bridge";
import { getFinderRect } from "./finder";
import type { Project, Vec3 } from "../model/project";
import { viewportNumber, viewportTokens, token } from "../styles/tokens";
import { renderTransmission, TransmissionBuffer } from "./transmission";
function Lighting({
  environment,
}: {
  environment: Project["canvas"]["environment"];
}) {
  const { scene } = useThree();
  const intensity = useRef(1);
  useEffect(() => {
    intensity.current = 0;
  }, [environment]);
  useFrame((_, delta) => {
    if (useEditor.getState().exporting) intensity.current = 1;
    intensity.current = Math.min(1, intensity.current + delta / 0.4);
    scene.environmentIntensity =
      intensity.current * (useEditor.getState().project.canvas.intensity ?? 1);
  });
  const night = environment === "night",
    sunset = environment === "sunset";
  const keyColor = night ? "#5ad8ff" : sunset ? "#ffb07b" : "#ffffff";
  const rimColor = night ? "#8a7bff" : sunset ? "#ffdacf" : "#ffffff";
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 12]} intensity={1.5} />
      <Environment key={environment} resolution={512} frames={1}>
        <mesh scale={100}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshBasicMaterial
            color={night ? "#070b10" : sunset ? "#3a2218" : "#2a2c30"}
            side={THREE.BackSide}
          />
        </mesh>
        <Lightformer
          intensity={night ? 14 : sunset ? 12 : 10}
          position={[-6, 5, 6]}
          scale={night ? [0.5, 12, 1] : [6, 4, 1]}
          color={keyColor}
          onUpdate={(o) => o.lookAt(0, 0, 0)}
        />
        <Lightformer
          intensity={night ? 10 : 14}
          position={[7, 2, -2]}
          scale={[0.6, 12, 1]}
          color={rimColor}
          onUpdate={(o) => o.lookAt(0, 0, 0)}
        />
        <Lightformer
          intensity={4}
          position={[0, 8, 0]}
          scale={[12, 3, 1]}
          onUpdate={(o) => o.lookAt(0, 0, 0)}
        />
        <Lightformer
          intensity={3}
          position={[0, -6, 4]}
          scale={[10, 1.5, 1]}
          onUpdate={(o) => o.lookAt(0, 0, 0)}
        />
      </Environment>
    </>
  );
}

function Gizmo({ object }: { object: THREE.Group }) {
  const controls = useRef<TransformControlsImpl>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const resume = useRef(false);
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
    control.traverse((child) => {
      if (!(child instanceof THREE.Mesh || child instanceof THREE.Line)) return;
      const axis = child.name.toLowerCase();
      if (!["x", "y", "z"].includes(axis)) return;
      const color = String(token(`semantic.color.viewport.gizmo-${axis}`));
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      materials.forEach((m) => {
        if ("color" in m && m.color instanceof THREE.Color) m.color.set(color);
      });
    });
    // three-stdlib keeps its picker raycaster private; it must see helper layer 1.
    const raycaster: unknown = Reflect.get(control, "raycaster");
    if (raycaster instanceof THREE.Raycaster) raycaster.layers.enable(1);
    return () => {
      clearTimeout(resumeTimer.current);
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
      scaleSnap={snap ? 0.05 : null}
      onMouseDown={() => {
        const s = useEditor.getState(),
          l = s.project.layers.find((l) => l.id === s.selectedId);
        if (!l) return;
        clearTimeout(resumeTimer.current);
        resume.current = useClock.getState().playing;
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
        if (resume.current && !reducedMotion())
          resumeTimer.current = setTimeout(() => {
            if (
              !useEditor.getState().exporting &&
              !sceneBridge.current?.dragging
            )
              useClock.getState().play();
          }, 1500);
      }}
    />
  );
}
function LayerAnnotation({
  object,
  project,
  id,
}: {
  object?: THREE.Group;
  project: Project;
  id: string;
}) {
  const group = useRef<THREE.Group>(null),
    text = useRef<HTMLSpanElement>(null);
  const layer = project.layers.find((l) => l.id === id),
    box = useMemo(() => new THREE.Box3(), []);
  useFrame(() => {
    if (!object || !group.current || !text.current) return;
    box.setFromObject(object);
    group.current.position.set(
      box.max.x,
      (box.min.y + box.max.y) / 2,
      box.max.z,
    );
    text.current.textContent = `${String(project.layers.findIndex((l) => l.id === id) + 1).padStart(2, "0")} · ${layer?.name} · z ${Math.round(object.position.z * 100)}px`;
  });
  return (
    <group ref={group}>
      <Html className="layer-annotation">
        <i />
        <span ref={text} />
      </Html>
    </group>
  );
}
function ObjectBrackets({
  object,
  layerKind,
}: {
  object?: THREE.Group;
  layerKind?: string;
}) {
  const group = useRef<THREE.Group>(null),
    element = useRef<HTMLDivElement>(null);
  const { camera, size } = useThree();
  const box = useMemo(() => new THREE.Box3(), []);
  useFrame(() => {
    if (!object || !group.current || !element.current) return;
    box.setFromObject(object);
    const corners = [box.min.x, box.max.x].flatMap((x) =>
      [box.min.y, box.max.y].flatMap((y) =>
        [box.min.z, box.max.z].map((z) =>
          new THREE.Vector3(x, y, z).project(camera),
        ),
      ),
    );
    const minX = Math.min(...corners.map((p) => p.x)),
      maxX = Math.max(...corners.map((p) => p.x)),
      minY = Math.min(...corners.map((p) => p.y)),
      maxY = Math.max(...corners.map((p) => p.y));
    group.current.position.copy(
      new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, 0).unproject(
        camera,
      ),
    );
    element.current.style.width = `${((maxX - minX) * size.width) / 2}px`;
    element.current.style.height = `${((maxY - minY) * size.height) / 2}px`;
  });
  if (!["object3d", "type3d"].includes(layerKind ?? "")) return null;
  return (
    <group ref={group}>
      <Html center>
        <div className="object-brackets" ref={element}>
          {["top-left", "top-right", "bottom-left", "bottom-right"].map((c) => (
            <i key={c} className={c} />
          ))}
        </div>
      </Html>
    </group>
  );
}
export function Scene() {
  const { gl, scene, camera: rawCamera, size } = useThree();
  const camera = rawCamera as THREE.PerspectiveCamera;
  const transmission = useFBO(1, 1, {
    samples: 0,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
  });
  const project = useEditor((s) => s.project),
    selectedId = useEditor((s) => s.selectedId),
    exporting = useEditor((s) => s.exporting),
    hoveredId = useEditor((s) => s.hoveredId);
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
  const contacts = useMemo(() => new Map<string, THREE.Group>(), []);
  const pose = useRef({
    mix: 0,
    elapsed: 0,
    intro: true,
    revision: useEditor.getState().loadRevision,
    layerMix: new Map<string, number>(),
    fromMix: new Map<string, number>(),
    cameraFrom: 0,
    base: new THREE.Vector3(),
    target: new THREE.Vector3(),
    orbitPosition: camera.position.clone(),
    orbitTarget: new THREE.Vector3(),
    previousMode: project.view.mode,
    orbitPending: true,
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
      updateTransmission: (view, width, height) =>
        renderTransmission(gl, scene, view, transmission, width, height),
    }),
    [gl, scene, camera, objects, transmission],
  );
  const accent = String(token("semantic.color.viewport.selection-outline"));
  const selection = useMemo(() => {
    const h = new THREE.BoxHelper(new THREE.Object3D(), accent);
    h.layers.set(1);
    h.visible = false;
    return h;
  }, [accent]);
  const frameColor = "#ffffff";
  const outlines = useMemo(() => new Map<string, THREE.BoxHelper>(), []);
  useEffect(() => {
    objects.forEach((object, id) => {
      const line = new THREE.BoxHelper(object, frameColor);
      setHelperLayer(line);
      line.material.transparent = true;
      line.material.opacity = 0.35;
      line.material.depthWrite = false;
      outlines.set(id, line);
      scene.add(line);
    });
    return () => {
      outlines.forEach((line) => {
        scene.remove(line);
        line.dispose();
      });
      outlines.clear();
    };
  }, [objectVersion, objects, outlines, frameColor, scene]);
  const depthAxis = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, 1),
    ]);
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: "white",
        transparent: true,
        opacity: 0.25,
      }),
    );
    setHelperLayer(line);
    return line;
  }, []);
  useEffect(
    () => () => {
      depthAxis.geometry.dispose();
      depthAxis.material.dispose();
    },
    [depthAxis],
  );
  const crosses = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let x = -50; x <= 50; x += 2.5)
      for (let y = -50; y <= 50; y += 2.5) {
        points.push(
          new THREE.Vector3(x - 0.02, y, 0),
          new THREE.Vector3(x + 0.02, y, 0),
          new THREE.Vector3(x, y - 0.02, 0),
          new THREE.Vector3(x, y + 0.02, 0),
        );
      }
    const line = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({
        color: "white",
        opacity: 0.1,
        transparent: true,
        depthWrite: false,
      }),
    );
    setHelperLayer(line);
    return line;
  }, []);
  useEffect(
    () => () => {
      crosses.geometry.dispose();
      crosses.material.dispose();
    },
    [crosses],
  );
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
        opacity: 0.4,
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
    orbit.minPolarAngle = THREE.MathUtils.degToRad(5);
    orbit.maxPolarAngle = THREE.MathUtils.degToRad(175);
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
          .sub(new THREE.Vector3(...motion.position))
          .sub(pose.current.smoothedTarget)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), -motion.yaw)
          .add(pose.current.smoothedTarget);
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
    if (
      mode !== state.previousMode ||
      state.revision !== useEditor.getState().loadRevision
    ) {
      state.intro = state.revision !== useEditor.getState().loadRevision;
      if (state.revision !== useEditor.getState().loadRevision) {
        state.layerMix.clear();
        state.mix = 0;
        state.revision = useEditor.getState().loadRevision;
      }
      state.fromMix = new Map(state.layerMix);
      state.cameraFrom = state.mix;
      state.elapsed = 0;
      if (mode === "orbit") {
        state.orbitPending = true;
        const motion = evaluateCamera(p, phase);
        state.orbitPosition
          .copy(camera.position)
          .sub(new THREE.Vector3(...motion.position))
          .sub(state.smoothedTarget)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), -motion.yaw)
          .add(state.smoothedTarget);
        state.orbitTarget.copy(state.smoothedTarget);
        orbit.target.copy(state.smoothedTarget);
      }
      state.previousMode = mode;
    }
    const goal = mode === "2d" ? 0 : 1;
    state.elapsed += Math.max(0, delta);
    const settled = useEditor.getState().exporting || reducedMotion();
    state.mix = settled
      ? goal
      : THREE.MathUtils.lerp(
          state.cameraFrom,
          goal,
          expoOut(
            state.elapsed /
              (viewportNumber("camera.transition-duration") / 1000),
          ),
        );
    const evaluated = evaluateCamera(p, phase);
    const artworkCorners: THREE.Vector3[] = [];
    p.layers.forEach((layer, index) => {
      const object = objects.get(layer.id);
      if (
        !object ||
        (runtime.dragging && layer.id === useEditor.getState().selectedId)
      )
        return;
      const mix = settled
        ? goal
        : layerTransition(
            state.elapsed,
            index,
            p.layers.length,
            state.fromMix.get(layer.id) ?? 0,
            goal,
            state.intro,
          );
      state.layerMix.set(layer.id, mix);
      if (layer.visible && (mode !== "2d" || state.mix > 0.0001)) {
        // Fit a motion envelope, so automatic framing does not pump with phase.
        applyLayerPose(
          object,
          {
            ...layer,
            ...(layer.kind === "type3d" ? { sliceWave: false } : {}),
            motion: { ...layer.motion, preset: "none" },
          },
          index,
          p,
          0,
          mix,
        );
        object.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(object);
        const radius = box.getSize(new THREE.Vector3()).length() / 2;
        const amplitude =
          layer.motion.preset === "none"
            ? 0
            : ["sway", "spin"].includes(layer.motion.preset)
              ? radius *
                Math.sin(
                  THREE.MathUtils.degToRad(
                    layer.motion.preset === "spin"
                      ? 30
                      : layer.motion.amplitude,
                  ),
                )
              : layer.motion.preset === "pulse"
                ? (radius * layer.motion.amplitude) / 100
                : layer.motion.amplitude / 100;
        box.expandByScalar(
          amplitude +
            (layer.kind === "type3d" && layer.sliceWave
              ? Math.abs(layer.sliceOffset) / 100
              : 0),
        );
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z])
              artworkCorners.push(new THREE.Vector3(x, y, z));
      }
      applyLayerPose(object, layer, index, p, phase, mix);
      // Hover displacement is editor-only. Export always uses the pure pose above.
      const editor = useEditor.getState();
      const hoverGoal =
        !editor.exporting && editor.hoveredId === layer.id && mode === "explode"
          ? 1
          : 0;
      const hoverMix = THREE.MathUtils.lerp(
        object.userData.hoverMix ?? 0,
        hoverGoal,
        delta > 0 ? 1 - Math.exp(-delta * (hoverGoal ? 20 : 13)) : 1,
      );
      object.userData.hoverMix = hoverMix;
      if (!editor.exporting) {
        object.position.z += hoverMix * 0.1;
        object.scale.multiplyScalar(1 + hoverMix * 0.015);
        const focus = editor.hoveredId ?? editor.selectedId;
        if (mode === "explode" && focus && layer.id !== focus)
          object.traverse((child) => {
            if (child instanceof THREE.Mesh)
              (Array.isArray(child.material)
                ? child.material
                : [child.material]
              ).forEach((m) => (m.opacity *= 0.85));
          });
      }
      const contact = contacts.get(layer.id);
      if (contact) {
        let receiver = index - 1;
        while (
          receiver > 0 &&
          ["object3d", "type3d"].includes(p.layers[receiver].kind)
        )
          receiver--;
        applyLayerPose(contact, p.layers[receiver], receiver, p, phase, mix);
        contact.position.x = object.position.x;
        contact.position.y = object.position.y;
        contact.position.z += 0.06;
        contact.visible = layer.visible;
        contact.traverse((child) => {
          if (child instanceof THREE.Mesh)
            child.material.opacity =
              layer.opacity * (child.renderOrder === 901 ? 0.5 : 0.28);
        });
      }
      const outline = outlines.get(layer.id);
      if (outline) {
        outline.visible =
          layer.visible && mode === "explode" && state.mix > 0.01;
        if (outline.visible) outline.setFromObject(object);
      }
    });
    const floorZ = viewportNumber("grid.plane-z") / 100;
    crosses.position.z = floorZ + 0.001;
    depthAxis.visible =
      useEditor.getState().depthPreview && !useEditor.getState().exporting;
    depthAxis.position.set(p.canvas.width / 200 + 0.3, 0, 0);
    depthAxis.scale.z = Math.max(
      0.01,
      (((p.layers.length - 1) * p.view.depth) / 100) * state.mix,
    );
    const front = viewportTokens.camera["view-2d"].$value,
      exploded = viewportTokens.camera["view-explode"].$value;
    camera.fov = THREE.MathUtils.lerp(front.fov, exploded.fov, state.mix);
    centerCameraOnFinder(camera, size, runtime.finder);
    camera.updateProjectionMatrix();
    let distance = frontDistance(p, camera.fov, size.height, runtime.finder);
    const centerZ =
      p.layers.reduce(
        (sum, l, i) => sum + ((i * p.view.depth + l.z) * state.mix) / 100,
        0,
      ) / p.layers.length;
    state.target.set(0, 0, centerZ);
    const yaw = THREE.MathUtils.degToRad(exploded.yaw) * state.mix,
      pitch = THREE.MathUtils.degToRad(exploded.pitch) * state.mix;
    if (artworkCorners.length)
      distance = THREE.MathUtils.lerp(
        distance,
        fitFinderDistance(
          artworkCorners,
          state.target,
          new THREE.Vector3(
            Math.sin(yaw) * Math.cos(pitch),
            Math.sin(pitch),
            Math.cos(yaw) * Math.cos(pitch),
          ),
          camera.fov,
          size,
          runtime.finder,
          { x: runtime.finder.width * 0.1, y: runtime.finder.height * 0.1 },
        ),
        state.mix,
      );
    const zoom = useEditor.getState().zoom;
    if (zoom)
      distance *= runtime.finder.height / p.canvas.height / (zoom / 100);
    if (p.camera.motion === "dollyBreathe")
      distance *=
        1 +
        (Math.sin(phase * Math.PI * 2 * (p.camera.cycles ?? 1)) *
          p.camera.amount) /
          100;
    evaluated.position[2] =
      p.camera.motion === "dollyBreathe" ? 0 : evaluated.position[2];
    state.base.set(
      distance * Math.sin(yaw) * Math.cos(pitch),
      distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch) + centerZ,
    );
    if (mode === "orbit" && state.orbitPending) {
      state.orbitPosition.copy(state.base);
      state.orbitTarget.copy(state.target);
      if (state.elapsed >= 0.6 || settled) state.orbitPending = false;
    }
    const orbiting = mode === "orbit";
    orbit.enabled =
      orbiting && !runtime.dragging && !useEditor.getState().exporting;
    if (orbiting) {
      state.base.copy(state.orbitPosition);
      state.target.copy(state.orbitTarget);
    }
    if (!state.initialized || orbiting || settled) {
      state.smoothedBase.copy(state.base);
      state.smoothedTarget.copy(state.target);
      state.initialized = true;
    } else if (delta > 0) {
      state.smoothedBase.copy(state.base);
      state.smoothedTarget.copy(state.target);
    }
    camera.position
      .copy(state.smoothedBase)
      .sub(state.smoothedTarget)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), evaluated.yaw)
      .add(state.smoothedTarget)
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
    const editor = useEditor.getState();
    const selected = objects.get(editor.hoveredId ?? editor.selectedId ?? "");
    const selectedLayer = p.layers.find(
      (l) => l.id === (editor.hoveredId ?? editor.selectedId),
    );
    selection.visible =
      Boolean(selected?.visible) &&
      !["object3d", "type3d"].includes(selectedLayer?.kind ?? "") &&
      !useEditor.getState().exporting;
    if (selected && selection.visible) {
      selected.updateWorldMatrix(true, true);
      selection.setFromObject(selected);
    }
  };
  useFrame((_state, delta) => {
    if (!useEditor.getState().exporting) {
      useClock.getState().tick(delta, projectRef.current.loop.duration);
      runtime.update(useClock.getState().phase, delta);
      const pixels = gl.getDrawingBufferSize(new THREE.Vector2());
      const scale = Math.min(1, 1536 / Math.max(pixels.x, pixels.y));
      runtime.updateTransmission(
        camera,
        Math.round(pixels.x * scale),
        Math.round(pixels.y * scale),
      );
    }
  });
  // objectVersion ensures newly registered objects can immediately receive a gizmo.
  void objectVersion;
  const selected = objects.get(selectedId ?? "");
  return (
    <>
      <color
        attach="background"
        args={[String(token("semantic.color.viewport.bg"))]}
      />
      <Lighting environment={project.canvas.environment} />

      <primitive object={depthAxis} />
      <WorkspaceGrid />
      {project.layers.map(
        (layer) =>
          (layer.kind === "object3d" || layer.kind === "type3d") && (
            <Contact
              key={`contact-${layer.id}`}
              layer={layer}
              project={project}
              register={(id, o) => {
                if (o) contacts.set(id, o);
                else contacts.delete(id);
              }}
            />
          ),
      )}
      <TransmissionBuffer.Provider value={transmission.texture}>
        {project.layers.map((l, i) => (
          <LayerView
            key={l.id}
            layer={l}
            project={project}
            index={i}
            register={register}
          />
        ))}
      </TransmissionBuffer.Provider>
      {!exporting && (hoveredId ?? selectedId) && (
        <ObjectBrackets
          object={objects.get((hoveredId ?? selectedId)!)}
          layerKind={
            project.layers.find((l) => l.id === (hoveredId ?? selectedId))?.kind
          }
        />
      )}
      {!exporting &&
        project.view.mode === "explode" &&
        (hoveredId ?? selectedId) && (
          <LayerAnnotation
            object={objects.get((hoveredId ?? selectedId)!)}
            project={project}
            id={(hoveredId ?? selectedId)!}
          />
        )}
      {selected &&
        selected.visible &&
        !project.layers.find((l) => l.id === selectedId)?.locked &&
        !exporting && <Gizmo key={selectedId} object={selected} />}
    </>
  );
}
