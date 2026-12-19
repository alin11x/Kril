/**
 * "Lite mode" removes the costly visual effects (3D scene, animated liquid shader,
 * backdrop blur) on weak or integrated-GPU devices.
 *  - ?lite=1 forces it on, ?lite=0 forces it off (choice is remembered in localStorage)
 *  - otherwise it is enabled automatically on <= 4 CPU threads, <= 4 GB RAM or an
 *    integrated / software GPU (Intel UHD/Iris, Mali, Adreno, SwiftShader, llvmpipe).
 */
const STORAGE_KEY = 'kril-lite-mode';

function detectWeakGpu(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /intel|uhd|iris|mali|adreno|swiftshader|llvmpipe|software|microsoft basic/i.test(renderer);
  } catch {
    return false;
  }
}

export function isLiteMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const param = new URLSearchParams(window.location.search).get('lite');
    if (param === '1' || param === '0') {
      window.localStorage.setItem(STORAGE_KEY, param);
      return param === '1';
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === '1' || stored === '0') return stored === '1';
  } catch {
    // storage unavailable: fall through to auto-detection
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return true;
  return detectWeakGpu();
}

export const LITE_MODE: boolean = isLiteMode();

if (typeof document !== 'undefined' && LITE_MODE) {
  document.documentElement.classList.add('kril-lite');
}
