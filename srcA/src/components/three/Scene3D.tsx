import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';
import { advance, Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Droplet, type DropletHandle } from './Droplet';
import { GearRing, type GearRingHandle } from './GearRing';
import { Bubbles, type BubblesHandle } from './Bubbles';
import {
  useScrollProgress,
  type SceneTelemetry,
} from './useScrollProgress';

export interface Scene3DProps {
  dimmed?: boolean;
}

interface SceneRigProps {
  telemetryRef: MutableRefObject<SceneTelemetry>;
  isMobile: boolean;
  isLowEnd: boolean;
  isDark: boolean;
  prefersReducedMotion: boolean;
  dimmed: boolean;
  onFooterPaused: (paused: boolean) => void;
}

function SceneRig({
  telemetryRef,
  isMobile,
  isLowEnd,
  isDark,
  prefersReducedMotion,
  dimmed,
  onFooterPaused,
}: SceneRigProps) {
  const { camera, scene } = useThree();
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const dropletRef = useRef<DropletHandle | null>(null);
  const gearRingRef = useRef<GearRingHandle | null>(null);
  const bubblesRef = useRef<BubblesHandle | null>(null);
  const voltRimRef = useRef<THREE.DirectionalLight | null>(null);
  const [texturesReadyTick, setTexturesReadyTick] = useState(0);

  const darkMixRef = useRef<number>(isDark ? 1 : 0);
  const opacityRef = useRef<number>(
    telemetryRef.current.scrollTarget >= 0.93 ? 0 : 1
  );
  const elapsedRef = useRef<number>(0);

  const handleTexturesReady = useCallback(() => {
    setTexturesReadyTick((prev) => prev + 1);
  }, []);

  // Render a single clean frame when reduced motion is enabled and state/theme/textures update
  useEffect(() => {
    if (!prefersReducedMotion) return;
    const raf = window.requestAnimationFrame(() => {
      advance(performance.now());
    });
    return () => window.cancelAnimationFrame(raf);
  }, [prefersReducedMotion, isDark, isMobile, dimmed, texturesReadyTick]);

  // Single useFrame loop driving all easing via THREE.MathUtils.damp
  useFrame((_state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const tel = telemetryRef.current;

    if (!tel.prefersReducedMotion) {
      elapsedRef.current += dt;
    }
    const elapsed = elapsedRef.current;

    tel.scrollDamped = THREE.MathUtils.damp(
      tel.scrollDamped,
      tel.scrollTarget,
      5.5,
      dt
    );
    darkMixRef.current = THREE.MathUtils.damp(
      darkMixRef.current,
      tel.isDarkTarget,
      4.5,
      dt
    );

    const s = tel.scrollDamped;
    const mobile = tel.isMobile;
    const darkMix = darkMixRef.current;

    // Smooth section choreography band weights
    const wCat =
      THREE.MathUtils.smoothstep(s, 0.14, 0.28) *
      (1 - THREE.MathUtils.smoothstep(s, 0.36, 0.48));
    const wCatalog =
      THREE.MathUtils.smoothstep(s, 0.36, 0.48) *
      (1 - THREE.MathUtils.smoothstep(s, 0.64, 0.74));
    const wTrust =
      THREE.MathUtils.smoothstep(s, 0.64, 0.76) *
      (1 - THREE.MathUtils.smoothstep(s, 0.87, 0.94));
    const wFooter = THREE.MathUtils.smoothstep(s, 0.88, 0.95);
    const wHero = Math.max(0, 1 - wCat - wCatalog - wTrust - wFooter);

    const weightSum = Math.max(0.0001, wHero + wCat + wCatalog + wTrust + wFooter);

    // Group target coordinates
    const heroX = mobile ? 0 : 1.65;
    const heroY = mobile ? 1.15 : 0.06;
    const heroZ = mobile ? -0.2 : 0;

    const catX = mobile ? 0 : 0.45;
    const catY = mobile ? 0.35 : 0.02;
    const catZ = mobile ? 0.25 : 0.35;

    const catalogX = mobile ? 1.05 : 2.45;
    const catalogY = mobile ? 1.48 : 1.15;
    const catalogZ = -0.45;

    const trustX = mobile ? 0 : -0.35;
    const trustY = mobile ? 0.15 : 0.04;
    const trustZ = 0.1;

    const targetX =
      (wHero * heroX +
        wCat * catX +
        wCatalog * catalogX +
        wTrust * trustX +
        wFooter * trustX) /
      weightSum;
    const targetY =
      (wHero * heroY +
        wCat * catY +
        wCatalog * catalogY +
        wTrust * trustY +
        wFooter * trustY) /
      weightSum;
    const targetZ =
      (wHero * heroZ +
        wCat * catZ +
        wCatalog * catalogZ +
        wTrust * trustZ +
        wFooter * trustZ) /
      weightSum;

    // Group scale (Catalog scales cleanly to 0.35)
    const heroScale = mobile ? 0.78 : 1.0;
    const catScale = mobile ? 0.76 : 0.94;
    const catalogScale = 0.35;
    const trustScale = mobile ? 0.62 : 0.74;

    let targetScale =
      (wHero * heroScale +
        wCat * catScale +
        wCatalog * catalogScale +
        wTrust * trustScale +
        wFooter * trustScale) /
      weightSum;

    if (dimmed) {
      targetScale *= 0.65;
    }

    // Scene opacity (Catalog fades to 0.35, Footer fades to 0)
    let targetOpacity =
      (wHero * 1.0 +
        wCat * 1.0 +
        wCatalog * 0.35 +
        wTrust * 0.62 +
        wFooter * 0.0) /
      weightSum;

    if (dimmed) {
      targetOpacity *= 0.28;
    }

    opacityRef.current = THREE.MathUtils.damp(
      opacityRef.current,
      targetOpacity,
      5.0,
      dt
    );
    const opacity = opacityRef.current;
    tel.sceneOpacity = opacity;

    const group = rootGroupRef.current;
    if (group) {
      group.position.x = THREE.MathUtils.damp(group.position.x, targetX, 4.5, dt);
      group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 4.5, dt);
      group.position.z = THREE.MathUtils.damp(group.position.z, targetZ, 4.5, dt);

      const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 4.5, dt);
      group.scale.setScalar(nextScale);
      group.visible = opacity > 0.012;
    }

    // Camera dolly-in during Categories + pointer parallax (max 0.4 units)
    const targetCamZ = 6.8 - wCat * 1.7 - wCatalog * 0.3 + wTrust * 0.1;
    const useAutoTouchMotion = tel.isCoarsePointer && !tel.prefersReducedMotion;
    const parallaxX = useAutoTouchMotion
      ? Math.sin(elapsed * 0.35) * 0.14
      : THREE.MathUtils.clamp(tel.pointerX * 0.4, -0.4, 0.4);
    const parallaxY = useAutoTouchMotion
      ? Math.cos(elapsed * 0.28) * 0.1
      : THREE.MathUtils.clamp(tel.pointerY * 0.35, -0.4, 0.4);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, parallaxX, 4.0, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, parallaxY, 4.0, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.2, dt);
    camera.lookAt(0, 0, 0);

    // Tween environment intensity & brand volt rim light for dark/light mode
    scene.environmentIntensity =
      THREE.MathUtils.lerp(0.75, 1.12, darkMix) * opacity;

    if (voltRimRef.current) {
      voltRimRef.current.intensity =
        THREE.MathUtils.lerp(0.32, 0.65, darkMix) * opacity;
    }

    const animateMotion = !tel.prefersReducedMotion;

    dropletRef.current?.step(
      dt,
      elapsed,
      parallaxX / 0.4,
      parallaxY / 0.35,
      s,
      darkMix,
      opacity,
      animateMotion
    );
    gearRingRef.current?.step(dt, s, opacity, animateMotion);
    bubblesRef.current?.step(dt, elapsed, opacity, animateMotion);

    // Pause frameloop once completely faded out in Footer
    if (tel.scrollTarget >= 0.92 && opacity <= 0.015) {
      onFooterPaused(true);
    }
  });

  const bubbleCount = isMobile ? 60 : 200;

  return (
    <>
      {/* Studio Lightformer reflection environment (no network HDR fetch) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#f7fafc"
          position={[0, 5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#33c2ad"
          position={[-5, 1.5, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#a3f5e6"
          position={[5, -1, 3]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[8, 2.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#102c40"
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[12, 12, 1]}
        />
      </Environment>

      {/* Key + Hemisphere + Signature #dbff00 Volt Rim Light */}
      <hemisphereLight args={['#a3f5e6', '#071520', 0.45]} />
      <directionalLight position={[4, 5, 5]} intensity={1.1} color="#f7fafc" />
      <directionalLight
        ref={voltRimRef}
        position={[-4.5, 2.8, -3.5]}
        intensity={0.65}
        color="#dbff00"
      />

      <group ref={rootGroupRef}>
        <Droplet ref={dropletRef} isMobile={isMobile} isLowEnd={isLowEnd} />
        <GearRing
          ref={gearRingRef}
          enabledFloat={!prefersReducedMotion}
          onTexturesReady={handleTexturesReady}
        />
      </group>

      <Bubbles ref={bubblesRef} count={bubbleCount} />
    </>
  );
}

