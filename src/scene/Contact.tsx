import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Layer, Project } from "../model/project";

type SolidLayer = Extract<Layer, { kind: "object3d" | "type3d" }>;
function contactTexture(caustic: boolean, dark: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 122);
  gradient.addColorStop(0, caustic ? "#ffffff" : dark ? "#000000" : "#3a2a1a");
  gradient.addColorStop(
    caustic ? 0.45 : 0.35,
    caustic
      ? "rgba(191,232,255,0.7)"
      : dark
        ? "rgba(0,0,0,0.7)"
        : "rgba(58,42,26,0.7)",
  );
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function Contact({
  layer,
  project,
  register,
}: {
  layer: SolidLayer;
  project: Project;
  register: (id: string, object: THREE.Group | null) => void;
}) {
  const dark = project.canvas.color < "#555555";
  const textures = useMemo(
    () => [contactTexture(false, dark), contactTexture(true, dark)],
    [dark],
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  const w =
    ((layer.kind === "object3d" ? layer.width : (layer.maxWidth ?? 600)) /
      100) *
    1.25;
  const h =
    ((layer.kind === "object3d" ? layer.height : layer.fontSize) / 100) * 1.25;
  const caustic =
    layer.kind === "object3d" && ["sphere", "torus"].includes(layer.object);
  return (
    <group ref={(o) => register(layer.id, o)}>
      <mesh renderOrder={900} position={[0.26, -0.34, 0.001]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial
          map={textures[0]}
          transparent
          opacity={0.28}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {caustic && (
        <mesh renderOrder={901} position={[0.26, -0.34, 0.002]}>
          <planeGeometry args={[w * 0.35, h * 0.35]} />
          <meshBasicMaterial
            map={textures[1]}
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
