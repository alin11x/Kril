import { useEffect, useImperativeHandle, useMemo, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { MeshTransmissionMaterial } from '@react-three/drei';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface DropletHandle {
  step: (
    dt: number,
    elapsed: number,
    pointerX: number,
    pointerY: number,
    scrollProgress: number,
    darkMix: number,
    opacity: number,
    animateMorph: boolean
  ) => void;
}

interface DropletProps {
  isMobile: boolean;
  isLowEnd: boolean;
}

const DARK_DROPLET_COLOR = new THREE.Color('#33c2ad');
const LIGHT_DROPLET_COLOR = new THREE.Color('#14907f');
const WORKING_COLOR = new THREE.Color('#33c2ad');

// Fast, zero-allocation 3D simplex noise (Ashima / Gustavson coefficients)
const F3 = 1 / 3;
const G3 = 1 / 6;

const GRAD3: ReadonlyArray<readonly [number, number, number]> = [
  [1, 1, 0],
  [-1, 1, 0],
  [1, -1, 0],
  [-1, -1, 0],
  [1, 0, 1],
  [-1, 0, 1],
  [1, 0, -1],
  [-1, 0, -1],
  [0, 1, 1],
  [0, -1, 1],
  [0, 1, -1],
  [0, -1, -1],
];

const PERM = new Uint8Array(512);
const PERM_MOD12 = new Uint8Array(512);

(() => {
  const p = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140,
    36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120,
    234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33,
    88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71,
    134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133,
    230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161,
    1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130,
    116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250,
    124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227,
    47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44,
    154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19,
    98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228,
    251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235,
    249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176,
    115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24,
    72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
  ];
  for (let i = 0; i < 512; i += 1) {
    const val = p[i & 255];
    PERM[i] = val;
    PERM_MOD12[i] = val % 12;
  }
})();

function simplex3D(xin: number, yin: number, zin: number): number {
  const s = (xin + yin + zin) * F3;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const k = Math.floor(zin + s);
  const t = (i + j + k) * G3;
  const x0 = xin - (i - t);
  const y0 = yin - (j - t);
  const z0 = zin - (k - t);

  let i1 = 0;
  let j1 = 0;
  let k1 = 0;
  let i2 = 0;
  let j2 = 0;
  let k2 = 0;

  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1;
      i2 = 1;
      j2 = 1;
    } else if (x0 >= z0) {
      i1 = 1;
      i2 = 1;
      k2 = 1;
    } else {
      k1 = 1;
      i2 = 1;
      k2 = 1;
    }
  } else if (y0 < z0) {
    k1 = 1;
    j2 = 1;
    k2 = 1;
  } else if (x0 < z0) {
    j1 = 1;
    j2 = 1;
    k2 = 1;
  } else {
    j1 = 1;
    i2 = 1;
    j2 = 1;
  }

  const x1 = x0 - i1 + G3;
  const y1 = y0 - j1 + G3;
  const z1 = z0 - k1 + G3;
  const x2 = x0 - i2 + 2 * G3;
  const y2 = y0 - j2 + 2 * G3;
  const z2 = z0 - k2 + 2 * G3;
  const x3 = x0 - 1 + 3 * G3;
  const y3 = y0 - 1 + 3 * G3;
  const z3 = z0 - 1 + 3 * G3;

  const ii = i & 255;
  const jj = j & 255;
  const kk = k & 255;

  let n0 = 0;
  let n1 = 0;
  let n2 = 0;
  let n3 = 0;

  let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
  if (t0 > 0) {
    t0 *= t0;
    const g = GRAD3[PERM_MOD12[ii + PERM[jj + PERM[kk]]]];
    n0 = t0 * t0 * (g[0] * x0 + g[1] * y0 + g[2] * z0);
  }

  let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
  if (t1 > 0) {
    t1 *= t1;
    const g = GRAD3[PERM_MOD12[ii + i1 + PERM[jj + j1 + PERM[kk + k1]]]];
    n1 = t1 * t1 * (g[0] * x1 + g[1] * y1 + g[2] * z1);
  }

  let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
  if (t2 > 0) {
    t2 *= t2;
    const g = GRAD3[PERM_MOD12[ii + i2 + PERM[jj + j2 + PERM[kk + k2]]]];
    n2 = t2 * t2 * (g[0] * x2 + g[1] * y2 + g[2] * z2);
  }

  let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
  if (t3 > 0) {
    t3 *= t3;
    const g = GRAD3[PERM_MOD12[ii + 1 + PERM[jj + 1 + PERM[kk + 1]]]];
    n3 = t3 * t3 * (g[0] * x3 + g[1] * y3 + g[2] * z3);
  }

  return 32 * (n0 + n1 + n2 + n3);
}

