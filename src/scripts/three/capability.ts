/**
 * What the visitor's graphics can comfortably do, decided once per page and shared by every
 * WebGL piece (hero, closing metamorphosis, lab).
 *
 *   'none'     — no WebGL2: static artwork only.
 *   'software' — WebGL is emulated on the CPU (SwiftShader, llvmpipe, Microsoft Basic Render,
 *                blocklisted GPUs, many virtual machines). Ambient scenes would saturate the main
 *                thread there, starving everything else on the page, so they show their static
 *                compositions instead. Visitor-initiated experiments (the lab) still run.
 *   'low'      — a real GPU on a modest device (little memory, few cores, small screen):
 *                scenes run with lighter settings.
 *   'high'     — everything.
 *
 * Saved data, low memory and reduced motion are handled by the callers, which already
 * check them; this module only speaks for the graphics hardware.
 */
export type GpuTier = 'none' | 'software' | 'low' | 'high';

let cached: GpuTier | null = null;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen|vmware svga/i;

export function gpuTier(): GpuTier {
  if (cached) return cached;
  cached = detect();
  return cached;
}

function detect(): GpuTier {
  let gl: WebGL2RenderingContext | null = null;
  try {
    // failIfMajorPerformanceCaveat: the browser itself refuses if it would fall back to software.
    const c = document.createElement('canvas');
    gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) {
      const any = c.getContext('webgl2');
      if (!any) return 'none';
      release(any);
      return 'software';
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (SOFTWARE.test(renderer)) return 'software';
    const nav = navigator as Navigator & { deviceMemory?: number };
    const memory = nav.deviceMemory ?? 8;
    const cores = nav.hardwareConcurrency ?? 8;
    const small = Math.min(screen.width, screen.height) < 500;
    if (memory <= 4 || cores <= 4 || (small && memory <= 6)) return 'low';
    return 'high';
  } catch {
    return 'none';
  } finally {
    if (gl) release(gl);
  }
}

function release(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  // Give the probe context back at once: browsers cap the number of live contexts.
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

/** True when an ambient (always-on, not visitor-initiated) WebGL scene should run. */
export const ambientWebGL = () => {
  const t = gpuTier();
  return t === 'low' || t === 'high';
};
