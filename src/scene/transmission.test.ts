import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { renderTransmission } from "./transmission";

it.each([false, true])(
  "shares one pass and restores all GPU state even on failure (%s)",
  (fail) => {
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera();
    camera.layers.enable(1);
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(),
      new THREE.MeshPhysicalMaterial(),
    );
    glass.material.userData.strataTransmission = true;
    const otherGlass = glass.clone(),
      alreadyHidden = glass.clone();
    alreadyHidden.visible = false;
    const artwork = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial({ transparent: true }),
    );
    const helper = artwork.clone();
    helper.layers.set(1);
    scene.add(glass, otherGlass, alreadyHidden, artwork, helper);
    const target = new THREE.WebGLRenderTarget(),
      previous = new THREE.WebGLRenderTarget();
    const gl = {
      toneMapping: THREE.ACESFilmicToneMapping,
      getRenderTarget: () => previous,
      getViewport: (v: THREE.Vector4) => v.set(3, 4, 100, 200),
      getScissor: (v: THREE.Vector4) => v.set(5, 6, 70, 80),
      getScissorTest: () => true,
      setRenderTarget: vi.fn(),
      setViewport: vi.fn(),
      setScissor: vi.fn(),
      setScissorTest: vi.fn(),
      clear: vi.fn(),
      readRenderTargetPixels: vi.fn((_t, _x, _y, _w, _h, pixels: Uint8Array) =>
        pixels.fill(255),
      ),
      render: vi.fn(() => {
        expect(glass.visible).toBe(false);
        expect(otherGlass.visible).toBe(false);
        expect(artwork.visible).toBe(true);
        expect(camera.layers.test(artwork.layers)).toBe(true);
        expect(camera.layers.test(helper.layers)).toBe(false);
        expect(gl.toneMapping).toBe(THREE.NoToneMapping);
        if (fail) throw new Error("GPU failure");
      }),
    };
    const render = () =>
      renderTransmission(
        gl as unknown as THREE.WebGLRenderer,
        scene,
        camera,
        target,
        800,
        1000,
      );
    if (fail) expect(render).toThrow("GPU failure");
    else render();
    expect(gl.render).toHaveBeenCalledTimes(1);
    expect(glass.visible).toBe(true);
    expect(otherGlass.visible).toBe(true);
    expect(alreadyHidden.visible).toBe(false);
    expect(camera.layers.mask).toBe(3);
    expect(gl.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect(gl.setRenderTarget).toHaveBeenLastCalledWith(previous);
    expect(gl.setViewport).toHaveBeenLastCalledWith(
      new THREE.Vector4(3, 4, 100, 200),
    );
    expect(gl.setScissor).toHaveBeenLastCalledWith(
      new THREE.Vector4(5, 6, 70, 80),
    );
    expect(gl.setScissorTest).toHaveBeenLastCalledWith(true);
    expect([target.width, target.height]).toEqual([800, 1000]);
  },
);
