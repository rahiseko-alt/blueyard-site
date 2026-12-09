"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";

const YARN_VERTEX = `
  attribute float aSpeed;
  attribute float aOffset;
  attribute float aColorIdx;
  attribute float aDepth;
  attribute float aTwist;
  attribute vec3 aTangent;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec3 vViewPos;
  varying float vSpeed;
  varying float vOffset;
  varying float vColorIdx;
  varying float vDepth;
  varying float vTwist;

  void main() {
    vUv = uv;
    vSpeed = aSpeed;
    vOffset = aOffset;
    vColorIdx = aColorIdx;
    vDepth = aDepth;
    vTwist = aTwist;

    vNormal = normalize(normalMatrix * normal);
    vTangent = normalize(normalMatrix * aTangent);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const YARN_FRAGMENT = `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec3 vViewPos;
  varying float vSpeed;
  varying float vOffset;
  varying float vColorIdx;
  varying float vDepth;
  varying float vTwist;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  // Deep jewel-toned 6-color editorial palette (rich saturation, zero chalky pastel, zero green)
  vec3 jewelPalette(float idx) {
    vec3 c0 = vec3(0.949, 0.843, 0.659); // #F2D7A8 Warm Silk Cream
    vec3 c1 = vec3(0.902, 0.659, 0.361); // #E6A85C Burnished Champagne Gold
    vec3 c2 = vec3(0.851, 0.345, 0.184); // #D9582F Fiery Copper Terracotta
    vec3 c3 = vec3(0.690, 0.157, 0.408); // #B02868 Lush Berry Magenta
    vec3 c4 = vec3(0.118, 0.184, 0.561); // #1E2F8F Deep Royal Cobalt
    vec3 c5 = vec3(0.161, 0.651, 0.737); // #29A6BC Vivid Glacial Cyan

    float t = fract(idx) * 6.0;
    float f = fract(t);
    int i = int(floor(t));
    if (i == 0) return mix(c0, c1, f);
    if (i == 1) return mix(c1, c2, f);
    if (i == 2) return mix(c2, c3, f);
    if (i == 3) return mix(c3, c4, f);
    if (i == 4) return mix(c4, c5, f);
    return mix(c5, c0, f);
  }

  // Kajiya-Kay anisotropic silk specular
  float kajiyaSpec(vec3 T, vec3 V, vec3 L, float power) {
    vec3 H = normalize(L + V);
    float tdoth = dot(T, H);
    float sinTH = sqrt(max(0.0, 1.0 - tdoth * tdoth));
    return pow(sinTH, power);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 T = normalize(vTangent);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);

    // Long, sleek, combed longitudinal silk filaments (only 2-3 gentle turns over full 360 loop!)
    float flowU = vUv.x - uTime * vSpeed * 0.18 + vOffset;
    float micro1 = vUv.y * 18.0 + flowU * vTwist;
    float micro2 = vUv.y * 36.0 - flowU * (vTwist * 0.5);

    float strandId = floor(micro1);
    float strandF = fract(micro1);

    // Sleek combed hair ridges + deep velvet crevices between micro-filaments
    float ridge1 = sin(strandF * 3.14159265);
    float ridge2 = sin(fract(micro2) * 3.14159265);
    float crevice = smoothstep(0.06, 0.48, ridge1) * (0.72 + 0.28 * ridge2);
    float strandVar = 0.72 + 0.52 * hash11(strandId * 17.3 + vColorIdx * 91.7);

    // Rich saturated strand hue with subtle per-filament jewel shimmer
    float jitter = (hash11(strandId * 9.1 + vOffset * 41.0) - 0.5) * 0.07;
    vec3 baseCol = jewelPalette(vColorIdx + jitter);
    vec3 warmSilk = vec3(1.0, 0.92, 0.78);

    // Continuous silky luminous flow racing along EVERY thread
    float flow1 = sin(vUv.x * 12.56637 - uTime * vSpeed * 2.6 + vOffset * 6.28318) * 0.5 + 0.5;
    float flow2 = sin(vUv.x * 18.84955 - uTime * vSpeed * 3.8 + strandId * 1.1) * 0.5 + 0.5;
    float silkFlow = 0.72 + 0.36 * pow(flow1, 2.0) + 0.28 * pow(flow2, 3.5);

    // Sculptural 3-point lighting with hue-tinted specular (prevents chalky white washout!)
    vec3 L1 = normalize(vec3(-0.6, 0.75, 0.6));
    vec3 L2 = normalize(vec3(0.75, 0.2, 0.55));
    vec3 L3 = normalize(vec3(0.0, -0.8, 0.4));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    float diff3 = max(dot(N, L3), 0.0);

    vec3 B = normalize(cross(N, T));
    vec3 perturbedT = normalize(T + B * (strandF - 0.5) * 0.22);
    float spec1 = kajiyaSpec(perturbedT, V, L1, 22.0);
    float spec2 = kajiyaSpec(perturbedT, V, L2, 16.0);

    // Deep chiaroscuro base (low ambient so crevices stay dark & jewel colors stay rich)
    vec3 lit = baseCol * (
      0.16 +
      diff1 * 0.82 +
      diff2 * 0.42 +
      diff3 * 0.22
    );

    // Hue-tinted anisotropic silk specular (preserves rich saturation!)
    vec3 specTint = mix(baseCol * 1.45, warmSilk, 0.38);
    lit += specTint * spec1 * 0.72 * silkFlow;
    lit += mix(baseCol * 1.3, vec3(0.55, 0.88, 1.0), 0.35) * spec2 * 0.32;

    // Colored translucent Fresnel self-luminescence (silky backlit glow, zero white blowout)
    float fresnel = pow(1.0 - ndv, 2.6);
    lit += mix(baseCol * 1.55, warmSilk, 0.25) * fresnel * 0.65 * vDepth;

    // Strong radial depth occlusion + crevice shading
    float depthAO = mix(0.12, 1.0, pow(vDepth, 2.1));
    vec3 finalCol = lit * depthAO * (0.28 + 0.72 * crevice) * strandVar * silkFlow;

    // Soft shoulder highlight compression so outer rim never clips to harsh solid white
    finalCol = finalCol / (1.0 + finalCol * 0.28);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