export function Scene3D({ dimmed = false }: Scene3DProps) {
  const {
    telemetryRef,
    isMobile,
    isLowEnd,
    isDark,
    prefersReducedMotion,
    isTabHidden,
    isFooterPaused,
    setFooterPaused,
  } = useScrollProgress();

  const [contextLost, setContextLost] = useState(false);
  const cleanupCanvasRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupCanvasRef.current?.();
      cleanupCanvasRef.current = null;
    };
  }, []);

  const frameloop: 'always' | 'never' =
    contextLost || isTabHidden || isFooterPaused || prefersReducedMotion
      ? 'never'
      : 'always';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-[5] pointer-events-none"
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={frameloop}
        camera={{ position: [0, 0, 6.8], fov: 42, near: 0.1, far: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.outputColorSpace = THREE.SRGBColorSpace;

          const canvas = gl.domElement;
          const handleContextLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const handleContextRestored = () => {
            setContextLost(false);
          };

          canvas.addEventListener('webglcontextlost', handleContextLost);
          canvas.addEventListener(
            'webglcontextrestored',
            handleContextRestored
          );

          cleanupCanvasRef.current?.();
          cleanupCanvasRef.current = () => {
            canvas.removeEventListener('webglcontextlost', handleContextLost);
            canvas.removeEventListener(
              'webglcontextrestored',
              handleContextRestored
            );
          };
        }}
      >
        <SceneRig
          telemetryRef={telemetryRef}
          isMobile={isMobile}
          isLowEnd={isLowEnd}
          isDark={isDark}
          prefersReducedMotion={prefersReducedMotion}
          dimmed={dimmed}
          onFooterPaused={setFooterPaused}
        />
      </Canvas>
    </div>
  );
}

export default Scene3D;
