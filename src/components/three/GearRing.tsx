import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Float, RoundedBox } from '@react-three/drei';
import { useThree } from '@react-three/fiber';

const itemImageModules = import.meta.glob<string>(
  '/src/assets/images/item_*.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

const ORBIT_IMAGE_URLS: string[] = Object.keys(itemImageModules)
  .sort()
  .map((key) => itemImageModules[key])
  .filter((url): url is string => typeof url === 'string' && url.length > 0);

export interface GearRingHandle {
  step: (
    dt: number,
    scrollProgress: number,
    opacity: number,
    animateOrbit: boolean
  ) => void;
}

interface GearRingProps {
  enabledFloat: boolean;
  onTexturesReady?: () => void;
}

function createRoundedPhotoGeometry(
  width: number,
  height: number,
  radius: number
): THREE.ShapeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geometry = new THREE.ShapeGeometry(shape, 8);
  const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
  const uvArray = new Float32Array(posAttr.count * 2);

  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvArray[i * 2] = (x + hw) / width;
    uvArray[i * 2 + 1] = (y + hh) / height;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  return geometry;
}

export const GearRing = forwardRef<GearRingHandle, GearRingProps>(
  function GearRing({ enabledFloat, onTexturesReady }, ref) {
    const gl = useThree((state) => state.gl);
    const ringGroupRef = useRef<THREE.Group | null>(null);
    const slotRefs = useRef<Array<THREE.Group | null>>([]);
    const chassisMaterialRefs = useRef<Array<THREE.MeshPhysicalMaterial | null>>(
      []
    );
    const photoMaterialRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

    const [textures, setTextures] = useState<Array<THREE.Texture | null>>(() =>
      ORBIT_IMAGE_URLS.map(() => null)
    );

    const orbitRadiusRef = useRef<number>(2.25);

    const photoGeometry = useMemo(
      () => createRoundedPhotoGeometry(0.76, 0.58, 0.055),
      []
    );

    useEffect(() => {
      return () => {
        photoGeometry.dispose();
      };
    }, [photoGeometry]);

    useEffect(() => {
      if (ORBIT_IMAGE_URLS.length === 0) return;

      let disposed = false;
      const loader = new THREE.TextureLoader();
      const loadedTextures: Array<THREE.Texture | null> = ORBIT_IMAGE_URLS.map(
        () => null
      );
      let completedCount = 0;
      const maxAnisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());

      ORBIT_IMAGE_URLS.forEach((url, index) => {
        loader.load(
          url,
          (tex) => {
            if (disposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = maxAnisotropy;
            tex.needsUpdate = true;
            loadedTextures[index] = tex;
            completedCount += 1;

            setTextures((prev) => {
              const next = [...prev];
              next[index] = tex;
              return next;
            });

            if (completedCount === ORBIT_IMAGE_URLS.length) {
              onTexturesReady?.();
            }
          },
          undefined,
          () => {
            completedCount += 1;
            if (completedCount === ORBIT_IMAGE_URLS.length && !disposed) {
              onTexturesReady?.();
            }
          }
        );
      });

      return () => {
        disposed = true;
        loadedTextures.forEach((tex) => {
          tex?.dispose();
        });
      };
    }, [gl, onTexturesReady]);

    useImperativeHandle(
      ref,
      () => ({
        step(dt, scrollProgress, opacity, animateOrbit) {
          const ring = ringGroupRef.current;
          if (!ring) return;

          const visible = opacity > 0.015;
          ring.visible = visible;
          if (!visible) return;

          // Band weights for choreography
          const catBand =
            THREE.MathUtils.smoothstep(scrollProgress, 0.14, 0.28) *
            (1 - THREE.MathUtils.smoothstep(scrollProgress, 0.34, 0.48));
          const trustBand = THREE.MathUtils.smoothstep(
            scrollProgress,
            0.64,
            0.84
          );

          // Tightens during Categories, widens gently as halo in How It Works / Trust
          const targetRadius = 2.28 - catBand * 0.56 + trustBand * 0.18;
          orbitRadiusRef.current = THREE.MathUtils.damp(
            orbitRadiusRef.current,
            targetRadius,
            4.5,
            dt
          );

          // Tilted in Hero, flattens like a halo in How It Works / Trust
          const targetTiltX = THREE.MathUtils.lerp(0.42, 0.08, trustBand);
          const targetTiltZ = THREE.MathUtils.lerp(-0.22, 0.03, trustBand);

          ring.rotation.x = THREE.MathUtils.damp(
            ring.rotation.x,
            targetTiltX,
            4.0,
            dt
          );
          ring.rotation.z = THREE.MathUtils.damp(
            ring.rotation.z,
            targetTiltZ,
            4.0,
            dt
          );

          if (animateOrbit) {
            const speed = 0.2 + catBand * 0.52 + trustBand * 0.06;
            ring.rotation.y += dt * speed;
          }

          const count = ORBIT_IMAGE_URLS.length;
          const r = orbitRadiusRef.current;
          for (let i = 0; i < count; i += 1) {
            const slot = slotRefs.current[i];
            if (slot) {
              const angle = (i / count) * Math.PI * 2;
              slot.position.set(
                Math.sin(angle) * r,
                Math.sin(angle * 2) * 0.08 * (1 - trustBand),
                Math.cos(angle) * r
              );
              // Always face outward radially away from center
              slot.rotation.set(0, angle, 0);
            }

            const chassisMat = chassisMaterialRefs.current[i];
            if (chassisMat) {
              chassisMat.opacity = opacity * 0.92;
            }
            const photoMat = photoMaterialRefs.current[i];
            if (photoMat) {
              photoMat.opacity = opacity;
            }
          }
        },
      }),
      []
    );

    if (ORBIT_IMAGE_URLS.length === 0) {
      return null;
    }

    return (
      <group ref={ringGroupRef} rotation={[0.42, 0.2, -0.22]}>
        {ORBIT_IMAGE_URLS.map((url, index) => {
          const angle = (index / ORBIT_IMAGE_URLS.length) * Math.PI * 2;
          const tex = textures[index];

          return (
            <group
              key={url}
              ref={(el) => {
                slotRefs.current[index] = el;
              }}
              position={[
                Math.sin(angle) * 2.28,
                Math.sin(angle * 2) * 0.08,
                Math.cos(angle) * 2.28,
              ]}
              rotation={[0, angle, 0]}
            >
              <Float
                enabled={enabledFloat}
                speed={1.25 + (index % 3) * 0.2}
                rotationIntensity={0.08}
                floatIntensity={0.22}
                floatingRange={[-0.08, 0.08]}
              >
                <RoundedBox args={[0.84, 0.66, 0.02]} radius={0.065} smoothness={4}>
                  <meshPhysicalMaterial
                    ref={(el) => {
                      chassisMaterialRefs.current[index] = el;
                    }}
                    color="#0d2638"
                    metalness={0.3}
                    roughness={0.22}
                    clearcoat={0.85}
                    clearcoatRoughness={0.15}
                    transparent
                    opacity={0.92}
                  />
                </RoundedBox>

                <mesh
                  geometry={photoGeometry}
                  position={[0, 0, 0.0115]}
                >
                  <meshBasicMaterial
                    ref={(el) => {
                      photoMaterialRefs.current[index] = el;
                    }}
                    map={tex ?? undefined}
                    color={tex ? '#ffffff' : '#14907f'}
                    transparent
                    opacity={1}
                    toneMapped={false}
                  />
                </mesh>
              </Float>
            </group>
          );
        })}
      </group>
    );
  }
);