// Soft atmospheric aura strictly hugging the sphere perimeter (warm copper-amber + cool aqua)
const AURA_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const AURA_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float rim = pow(clamp(0.72 - abs(dot(N, V)), 0.0, 1.0), 3.2);
    float side = smoothstep(-1.5, 1.5, vLocalPos.x);
    vec3 warmCopper = vec3(0.85, 0.42, 0.22);
    vec3 coolAqua = vec3(0.20, 0.62, 0.78);
    vec3 col = mix(warmCopper, coolAqua, side);
    gl_FragColor = vec4(col, rim * 0.24);
  }
`;

const HAIR_VERTEX = `
  attribute vec3 aColor;
  attribute float aTip;
  varying vec3 vColor;
  varying float vTip;
  void main() {
    vColor = aColor;
    vTip = aTip;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HAIR_FRAGMENT = `
  varying vec3 vColor;
  varying float vTip;
  void main() {
    float alpha = (1.0 - vTip) * 0.48;
    gl_FragColor = vec4(vColor * 1.25, alpha);
  }
`;

const CURATED_HEX = [
  "#F2D7A8", // Warm Silk Cream
  "#E6A85C", // Burnished Gold
  "#D9582F", // Fiery Copper
  "#B02868", // Berry Magenta
  "#1E2F8F", // Royal Cobalt
  "#29A6BC", // Glacial Cyan
];

/**
 * Builds ONE merged BufferGeometry of 165 tautly wound, silky multi-filament
 * yarn bands (outer-to-inner for Early-Z) + 1,500 backlit wispy mohair arcs.
 */
function buildFibrousYarnGeometry(): {
  yarnGeo: THREE.BufferGeometry;
  hairGeo: THREE.BufferGeometry;
} {
  const bandCount = 165;
  const tubularSegments = 54;
  const radialSegments = 6;

  const positions: number[] = [];
  const normals: number[] = [];
  const tangents: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const speeds: number[] = [];
  const offsets: number[] = [];
  const colorIdxs: number[] = [];
  const depths: number[] = [];
  const twists: number[] = [];

  const hairPositions: number[] = [];
  const hairColors: number[] = [];
  const hairTips: number[] = [];

  let vertexOffset = 0;
  const goldenRatio = 0.61803398875;

  // Outer-to-inner order for GPU Early-Z rejection
  for (let b = bandCount - 1; b >= 0; b--) {
    const depthNorm = b / (bandCount - 1);
    const baseRadius = 1.28 + Math.pow(depthNorm, 0.82) * 0.64;

    const phi = Math.acos(1 - (2 * (b + 0.5)) / bandCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * b;
    const roll = (b * 1.618) % (Math.PI * 2);

    const quat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(phi, theta, roll)
    );

    const colorIdx = (b * goldenRatio) % 1.0;
    const dir = b % 2 === 0 ? 1 : -1;
    const speed = dir * (0.34 + ((b * 37) % 100) / 180);
    const offset = (b * 0.29) % 1.0;
    // Only 2–3 gentle lazy turns over the ENTIRE 360° loop (sleek combed silk, zero wicker!)
    const twist = 2.0 + (b % 3) * 0.8;

    // Taut spherical tension (tiny subtle weave, zero lumpy twig kinks)
    const weaveFreq = 2 + (b % 3);
    const weaveAmp = 0.009 + depthNorm * 0.006;
    const bandRadius = 0.025 + depthNorm * 0.011;

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const lat = Math.sin(a * weaveFreq + b) * 0.022;
      const r = baseRadius + Math.cos(a * weaveFreq + b * 0.7) * weaveAmp;
      const v = new THREE.Vector3(
        Math.cos(a) * Math.cos(lat) * r,
        Math.sin(lat) * r,
        Math.sin(a) * Math.cos(lat) * r
      ).applyQuaternion(quat);
      pts.push(v);
    }

    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.TubeGeometry(
      curve,
      tubularSegments,
      bandRadius,
      radialSegments,
      true
    );

    const posAttr = tube.attributes.position;
    const normAttr = tube.attributes.normal;
    const uvAttr = tube.attributes.uv;
    const idxAttr = tube.index;

    for (let v = 0; v < posAttr.count; v++) {
      const u = uvAttr.getX(v);
      const tan = curve.getTangentAt(u % 1);
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      normals.push(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v));
      tangents.push(tan.x, tan.y, tan.z);
      uvs.push(u, uvAttr.getY(v));
      speeds.push(speed);
      offsets.push(offset);
      colorIdxs.push(colorIdx);
      depths.push(depthNorm);
      twists.push(twist);
    }

    if (idxAttr) {
      for (let k = 0; k < idxAttr.count; k++) {
        indices.push(idxAttr.getX(k) + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
    tube.dispose();

    // 1,500+ wispy backlit outer mohair micro-arcs hugging 1.00R -> 1.07R
    if (depthNorm > 0.58) {
      const parentCol = new THREE.Color(
        CURATED_HEX[Math.floor(colorIdx * CURATED_HEX.length) % CURATED_HEX.length]
      );
      const hairsForBand = 22;
      for (let h = 0; h < hairsForBand; h++) {
        const uPos = ((h + 0.5) / hairsForBand + b * 0.13) % 1.0;
        const p0 = curve.getPointAt(uPos);
        const tDir = curve.getTangentAt(uPos);
        const nDir = p0.clone().normalize();
        const curlLen = 0.095 + ((b * 11 + h * 7) % 10) * 0.014;

        const p1 = p0
          .clone()
          .addScaledVector(nDir, curlLen * 0.52)
          .addScaledVector(tDir, curlLen * 0.55);
        const p2 = p1
          .clone()
          .addScaledVector(nDir, curlLen * 0.22)
          .addScaledVector(tDir, curlLen * 0.78);

        hairPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
        hairPositions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);

        for (let c = 0; c < 4; c++) {
          hairColors.push(parentCol.r, parentCol.g, parentCol.b);
        }
        hairTips.push(0.0, 0.45, 0.45, 1.0);
      }
    }
  }

  const yarnGeo = new THREE.BufferGeometry();
  yarnGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  yarnGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  yarnGeo.setAttribute("aTangent", new THREE.Float32BufferAttribute(tangents, 3));
  yarnGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  yarnGeo.setAttribute("aSpeed", new THREE.Float32BufferAttribute(speeds, 1));
  yarnGeo.setAttribute("aOffset", new THREE.Float32BufferAttribute(offsets, 1));
  yarnGeo.setAttribute("aColorIdx", new THREE.Float32BufferAttribute(colorIdxs, 1));
  yarnGeo.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
  yarnGeo.setAttribute("aTwist", new THREE.Float32BufferAttribute(twists, 1));
  yarnGeo.setIndex(indices);

  const hairGeo = new THREE.BufferGeometry();
  hairGeo.setAttribute("position", new THREE.Float32BufferAttribute(hairPositions, 3));
  hairGeo.setAttribute("aColor", new THREE.Float32BufferAttribute(hairColors, 3));
  hairGeo.setAttribute("aTip", new THREE.Float32BufferAttribute(hairTips, 1));

  return { yarnGeo, hairGeo };
}

function FibrousLightYarnOrb({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  const { yarnGeo, hairGeo } = useMemo(() => buildFibrousYarnGeometry(), []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const s = scrollRef.current;
    uniforms.uTime.value = elapsed;

    if (groupRef.current) {
      const targetY = THREE.MathUtils.lerp(-0.48, 0.22, Math.min(1, s * 1.4));
      const targetZ = THREE.MathUtils.lerp(0, -1.0, Math.min(1, s * 1.2));
      const targetScale = THREE.MathUtils.lerp(1.0, 1.12, Math.min(1, s * 1.2));

      groupRef.current.position.x +=
        (state.pointer.x * 0.32 - groupRef.current.position.x) * 0.05;
      groupRef.current.position.y +=
        (targetY + state.pointer.y * 0.18 - groupRef.current.position.y) * 0.05;
      groupRef.current.position.z += (targetZ - groupRef.current.position.z) * 0.05;

      const curS = groupRef.current.scale.x;
      groupRef.current.scale.setScalar(curS + (targetScale - curS) * 0.05);

      groupRef.current.rotation.y += delta * 0.16;
      groupRef.current.rotation.x +=
        (state.pointer.y * 0.22 + Math.sin(elapsed * 0.22) * 0.12 - groupRef.current.rotation.x) *
        0.04;
      groupRef.current.rotation.z += delta * 0.035;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.48, 0]}>
      {/* Deep pitch-dark inner occlusion core */}
      <mesh>
        <sphereGeometry args={[1.28, 32, 32]} />
        <meshBasicMaterial color="#020204" />
      </mesh>

      {/* Soft colored atmospheric aura bleeding softly into the black void */}
      <mesh>
        <sphereGeometry args={[2.18, 32, 32]} />
        <shaderMaterial
          vertexShader={AURA_VERTEX}
          fragmentShader={AURA_FRAGMENT}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* 165 Tautly Wound Jewel-Toned Combed Silk Light Bands */}
      <mesh geometry={yarnGeo}>
        <shaderMaterial
          vertexShader={YARN_VERTEX}
          fragmentShader={YARN_FRAGMENT}
          uniforms={uniforms}
        />
      </mesh>

      {/* 1,500+ Backlit Wispy Mohair Micro-Hairs */}
      <lineSegments geometry={hairGeo}>
        <shaderMaterial
          vertexShader={HAIR_VERTEX}
          fragmentShader={HAIR_FRAGMENT}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
  );
}

export function StudioOrbScene({ scrollProgress }: { scrollProgress: number }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none bg-black"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.1, 9.2], fov: 36 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <color attach="background" args={["#000000"]} />

        <FibrousLightYarnOrb scrollProgress={scrollProgress} />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.78}
            luminanceSmoothing={0.35}
            intensity={0.55}
            radius={0.62}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