export const Droplet = forwardRef<DropletHandle, DropletProps>(function Droplet(
  { isMobile, isLowEnd },
  ref
) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const lastMorphTimeRef = useRef<number>(-1);

  const { geometry, basePositions } = useMemo(() => {
    const raw = new THREE.IcosahedronGeometry(1.12, 24);
    raw.deleteAttribute('uv');
    raw.deleteAttribute('normal');
    const indexed = mergeVertices(raw, 1e-4);
    raw.dispose();
    indexed.computeVertexNormals();

    const posAttr = indexed.getAttribute('position') as THREE.BufferAttribute;
    const base = new Float32Array(posAttr.array.length);
    base.set(posAttr.array as Float32Array);

    return {
      geometry: indexed,
      basePositions: base,
    };
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    return () => {
      geometry.dispose();
      const mat = mesh?.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat instanceof THREE.Material) {
        mat.dispose();
      }
    };
  }, [geometry]);

  useImperativeHandle(
    ref,
    () => ({
      step(
        dt,
        elapsed,
        pointerX,
        pointerY,
        scrollProgress,
        darkMix,
        opacity,
        animateMorph
      ) {
        const mesh = meshRef.current;
        if (!mesh) return;
        const mat = mesh.material;
        if (!(mat instanceof THREE.MeshPhysicalMaterial)) return;

        // Visible gating skips unnecessary transmission FBO passes when faded out
        const isVisible = opacity > 0.015;
        mesh.visible = isVisible;
        mat.visible = isVisible;

        if (!isVisible) return;

        // Lerped pointer + slow scroll-responsive rotation
        const trustZoneWeight = THREE.MathUtils.smoothstep(
          scrollProgress,
          0.62,
          0.86
        );
        const targetRotY =
          pointerX * 0.42 +
          elapsed * (0.12 + trustZoneWeight * 0.14);
        const targetRotX =
          -pointerY * 0.28 + Math.sin(elapsed * 0.45) * 0.08;

        mesh.rotation.y = THREE.MathUtils.damp(
          mesh.rotation.y,
          targetRotY,
          4.2,
          dt
        );
        mesh.rotation.x = THREE.MathUtils.damp(
          mesh.rotation.x,
          targetRotX,
          4.2,
          dt
        );

        // Tween color between dark mode teal (#33c2ad) and light mode teal (#14907f)
        WORKING_COLOR.copy(LIGHT_DROPLET_COLOR).lerp(
          DARK_DROPLET_COLOR,
          darkMix
        );
        mat.color.copy(WORKING_COLOR);
        mat.opacity = opacity;

        // Organic simplex vertex displacement
        if (animateMorph || lastMorphTimeRef.current < 0) {
          const t = animateMorph ? elapsed * 0.38 : 0.45;
          lastMorphTimeRef.current = t;
          const posAttr = geometry.getAttribute(
            'position'
          ) as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const len = basePositions.length;

          for (let i = 0; i < len; i += 3) {
            const bx = basePositions[i];
            const by = basePositions[i + 1];
            const bz = basePositions[i + 2];

            // Subtle droplet taper + smooth animated 3D simplex morph
            const n = simplex3D(
              bx * 0.85 + t * 0.7,
              by * 0.85 - t * 0.55,
              bz * 0.85 + t * 0.4
            );
            const taper = 1 + (by < 0 ? 0.04 : -0.03 * by);
            const scale = taper + n * 0.14;

            arr[i] = bx * scale;
            arr[i + 1] = by * scale;
            arr[i + 2] = bz * scale;
          }

          posAttr.needsUpdate = true;
          geometry.computeVertexNormals();
        }
      },
    }),
    [basePositions, geometry]
  );

  const transmissionSamples = isMobile ? 2 : 6;
  const transmissionResolution = isMobile ? 256 : 512;

  return (
    <mesh ref={meshRef} geometry={geometry}>
      {isLowEnd ? (
        <meshPhysicalMaterial
          color="#33c2ad"
          transmission={0.85}
          thickness={1.2}
          roughness={0.06}
          ior={1.45}
          clearcoat={1}
          clearcoatRoughness={0.05}
          attenuationColor="#a3f5e6"
          attenuationDistance={2.2}
          transparent
          opacity={1}
        />
      ) : (
        <MeshTransmissionMaterial
          samples={transmissionSamples}
          resolution={transmissionResolution}
          transmission={1}
          thickness={1.2}
          roughness={0.05}
          chromaticAberration={0.06}
          anisotropicBlur={0.3}
          distortion={0.25}
          distortionScale={0.38}
          temporalDistortion={0.14}
          ior={1.42}
          color="#33c2ad"
          attenuationColor="#a3f5e6"
          attenuationDistance={2.6}
          transparent
          opacity={1}
        />
      )}
    </mesh>
  );
});
