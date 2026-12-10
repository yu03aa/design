import { useMemo, useEffect } from "react";
import * as THREE from "three";
import { useEditor } from "../store/editor";
import { setHelperLayer } from "../engine/sceneMath";
import { token, viewportNumber } from "../styles/tokens";
function rgba(path: string) {
  const value = String(token(`semantic.color.viewport.${path}`));
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b, a = 1] = m[1].split(",").map(Number);
    return new THREE.Vector4(r / 255, g / 255, b / 255, a);
  }
  const c = new THREE.Color(value);
  return new THREE.Vector4(c.r, c.g, c.b, 1);
}
export function WorkspaceGrid() {
  const visible = useEditor((s) => s.grid);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          minor: { value: viewportNumber("grid.minor-spacing") },
          major: { value: viewportNumber("grid.major-spacing") },
          fadeStart: { value: viewportNumber("grid.fade-start") },
          fadeEnd: { value: viewportNumber("grid.fade-end") },
          lodStart: { value: viewportNumber("grid.lod-hide-below") },
          lodEnd: { value: viewportNumber("grid.lod-full-above") },
          minorColor: { value: rgba("grid-minor") },
          majorColor: { value: rgba("grid-major") },
          axisX: { value: rgba("grid-axis-x") },
          axisY: { value: rgba("grid-axis-y") },
        },
        vertexShader: `varying vec3 world; void main(){ vec4 w=modelMatrix*vec4(position,1.); world=w.xyz*100.; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `varying vec3 world; uniform float minor, major, fadeStart, fadeEnd, lodStart, lodEnd; uniform vec4 minorColor,majorColor,axisX,axisY;
      float grid(float spacing){vec2 p=world.xy/spacing; vec2 d=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.00001)); return 1.-min(min(d.x,d.y),1.);}
      void main(){ float screenSpacing=minor/max(length(fwidth(world.xy)),.0001); float mi=grid(minor)*smoothstep(lodStart,lodEnd,screenSpacing); float ma=grid(major); vec4 color=minorColor; float a=mi*minorColor.a; if(ma*majorColor.a>a){color=majorColor;a=ma*majorColor.a;}
        float x=1.-min(abs(world.y)/max(fwidth(world.y),.00001),1.); float y=1.-min(abs(world.x)/max(fwidth(world.x),.00001),1.); if(x>0.){color=axisX;a=x*axisX.a;} if(y>0.){color=axisY;a=y*axisY.a;}
        float elevation=abs(normalize(cameraPosition*100.-world).z); a*=1.-smoothstep(fadeStart,fadeEnd,length(world.xy)); a*=smoothstep(.05,.25,elevation); gl_FragColor=vec4(color.rgb,a);
        #include <colorspace_fragment>
      }`,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh
      visible={visible}
      position={[0, 0, viewportNumber("grid.plane-z") / 100]}
      onUpdate={setHelperLayer}
      material={material}
    >
      <planeGeometry
        args={[
          viewportNumber("grid.extent") / 50,
          viewportNumber("grid.extent") / 50,
        ]}
      />
    </mesh>
  );
}
