import { LITE_MODE } from '../lib/lite';
import { useEffect, useRef, useState } from 'react';
import liquidFallbackImg from '../assets/images/liquid_fallback.webp';

const VERTEX_SHADER = `
attribute vec2 a;
void main(){
  gl_Position = vec4(a, 0., 1.);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uScroll, uDark;
uniform vec2 uMouse;

vec2 hash2(vec2 p){
  p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)));
  return -1.0 + 2.0*fract(sin(p)*43758.5453123);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
  return mix(mix(dot(hash2(i),f),dot(hash2(i+vec2(1,0)),f-vec2(1,0)),u.x),
             mix(dot(hash2(i+vec2(0,1)),f-vec2(0,1)),dot(hash2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p){
  float v=0.0, a=0.5;
  for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.05; a*=0.5; }
  return v;
}
float height(vec2 p, float t){
  vec2 q = vec2(fbm(p+t*0.07), fbm(p+vec2(5.2,1.3)-t*0.05));
  float f = fbm(p + 1.9*q + vec2(0.0, uScroll*1.8) + uMouse*0.25);
  float blob = smoothstep(0.02, 0.24, f);
  return f*0.4 + blob*0.75;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5*uRes) / min(uRes.x, uRes.y) * 2.2;
  float e = 0.008;
  float h0 = height(p, uTime);
  float hx = height(p+vec2(e,0.0), uTime);
  float hy = height(p+vec2(0.0,e), uTime);
  vec3 n = normalize(vec3(h0-hx, h0-hy, e*3.0));
  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 r = reflect(-v, n);

  float skyMix = smoothstep(-0.35, 0.55, r.y * 0.65 + (uv.y - 0.5)*1.2);
  vec3 abyss   = mix(vec3(0.004,0.075,0.075), vec3(0.012,0.055,0.085), uDark);
  vec3 midTeal = mix(vec3(0.11,0.52,0.49),    vec3(0.06,0.28,0.31),    uDark);
  vec3 mint    = mix(vec3(0.64,0.96,0.90),    vec3(0.32,0.58,0.56),    uDark);
  vec3 sky     = mix(vec3(1.0,1.0,1.0),       vec3(0.76,0.82,0.83),    uDark);

  vec3 env = mix(abyss, midTeal, smoothstep(0.0,0.45,skyMix));
  env = mix(env, mint, smoothstep(0.42,0.75,skyMix));
  env = mix(env, sky, smoothstep(0.72,1.0,skyMix));

  float fres = pow(1.0 - max(dot(n,v),0.0), 3.0);
  vec3 L1 = normalize(vec3(0.35,0.85,0.5));
  vec3 L2 = normalize(vec3(-0.6,-0.3,0.7));
  float spec1 = pow(max(dot(reflect(-L1,n),v),0.0), 56.0);
  float spec2 = pow(max(dot(reflect(-L2,n),v),0.0), 22.0);
  float rim   = smoothstep(0.15, 0.7, fres) * 0.4;

  vec3 col = env + vec3(0.95,1.0,0.99)*spec1*0.85 + mint*spec2*0.28 + sky*rim*0.35;
  col = mix(col, abyss*0.6, smoothstep(0.0, 0.15, 0.15 - h0)*0.3);
  gl_FragColor = vec4(col, 1.0);
}
`;

interface GlResources {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  vShader: WebGLShader;
  fShader: WebGLShader;
  buffer: WebGLBuffer;
  uResLoc: WebGLUniformLocation | null;
  uTimeLoc: WebGLUniformLocation | null;
  uScrollLoc: WebGLUniformLocation | null;
  uMouseLoc: WebGLUniformLocation | null;
  uDarkLoc: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function initWebGL(canvas: HTMLCanvasElement): GlResources | null {
  const contextOptions: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  };

  const gl =
    (canvas.getContext('webgl', contextOptions) as WebGLRenderingContext | null) ??
    (canvas.getContext(
      'experimental-webgl',
      contextOptions
    ) as WebGLRenderingContext | null);

  if (!gl) return null;

  const vShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vShader || !fShader) {
    if (vShader) gl.deleteShader(vShader);
    if (fShader) gl.deleteShader(fShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
    return null;
  }

  gl.attachShader(program, vShader);
  gl.attachShader(program, fShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );

  const aLoc = gl.getAttribLocation(program, 'a');
  if (aLoc < 0) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
    return null;
  }

  gl.useProgram(program);
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);

  return {
    gl,
    program,
    vShader,
    fShader,
    buffer,
    uResLoc: gl.getUniformLocation(program, 'uRes'),
    uTimeLoc: gl.getUniformLocation(program, 'uTime'),
    uScrollLoc: gl.getUniformLocation(program, 'uScroll'),
    uMouseLoc: gl.getUniformLocation(program, 'uMouse'),
    uDarkLoc: gl.getUniformLocation(program, 'uDark'),
  };
}

function destroyWebGL(res: GlResources | null) {
  if (!res) return;
  try {
    const { gl, program, vShader, fShader, buffer } = res;
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.deleteBuffer(buffer);
    gl.useProgram(null);
    gl.deleteProgram(program);
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
  } catch {
    // Ignore cleanup errors on lost contexts
  }
}

