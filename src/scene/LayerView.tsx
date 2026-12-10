import { copy } from "../ui/copy";
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MeshTransmissionMaterial } from "@react-three/drei";
import { fontLoadQuery } from "./fonts";
import { TransmissionBuffer } from "./transmission";
import * as THREE from "three";
import type { Layer, Project } from "../model/project";
import { useEditor } from "../store/editor";
import {
  blending,
  drawLayerTexture,
  planeSize,
  planeShadowTexture,
} from "./textures";
import { objectGeometry, textGeometries } from "./geometry";
import { sceneBridge } from "./bridge";
import { token } from "../styles/tokens";
function useImage(src: string, id: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    setTexture(null);
    if (!src) return;
    let live = true;
    let asset: THREE.Texture | null = null;
    const runtime = sceneBridge.current;
    runtime?.pending.add(id);
    runtime?.errors.delete(id);
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      asset = new THREE.Texture(image);
      asset.colorSpace = THREE.SRGBColorSpace;
      asset.needsUpdate = true;
      setTexture(asset);
      runtime?.pending.delete(id);
    };
    image.onerror = () => {
      if (!live) return;
      runtime?.pending.delete(id);
      runtime?.errors.set(id, copy.imageFailed);
    };
    image.src = src;
    return () => {
      live = false;
      runtime?.pending.delete(id);
      runtime?.errors.delete(id);
      asset?.dispose();
    };
  }, [src, id]);
  return texture;
}
function ImagePlane({ layer }: { layer: Extract<Layer, { kind: "image" }> }) {
  const texture = useImage(layer.src, layer.id),
    depth = useImage(layer.depthMap, `${layer.id}:depth`);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(
      layer.width / 100,
      layer.height / 100,
      layer.segments,
      layer.segments,
    );
    const source =
      layer.depthMode === "luminance"
        ? texture
        : layer.depthMode === "map"
          ? depth
          : null;
    if (source?.image) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(source.image as CanvasImageSource, 0, 0, 256, 256);
      const data = ctx.getImageData(0, 0, 256, 256).data,
        uv = g.attributes.uv,
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = Math.min(255, Math.floor(uv.getX(i) * 256)),
          y = Math.min(255, Math.floor((1 - uv.getY(i)) * 256)),
          k = (y * 256 + x) * 4;
        const luma =
          (data[k] * 0.2126 + data[k + 1] * 0.7152 + data[k + 2] * 0.0722) /
          255;
        p.setZ(i, ((luma - 0.5) * layer.displacement) / 100);
      }
      g.computeVertexNormals();
    }
    return g;
  }, [
    layer.width,
    layer.height,
    layer.segments,
    layer.depthMode,
    layer.displacement,
    texture,
    depth,
  ]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      {texture ? (
        <meshStandardMaterial
          map={texture}
          roughness={0.7}
          side={THREE.DoubleSide}
          transparent
          blending={blending(layer.blend)}
        />
      ) : (
        <meshBasicMaterial
          color={String(token("semantic.color.viewport.checker-b"))}
          wireframe
        />
      )}
    </mesh>
  );
}
function FlatPlane({
  layer,
  project,
  index,
}: {
  layer: Extract<Layer, { kind: "text" | "shape" | "marks" | "background" }>;
  project: Project;
  index: number;
}) {
  const {
    transform: _transform,
    motion: _motion,
    name: _name,
    id: _id,
    visible: _visible,
    locked: _locked,
    z: _z,
    opacity: _opacity,
    blend: _blend,
    ...appearance
  } = layer;
  const key = JSON.stringify(appearance);
  const [fontVersion, setFontVersion] = useState(0);
  const fontFamily =
    layer.kind === "text"
      ? layer.fontFamily
      : layer.kind === "marks"
        ? (layer.fontFamily ?? "JetBrains Mono")
        : "";
  const fontWeight = layer.kind === "text" ? layer.fontWeight : 400;
  const text =
    layer.kind === "text"
      ? layer.text
      : layer.kind === "marks"
        ? layer.label
        : "";
  useEffect(() => {
    if (!fontFamily) return;
    let live = true;
    const runtime = sceneBridge.current,
      id = `${layer.id}:font`;
    runtime?.pending.add(id);
    runtime?.errors.delete(id);
    const timer = setTimeout(() => {
      if (live && runtime?.pending.has(id)) {
        runtime.pending.delete(id);
        console.warn(
          "[STRATA] Font loading is slow; using fallback",
          fontFamily,
        );
      }
    }, 2500);
    document.fonts
      .load(fontLoadQuery(fontFamily, fontWeight), text)
      .then(() => document.fonts.ready)
      .then(() => {
        if (live) setFontVersion((v) => v + 1);
      })
      .catch((error) => {
        if (live)
          console.warn(
            "[STRATA] Font unavailable; using fallback",
            fontFamily,
            error,
          );
      })
      .finally(() => {
        clearTimeout(timer);
        runtime?.pending.delete(id);
      });
    return () => {
      live = false;
      clearTimeout(timer);
      runtime?.pending.delete(id);
      runtime?.errors.delete(id);
    };
  }, [fontFamily, fontWeight, text, layer.id]);
  const texture = useMemo(
    () => drawLayerTexture(layer, project),
    [key, project.canvas.width, project.canvas.height, fontVersion],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  const [w, h] = planeSize(layer, project);
  const translucent =
    layer.blend !== "normal" ||
    layer.opacity < 1 ||
    layer.motion.preset === "blink";
  const shadow = useMemo(() => planeShadowTexture(texture), [texture]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  return (
    <>
      {layer.kind !== "background" && (
        <mesh
          position={[0.14, -0.18, -0.01]}
          renderOrder={index - 0.1}
          userData={{ strataPlaneShadow: true }}
        >
          <planeGeometry args={[w / 100, h / 100]} />
          <meshBasicMaterial
            map={shadow}
            transparent
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      <mesh renderOrder={index}>
        <planeGeometry args={[w / 100, h / 100]} />
        <meshBasicMaterial
          map={texture}
          side={THREE.DoubleSide}
          transparent={translucent}
          alphaTest={
            layer.kind === "background" ? 0 : translucent ? 0.001 : 0.5
          }
          alphaToCoverage={layer.kind !== "background" && !translucent}
          toneMapped={false}
          blending={blending(layer.blend)}
          polygonOffset
          polygonOffsetFactor={-index}
          polygonOffsetUnits={-index}
        />
      </mesh>
    </>
  );
}
function Solid({
  layer,
  index,
}: {
  layer: Extract<Layer, { kind: "object3d" | "type3d" }>;
  index: number;
}) {
  const buffer = useContext(TransmissionBuffer);
  const geometries = useMemo(
    () =>
      layer.kind === "object3d"
        ? [objectGeometry(layer)]
        : textGeometries(layer),
    [
      layer.kind,
      layer.kind === "object3d" ? layer.object : layer.text,
      layer.kind === "object3d" ? layer.width : layer.fontSize,
      layer.kind === "object3d" ? layer.height : layer.extrusion,
      layer.kind === "object3d" ? layer.depth : layer.bevel,
      layer.kind === "object3d" ? layer.innerDiameter : layer.capHeight,
      layer.kind === "type3d" ? layer.slices : 0,
      layer.kind === "type3d" ? layer.sliceGap : 0,
      layer.kind === "type3d" ? layer.sliceOffset : 0,
      layer.kind === "type3d" ? layer.slicePattern : "",
      layer.kind === "type3d" ? layer.maxWidth : 0,
      layer.kind === "type3d" ? JSON.stringify(layer.sliceOffsets) : "",
    ],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const m = layer.material;
  return (
    <>
      {geometries.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          renderOrder={1000 + index}
          userData={{ sliceIndex: i }}
        >
          {m.transmission > 0 && buffer ? (
            <MeshTransmissionMaterial
              buffer={buffer}
              samples={6}
              resolution={16}
              transmission={m.transmission}
              thickness={
                m.autoThickness && layer.kind === "object3d"
                  ? layer.object === "prism" || layer.object === "box"
                    ? (layer.depth / 100) * 0.6
                    : (Math.min(layer.width, layer.height) / 100) * 0.5
                  : m.thickness
              }
              roughness={m.roughness}
              ior={m.ior}
              chromaticAberration={m.dispersion * 0.08}
              anisotropicBlur={0.015}
              distortion={0}
              temporalDistortion={0}
              backside={false}
              color={m.color}
              attenuationColor={
                layer.kind === "type3d" && layer.tintedSlices?.includes(i)
                  ? (layer.tintColor ?? "#4cc9d8")
                  : (m.tintColor ?? "#dff1ff")
              }
              attenuationDistance={
                layer.kind === "type3d" && layer.tintedSlices?.includes(i)
                  ? 0.8
                  : 4
              }
              specularIntensity={1}
              transparent
              depthWrite={false}
              side={THREE.FrontSide}
              envMapIntensity={m.envIntensity ?? 1.2}
              userData={{ strataTransmission: true }}
            />
          ) : (
            <meshPhysicalMaterial
              color={m.color}
              roughness={
                m.preset === "clay" ? 0.6 + (m.grain ?? 0.3) * 0.4 : m.roughness
              }
              metalness={m.metalness}
              transmission={m.transmission}
              ior={m.ior}
              thickness={m.thickness}
              dispersion={m.dispersion}
              emissive={m.emissiveIntensity > 0 ? m.color : "#000000"}
              emissiveIntensity={m.emissiveIntensity}
              transparent
              blending={blending(layer.blend)}
              side={THREE.DoubleSide}
              envMapIntensity={m.envIntensity ?? 1.2}
            />
          )}
        </mesh>
      ))}
    </>
  );
}
export function LayerView({
  layer,
  project,
  index,
  register,
}: {
  layer: Layer;
  project: Project;
  index: number;
  register: (id: string, object: THREE.Group | null) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    register(layer.id, ref.current);
    return () => register(layer.id, null);
  }, [layer.id, register]);
  return (
    <group
      ref={ref}
      name={layer.id}
      visible={layer.visible}
      onPointerOver={(e) => {
        if (layer.locked) return;
        e.stopPropagation();
        useEditor
          .getState()
          .hover(layer.id, "viewport", [e.clientX, e.clientY]);
      }}
      onPointerMove={(e) => {
        if (layer.locked) return;
        e.stopPropagation();
        useEditor
          .getState()
          .hover(layer.id, "viewport", [e.clientX, e.clientY]);
      }}
      onPointerOut={() => useEditor.getState().hover(null)}
      onPointerDown={(e) => {
        if (useEditor.getState().exporting || sceneBridge.current?.dragging)
          return;
        if (layer.locked) return;
        e.stopPropagation();
        useEditor.getState().select(layer.locked ? null : layer.id);
      }}
    >
      {layer.kind === "object3d" || layer.kind === "type3d" ? (
        <Solid
          layer={
            layer.kind === "type3d"
              ? {
                  ...layer,
                  maxWidth: layer.maxWidth ?? project.canvas.width * 0.8,
                }
              : layer
          }
          index={index}
        />
      ) : layer.kind === "image" ? (
        <ImagePlane layer={layer} />
      ) : (
        <FlatPlane layer={layer} project={project} index={index} />
      )}
    </group>
  );
}
