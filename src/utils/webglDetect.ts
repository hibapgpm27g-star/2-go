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

/**
 * Safely creates a THREE.WebGLRenderer by checking native WebGL context
 * availability on the target canvas first, preventing Three.js from emitting
 * console.error logs when WebGL is disabled or unavailable in the browser.
 */
export function createSafeWebGLRenderer(options: {
  antialias?: boolean;
  alpha?: boolean;
  powerPreference?: WebGLPowerPreference;
} = {}): THREE.WebGLRenderer | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  const contextAttrs: WebGLContextAttributes = {
    alpha: options.alpha ?? true,
    antialias: options.antialias ?? true,
    powerPreference: options.powerPreference ?? "default",
  };

  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    gl =
      (canvas.getContext("webgl2", contextAttrs) as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl", contextAttrs) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl2", { alpha: contextAttrs.alpha, antialias: false }) as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl", { alpha: contextAttrs.alpha, antialias: false }) as WebGLRenderingContext | null);
  } catch {
    gl = null;
  }

  if (!gl || gl.isContextLost()) {
    return null;
  }

  try {
    return new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: contextAttrs.antialias,
      alpha: contextAttrs.alpha,
      powerPreference: contextAttrs.powerPreference,
    });
  } catch {
    return null;
  }
}