export function LiquidBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [fallbackImgError, setFallbackImgError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;
    let resources: GlResources | null = null;
    let contextLost = false;

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const coarsePointerQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;

    // Lite mode: render a single static frame instead of animating every frame.
    let reducedMotion = LITE_MODE || (motionQuery?.matches ?? false);
    let isCoarsePointer = coarsePointerQuery?.matches ?? false;

    let isVisible = !document.hidden;
    let isIntersecting = true;

    let uTime = 0;
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let mouseCurrentX = 0;
    let mouseCurrentY = 0;

    let darkTarget = document.documentElement.classList.contains('dark')
      ? 1
      : 0;
    let darkCurrent = darkTarget;
    let lastTimestamp = 0;

    const readScrollTarget = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return 0;
      return Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    scrollTarget = readScrollTarget();
    scrollCurrent = scrollTarget;

    const syncCanvasSize = () => {
      if (!canvas || !resources) return;
      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const mobileScale = vw < 768 ? 0.6 : 1;
      const targetW = Math.max(1, Math.round(vw * dpr * mobileScale));
      const targetH = Math.max(1, Math.round(vh * dpr * mobileScale));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      resources.gl.viewport(0, 0, targetW, targetH);
    };

    const drawFrame = () => {
      if (!resources || contextLost) return;
      const {
        gl,
        program,
        uResLoc,
        uTimeLoc,
        uScrollLoc,
        uMouseLoc,
        uDarkLoc,
      } = resources;
      gl.useProgram(program);
      if (uResLoc) gl.uniform2f(uResLoc, canvas.width, canvas.height);
      if (uTimeLoc) gl.uniform1f(uTimeLoc, uTime);
      if (uScrollLoc) gl.uniform1f(uScrollLoc, scrollCurrent);
      if (uMouseLoc) gl.uniform2f(uMouseLoc, mouseCurrentX, mouseCurrentY);
      if (uDarkLoc) gl.uniform1f(uDarkLoc, darkCurrent);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTimestamp = 0;
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || contextLost || !resources) return;
      if (!isVisible || !isIntersecting || reducedMotion) return;

      const rawDt = lastTimestamp === 0 ? 0.016 : (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      uTime += dt;
      scrollTarget = readScrollTarget();
      scrollCurrent += (scrollTarget - scrollCurrent) * 0.08;

      if (!isCoarsePointer) {
        mouseCurrentX += (mouseTargetX - mouseCurrentX) * 0.08;
        mouseCurrentY += (mouseTargetY - mouseCurrentY) * 0.08;
      }

      if (Math.abs(darkTarget - darkCurrent) > 0.0005) {
        const step = dt / 0.4;
        if (darkTarget > darkCurrent) {
          darkCurrent = Math.min(1, darkCurrent + step);
        } else {
          darkCurrent = Math.max(0, darkCurrent - step);
        }
      } else {
        darkCurrent = darkTarget;
      }

      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed || contextLost || !resources) return;
      if (reducedMotion) {
        darkCurrent = darkTarget;
        scrollCurrent = readScrollTarget();
        drawFrame();
        return;
      }
      if (isVisible && isIntersecting && rafId === 0) {
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    try {
      resources = initWebGL(canvas);
      if (!resources) {
        setWebglFailed(true);
        return;
      }
      syncCanvasSize();
      drawFrame();
      startLoop();
    } catch {
      destroyWebGL(resources);
      resources = null;
      setWebglFailed(true);
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || e.pointerType === 'touch' || reducedMotion) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      mouseTargetX = e.clientX / w - 0.5;
      mouseTargetY = 0.5 - e.clientY / h;
    };

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = LITE_MODE || e.matches;
      if (reducedMotion) {
        stopLoop();
        drawFrame();
      } else {
        startLoop();
      }
    };

    const onPointerTypeChange = (e: MediaQueryListEvent) => {
      isCoarsePointer = e.matches;
      if (isCoarsePointer) {
        mouseTargetX = 0;
        mouseTargetY = 0;
        mouseCurrentX = 0;
        mouseCurrentY = 0;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
    };

    const onContextRestored = () => {
      contextLost = false;
      try {
        destroyWebGL(resources);
        resources = initWebGL(canvas);
        if (!resources) {
          setWebglFailed(true);
          return;
        }
        syncCanvasSize();
        drawFrame();
        startLoop();
      } catch {
        setWebglFailed(true);
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
            if (reducedMotion || !isVisible || !isIntersecting) {
              drawFrame();
            }
          })
        : null;

    if (resizeObserver) {
      resizeObserver.observe(canvas);
    }

    const onWindowResize = () => {
      syncCanvasSize();
      if (reducedMotion) drawFrame();
    };
    window.addEventListener('resize', onWindowResize, { passive: true });

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isIntersecting = entry ? entry.isIntersecting : true;
              if (isIntersecting) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0 }
          )
        : null;

    if (intersectionObserver) {
      intersectionObserver.observe(canvas);
    }

    const classObserver = new MutationObserver(() => {
      darkTarget = document.documentElement.classList.contains('dark') ? 1 : 0;
      if (reducedMotion) {
        darkCurrent = darkTarget;
        drawFrame();
      }
    });
    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    motionQuery?.addEventListener('change', onMotionChange);
    coarsePointerQuery?.addEventListener('change', onPointerTypeChange);

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      classObserver.disconnect();
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      motionQuery?.removeEventListener('change', onMotionChange);
      coarsePointerQuery?.removeEventListener('change', onPointerTypeChange);
      destroyWebGL(resources);
      resources = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none w-full h-full bg-gradient-to-b from-[#d8faf4] via-[#1c857d] to-[#011313] dark:from-[#1f434a] dark:via-[#0b2a33] dark:to-[#030e16]"
      >
        {!fallbackImgError && (
          <img
            src={liquidFallbackImg}
            alt=""
            aria-hidden="true"
            onError={() => setFallbackImgError(true)}
            className="w-full h-full object-cover dark:brightness-75 dark:contrast-110 transition-all duration-300"
          />
        )}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none w-full h-full block"
    />
  );
}
