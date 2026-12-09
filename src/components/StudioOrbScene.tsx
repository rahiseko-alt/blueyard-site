"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom, Noise } from "@react-three/postprocessing";

const YARN_VERTEX = `
  attribute float aSpeed;
  attribute float aOffset;
  attribute float aHue;
  attribute float aDepth;
  attribute float aRepeats;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSpeed;
  varying float vOffset;
  varying float vHue;
  varying float vDepth;
  varying float vRepeats;

  void main() {
    vUv = uv;
    vSpeed = aSpeed;
    vOffset = aOffset;
    vHue = aHue;
    vDepth = aDepth;
    vRepeats = aRepeats;

    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const YARN_FRAGMENT = `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSpeed;
  varying float vOffset;
  varying float vHue;
  varying float vDepth;
  varying float vRepeats;

  // Continuous full-spectrum optical prism palette (16.7M+ continuous RGB hues)
  vec3 prismColor(float t) {
    vec3 a = vec3(0.55, 0.52, 0.56);
    vec3 b = vec3(0.45, 0.45, 0.44);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.02, 0.34, 0.67);
    return clamp(a + b * cos(6.2831853 * (c * t + d)), 0.0, 1.0);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = abs(dot(N, V));

    // Continuous rapid orbital light flow along EVERY single thread
    float flow = fract(vUv.x * vRepeats - uTime * vSpeed + vOffset);
    float streak = pow(flow, 2.2);
    float hotHead = pow(flow, 16.0);

    // Subtle spectral prism shift as light races along each filament
    float hueShift = vHue + vUv.x * 0.16 - uTime * 0.035;
    vec3 baseCol = prismColor(hueShift);
    vec3 whiteHot = vec3(1.0, 0.98, 0.95);

    // Cylindrical fiber specular highlight so each strand feels tactile & silky
    float fiberCore = pow(max(ndv, 0.0), 0.7);
    vec3 col = mix(baseCol, whiteHot, clamp(hotHead * 0.88 + streak * 0.22, 0.0, 1.0));

    // Deep interior occlusion (aDepth 0 -> dark rich core, 1 -> luminous outer yarn)
    // Gives real 3D yarn-ball volume without any solid ball mesh!
    float depthShade = mix(0.22, 1.0, pow(vDepth, 1.35));
    float intensity = depthShade * (0.42 + streak * 1.15 + hotHead * 2.2) * (0.55 + 0.45 * fiberCore);

    gl_FragColor = vec4(col * intensity, 1.0);
  }
