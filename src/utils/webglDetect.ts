import * as THREE from "three";

let cachedIsSoftwareGl: boolean | null = null;

/**
 * Inspects an already-created Three.js WebGLRenderer context to detect software
 * rasterizers (SwiftShader/llvmpipe/WARP) without creating any extra throwaway
 * WebGL probe canvases.
 */
export function detectSoftwareGlFromRenderer(renderer: THREE.WebGLRenderer): boolean {
  if (cachedIsSoftwareGl !== null) {
    return cachedIsSoftwareGl;
  }

  try {
    const gl = renderer.getContext();
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedIsSoftwareGl = false;
  }

  return cachedIsSoftwareGl;
}

export function isSoftwareWebGL(): boolean {
  return cachedIsSoftwareGl ?? false;
}
