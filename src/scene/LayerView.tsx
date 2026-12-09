import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Layer, Project } from "../model/project";
import { useEditor } from "../store/editor";
import { blending, drawLayerTexture, planeSize } from "./textures";
import { objectGeometry, textGeometries } from "./geometry";
import { sceneBridge } from "./bridge";
import { cssColor } from "../styles/tokens";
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
      runtime?.errors.set(id, "画像を読み込めません");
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
        <meshBasicMaterial color={cssColor("--color-placeholder")} wireframe />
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
  const texture = useMemo(
    () => drawLayerTexture(layer, project),
    [key, project.canvas.width, project.canvas.height],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  const [w, h] = planeSize(layer, project);
  return (
    <mesh renderOrder={index}>
      <planeGeometry args={[w / 100, h / 100]} />
      <meshBasicMaterial
        map={texture}
        side={THREE.DoubleSide}
        transparent
        alphaTest={0.01}
        toneMapped={false}
        blending={blending(layer.blend)}
        polygonOffset
        polygonOffsetFactor={-index}
        polygonOffsetUnits={-index}
      />
    </mesh>
  );
}
function Solid({
  layer,
}: {
  layer: Extract<Layer, { kind: "object3d" | "type3d" }>;
}) {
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
      layer.kind === "type3d" ? layer.slices : 0,
      layer.kind === "type3d" ? layer.sliceGap : 0,
      layer.kind === "type3d" ? layer.sliceOffset : 0,
    ],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const m = layer.material;
  return (
    <>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial
            color={m.color}
            roughness={m.roughness}
            metalness={m.metalness}
            transmission={m.transmission}
            ior={m.ior}
            thickness={m.thickness}
            dispersion={m.dispersion}
            emissive={m.color}
            emissiveIntensity={m.emissiveIntensity}
            transparent
            blending={blending(layer.blend)}
            side={THREE.DoubleSide}
            envMapIntensity={1.6}
          />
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
      onPointerDown={(e) => {
        if (useEditor.getState().exporting || sceneBridge.current?.dragging)
          return;
        e.stopPropagation();
        useEditor.getState().select(layer.locked ? null : layer.id);
      }}
    >
      {layer.kind === "object3d" || layer.kind === "type3d" ? (
        <Solid layer={layer} />
      ) : layer.kind === "image" ? (
        <ImagePlane layer={layer} />
      ) : (
        <FlatPlane layer={layer} project={project} index={index} />
      )}
    </group>
  );
}
