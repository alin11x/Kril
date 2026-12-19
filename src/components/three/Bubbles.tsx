import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';

export interface BubblesHandle {
  step: (
    dt: number,
    elapsed: number,
    opacity: number,
    animateBubbles: boolean
  ) => void;
}

interface BubblesProps {
  count: number;
}

interface BubbleParticle {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
  speed: number;
  scale: number;
  phase: number;
  driftAmp: number;
}

const _dummy = new THREE.Object3D();
const _mint = new THREE.Color('#a3f5e6');
const _white = new THREE.Color('#f7fafc');
const _teal = new THREE.Color('#33c2ad');

function createBubbleSeed(index: number, total: number): BubbleParticle {
  // Deterministic golden-ratio spread for balanced visual distribution
  const u = (index + 0.5) / Math.max(1, total);
  const v = ((index * 0.61803398875) % 1);
  const w = ((index * 0.38196601125 + 0.27) % 1);

  const baseX = (u - 0.5) * 11.5;
  const y = (v - 0.5) * 8.5;
  const baseZ = -4.2 + w * 6.4;

  return {
    x: baseX,
    y,
    z: baseZ,
    baseX,
    baseZ,
    speed: 0.16 + ((index * 17) % 10) * 0.025,
    scale: 0.018 + ((index * 29) % 12) * 0.0045,
    phase: index * 1.13,
    driftAmp: 0.12 + ((index * 7) % 5) * 0.035,
  };
}

export const Bubbles = forwardRef<BubblesHandle, BubblesProps>(function Bubbles(
  { count },
  ref
) {
  const instancedRef = useRef<THREE.InstancedMesh | null>(null);

  const { geometry, material, alphaAttr, particles } = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 10, 10);
    const alphas = new Float32Array(count);
    const alphaAttribute = new THREE.InstancedBufferAttribute(alphas, 1);
    alphaAttribute.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAlpha', alphaAttribute);

    const mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });

    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute float aAlpha;
varying float vInstanceAlpha;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vInstanceAlpha = aAlpha;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying float vInstanceAlpha;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
diffuseColor.a *= vInstanceAlpha;`
        );
    };
    mat.customProgramCacheKey = () => 'kril-bubbles-dof-v1';

    const list: BubbleParticle[] = [];
    for (let i = 0; i < count; i += 1) {
      list.push(createBubbleSeed(i, count));
    }

    return {
      geometry: geo,
      material: mat,
      alphaAttr: alphaAttribute,
      particles: list,
    };
  }, [count]);

  // Initialize instance transforms & mint/white colors
  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;

    const alphaArray = alphaAttr.array as Float32Array;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const tint = i % 5 === 0 ? _teal : i % 2 === 0 ? _mint : _white;
      mesh.setColorAt(i, tint);

      const dofOpacity = THREE.MathUtils.clamp(
        1 - Math.abs(p.z - 0.1) / 4.4,
        0.16,
        0.82
      );
      alphaArray[i] = dofOpacity;
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    alphaAttr.needsUpdate = true;

    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [alphaAttr, geometry, material, particles]);

  useImperativeHandle(
    ref,
    () => ({
      step(dt, elapsed, opacity, animateBubbles) {
        const mesh = instancedRef.current;
        if (!mesh) return;

        const visible = opacity > 0.015;
        mesh.visible = visible;
        if (!visible) return;

        const alphaArray = alphaAttr.array as Float32Array;

        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];

          if (animateBubbles) {
            p.y += p.speed * dt;
            if (p.y > 4.4) {
              p.y = -4.4;
            }
            p.x = p.baseX + Math.sin(elapsed * 0.65 + p.phase) * p.driftAmp;
            p.z = p.baseZ + Math.cos(elapsed * 0.45 + p.phase) * 0.14;
          }

          _dummy.position.set(p.x, p.y, p.z);
          _dummy.scale.setScalar(p.scale);
          _dummy.updateMatrix();
          mesh.setMatrixAt(i, _dummy.matrix);

          // Depth-of-field feel: crisp near z=0, soft fade in foreground/background
          const dofOpacity = THREE.MathUtils.clamp(
            1 - Math.abs(p.z - 0.1) / 4.4,
            0.14,
            0.84
          );
          alphaArray[i] = dofOpacity * opacity;
        }

        mesh.instanceMatrix.needsUpdate = true;
        alphaAttr.needsUpdate = true;
      },
    }),
    [alphaAttr, particles]
  );

  return (
    <instancedMesh
      ref={instancedRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
});