`;

/**
 * Builds ONE merged BufferGeometry containing 360 tightly wound, multi-depth
 * 3D fiber-optic yarn strands (1 single GPU draw call = effortless 60fps).
 * Completely opaque purely from thread density — ZERO solid ball, ZERO stray particles.
 */
function buildDenseLightYarnGeometry(): THREE.BufferGeometry {
  const bundles = 90; // 90 major spherical wrap orientations
  const strandsPerBundle = 4; // 4 parallel twisted filaments per yarn bundle = 360 strands!
  const tubularSegments = 72;
  const radialSegments = 4;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const speeds: number[] = [];
  const offsets: number[] = [];
  const hues: number[] = [];
  const depths: number[] = [];
  const repeats: number[] = [];

  let vertexOffset = 0;

  for (let b = 0; b < bundles; b++) {
    // Distribute yarn wraps from deep interior (r=0.72) all the way to outer shell (r=2.68)
    // Dense inner layers completely occlude the interior just like a real ball of yarn
    const depthNorm = b / (bundles - 1);
    const baseRadius = 0.72 + Math.pow(depthNorm, 0.72) * 1.96;

    // Golden-ratio spherical distribution for uniform 360-degree winding
    const phi = Math.acos(1 - (2 * (b + 0.5)) / bundles);
    const theta = Math.PI * (1 + Math.sqrt(5)) * b;
    const roll = (b * 1.37) % (Math.PI * 2);

    const bundleQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(phi, theta, roll)
    );

    const bundleHue = (b * 0.61803398875) % 1.0; // Golden-angle full spectrum distribution
    const dir = b % 2 === 0 ? 1 : -1;
    const bundleSpeed = dir * (0.28 + ((b * 29) % 100) / 160);

    for (let s = 0; s < strandsPerBundle; s++) {
      // Slight parallel/twisted offset within each yarn bundle
      const spread = (s - (strandsPerBundle - 1) / 2) * 0.055;
      const rOffset = (s % 2 === 0 ? 1 : -1) * 0.022;
      const strandRadius = Math.max(0.45, baseRadius + rOffset);
      const tubeThickness = 0.015 + depthNorm * 0.014 + (s === 1 ? 0.006 : 0);

      const pts: THREE.Vector3[] = [];
      const twistFreq = 3 + (b % 3);
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const lat = spread + Math.sin(a * twistFreq + s * 1.4) * 0.038;
        const r = strandRadius + Math.cos(a * twistFreq + s) * 0.018;
        const v = new THREE.Vector3(
          Math.cos(a) * Math.cos(lat) * r,
          Math.sin(lat) * r,
          Math.sin(a) * Math.cos(lat) * r
        ).applyQuaternion(bundleQuat);
        pts.push(v);
      }

      const curve = new THREE.CatmullRomCurve3(pts, true);
      const tube = new THREE.TubeGeometry(
        curve,
        tubularSegments,
        tubeThickness,
        radialSegments,
        true
      );

      const posAttr = tube.attributes.position;
      const normAttr = tube.attributes.normal;
      const uvAttr = tube.attributes.uv;
      const idxAttr = tube.index;

      const strandSpeed = bundleSpeed * (0.92 + s * 0.06);
      const strandOffset = ((b * 0.23 + s * 0.19) % 1.0);
      const strandHue = (bundleHue + s * 0.035) % 1.0;
      const strandRepeats = 1 + ((b + s) % 3);

      for (let v = 0; v < posAttr.count; v++) {
        positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
        normals.push(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v));
        uvs.push(uvAttr.getX(v), uvAttr.getY(v));
        speeds.push(strandSpeed);
        offsets.push(strandOffset);
        hues.push(strandHue);
        depths.push(depthNorm);
        repeats.push(strandRepeats);
      }

      if (idxAttr) {
        for (let k = 0; k < idxAttr.count; k++) {
          indices.push(idxAttr.getX(k) + vertexOffset);
        }
      }

      vertexOffset += posAttr.count;
      tube.dispose();
    }
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  merged.setAttribute("aSpeed", new THREE.Float32BufferAttribute(speeds, 1));
  merged.setAttribute("aOffset", new THREE.Float32BufferAttribute(offsets, 1));
  merged.setAttribute("aHue", new THREE.Float32BufferAttribute(hues, 1));
  merged.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
  merged.setAttribute("aRepeats", new THREE.Float32BufferAttribute(repeats, 1));
  merged.setIndex(indices);
  return merged;
}

function DenseLightYarnSphere({ scrollProgress }: { scrollProgress: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  const geometry = useMemo(() => buildDenseLightYarnGeometry(), []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const s = scrollRef.current;
    uniforms.uTime.value = elapsed;

    if (meshRef.current) {
      const targetY = THREE.MathUtils.lerp(-0.95, 0.25, Math.min(1, s * 1.35));
      const targetZ = THREE.MathUtils.lerp(0, -1.2, Math.min(1, s * 1.2));
      const targetScale = THREE.MathUtils.lerp(1.0, 1.15, Math.min(1, s * 1.2));

      meshRef.current.position.x +=
        (state.pointer.x * 0.4 - meshRef.current.position.x) * 0.05;
      meshRef.current.position.y +=
        (targetY + state.pointer.y * 0.22 - meshRef.current.position.y) * 0.05;
      meshRef.current.position.z += (targetZ - meshRef.current.position.z) * 0.05;

      const curS = meshRef.current.scale.x;
      meshRef.current.scale.setScalar(curS + (targetScale - curS) * 0.05);

      // Continuous multi-axis orbital rotation
      meshRef.current.rotation.y += delta * 0.18;
      meshRef.current.rotation.x +=
        (state.pointer.y * 0.28 + Math.sin(elapsed * 0.25) * 0.15 - meshRef.current.rotation.x) *
        0.04;
      meshRef.current.rotation.z += delta * 0.04;
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, -0.95, 0]}>
      <shaderMaterial
        vertexShader={YARN_VERTEX}
        fragmentShader={YARN_FRAGMENT}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export function StudioOrbScene({ scrollProgress }: { scrollProgress: number }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(ellipse 75% 68% at 50% 60%, #100d1a 0%, #06060b 58%, #020204 100%)",
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 8.6], fov: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        {/* ZERO stray floating dust/sparkles — ONLY the 360-strand dense light yarn ball */}
        <DenseLightYarnSphere scrollProgress={scrollProgress} />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.45}
            intensity={1.15}
            radius={0.72}
          />
          <Noise opacity={0.02} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
