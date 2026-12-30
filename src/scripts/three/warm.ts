import { HalfFloatType, Mesh, WebGLRenderTarget, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three';

/**
 * Compile every shader a scene will need before its first frame, without blocking the page.
 *
 * Left to itself three.js compiles a material the first time it draws it and then asks the
 * driver whether linking succeeded, a synchronous call that waits for the GPU to finish. On
 * Windows (ANGLE → Direct3D) the physical materials take seconds to compile, so the first
 * frames froze the whole page: CSS animation, scrolling, input. compileAsync uses
 * KHR_parallel_shader_compile and polls for completion instead, so the main thread stays free.
 *
 * Objects hidden at rest (the glass before it enters, effect layers that only appear during
 * morphs) are made visible for the compile so they don't stall the page later, then restored.
 * A transmissive material (glass) makes three.js draw every opaque object a second time into
 * an offscreen target, with no tone mapping and in linear colour: different shader variants,
 * which would otherwise compile synchronously the moment the glass first appears. Those are
 * warmed too, with the transmissive objects themselves left out, as the real pass does.
 * The blocking error check is kept for development only.
 */
export async function warmUp(renderer: WebGLRenderer, scene: Scene, camera: Camera): Promise<void> {
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const hidden: Object3D[] = [];
  scene.traverse((o) => {
    if (!o.visible) {
      o.visible = true;
      hidden.push(o);
    }
  });
  const transmissive: Object3D[] = [];
  scene.traverse((o) => {
    if (o instanceof Mesh && ([] as Material[]).concat(o.material).some((m) => 'transmission' in m && (m.transmission as number) > 0)) transmissive.push(o);
  });
  try {
    await renderer.compileAsync(scene, camera);
    if (transmissive.length) {
      const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
      const previous = renderer.getRenderTarget();
      for (const o of transmissive) o.visible = false;
      renderer.setRenderTarget(target);
      // compile() reads the render target as it starts; the variants are fixed before awaiting.
      const pending = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(previous);
      for (const o of transmissive) o.visible = true;
      await pending;
      target.dispose();
    }
  } catch {
    // Not fatal: anything left uncompiled compiles on first draw, as before.
  } finally {
    for (const o of hidden) o.visible = false;
  }
}
