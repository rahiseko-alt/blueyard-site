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

  // Curated 6-color editorial luxury palette (ZERO acid green)
  vec3 curatedPalette(float idx) {
    vec3 c0 = vec3(0.957, 0.894, 0.784); // #F4E4C8 Warm Silk Ivory
    vec3 c1 = vec3(0.890, 0.651, 0.435); // #E3A66F Champagne Peach Gold
    vec3 c2 = vec3(0.784, 0.349, 0.278); // #C85947 Burnt Terracotta Coral
    vec3 c3 = vec3(0.643, 0.239, 0.451); // #A43D73 Muted Plum Magenta
    vec3 c4 = vec3(0.220, 0.290, 0.635); // #384AA2 Deep Royal Indigo
    vec3 c5 = vec3(0.353, 0.725, 0.788); // #5AB9C9 Glacial Aqua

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

  // Kajiya-Kay anisotropic silk highlight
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

    // 22 twisted micro-filaments per yarn band flowing continuously along the strand
    float flowU = vUv.x - uTime * vSpeed * 0.22 + vOffset;
    float microCoord = vUv.y * 22.0 + flowU * vTwist;
    float strandId = floor(microCoord);
    float strandF = fract(microCoord);

    // Rounded hair-filament profile + dark inter-fiber crevices
    float ridge = sin(strandF * 3.14159265);
    float crevice = smoothstep(0.05, 0.42, ridge);
    float fineGrain = 0.78 + 0.42 * hash11(strandId * 13.7 + vColorIdx * 97.1);

    // Subtle per-filament hue jitter toward warm silk ivory
    float jitter = (hash11(strandId * 7.3 + vOffset * 53.0) - 0.5) * 0.09;
    vec3 baseCol = curatedPalette(vColorIdx + jitter);
    vec3 ivory = vec3(0.98, 0.93, 0.85);
    baseCol = mix(baseCol, ivory, hash11(strandId * 3.1) * 0.26);

    // Continuous silky luminous flow racing along every single thread (no harsh white bars)
    float flowWave1 = sin(vUv.x * 12.56637 - uTime * vSpeed * 2.4 + vOffset * 6.28318) * 0.5 + 0.5;
    float flowWave2 = sin(vUv.x * 25.13274 - uTime * vSpeed * 3.6 + strandId * 0.9) * 0.5 + 0.5;
    float silkFlow = 0.76 + 0.34 * pow(flowWave1, 2.2) + 0.22 * pow(flowWave2, 4.0);

    // 3-point gallery lighting + Kajiya-Kay anisotropic silk sheen
    vec3 L1 = normalize(vec3(-0.55, 0.78, 0.65)); // Warm key upper-left
    vec3 L2 = normalize(vec3(0.75, 0.25, 0.55));  // Cool aqua/indigo fill right
    vec3 L3 = normalize(vec3(0.0, -0.75, 0.45));  // Soft warm under-bounce

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    float diff3 = max(dot(N, L3), 0.0);

    // Perturb tangent slightly per micro-filament for tactile silk shimmer
    vec3 B = normalize(cross(N, T));
    vec3 perturbedT = normalize(T + B * (strandF - 0.5) * 0.45);
    float spec1 = kajiyaSpec(perturbedT, V, L1, 26.0);
    float spec2 = kajiyaSpec(perturbedT, V, L2, 18.0);

    vec3 lit = baseCol * (
      0.24 +
      diff1 * 0.85 * vec3(1.0, 0.95, 0.88) +
      diff2 * 0.45 * vec3(0.76, 0.88, 1.0) +
      diff3 * 0.25 * vec3(1.0, 0.78, 0.68)
    );

    // Silky anisotropic highlights
    lit += mix(baseCol, ivory, 0.72) * spec1 * 0.68 * silkFlow;
    lit += vec3(0.68, 0.88, 1.0) * spec2 * 0.26;

    // Backlit rim glow on outer strands
    float fresnel = pow(1.0 - ndv, 2.8);
    lit += mix(baseCol, ivory, 0.5) * fresnel * 0.52 * vDepth;

    // Strong radial depth AO: inner layers fall into rich dark chiaroscuro crevices
    float depthAO = mix(0.14, 1.0, pow(vDepth, 2.15));
    // Inter-filament crevice darkening
    float finalShade = depthAO * (0.32 + 0.68 * crevice) * fineGrain * silkFlow;

    vec3 finalCol = lit * finalShade;
    gl_FragColor = vec4(finalCol, 1.0);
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
    // Taper opacity gracefully toward the stray hair tip
    float alpha = (1.0 - vTip) * 0.34;
    gl_FragColor = vec4(vColor * 1.15, alpha);
  }
`;

const CURATED_HEX = [
  "#F4E4C8", // Warm Silk Ivory
  "#E3A66F", // Champagne Gold
  "#C85947", // Burnt Terracotta Coral
  "#A43D73", // Muted Plum Magenta
  "#384AA2", // Deep Royal Indigo
  "#5AB9C9", // Glacial Aqua
];

/**
 * Builds ONE merged BufferGeometry of 140 cohesive multi-filament yarn bands
 * tightly wound in a dense volumetric shell (r = 1.20 -> 1.90) with radial
 * over/under weave undulation + exact analytical tangent vectors for Kajiya-Kay
 * anisotropic silk shading.
 */
function buildFibrousYarnGeometry(): {
  yarnGeo: THREE.BufferGeometry;
  hairGeo: THREE.BufferGeometry;
} {
  const bandCount = 120;
  const tubularSegments = 56;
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

  // Build outer-to-inner so GPU Early-Z rejects occluded interior fragments (massive speedup)
  for (let b = bandCount - 1; b >= 0; b--) {
    const depthNorm = b / (bandCount - 1);
    const baseRadius = 1.2 + Math.pow(depthNorm, 0.85) * 0.7;

    // Uniform 360-degree golden-spiral wrap angles
    const phi = Math.acos(1 - (2 * (b + 0.5)) / bandCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * b;
    const roll = (b * 1.618) % (Math.PI * 2);

    const quat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(phi, theta, roll)
    );

    // Weighted curated color index (extra weight on ivory & champagne gold)
    const colorIdx = (b * goldenRatio) % 1.0;
    const dir = b % 2 === 0 ? 1 : -1;
    const speed = dir * (0.35 + ((b * 37) % 100) / 180);
    const offset = (b * 0.29) % 1.0;
    const twist = 12.0 + (b % 5) * 3.0;

    // Slight organic weave undulation so outer yarn bands weave over/under
    const weaveFreq = 3 + (b % 4);
    const weaveAmp = 0.032 + depthNorm * 0.025;
    const bandRadius = 0.036 + depthNorm * 0.018;

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const lat = Math.sin(a * weaveFreq + b) * 0.055;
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

    // Generate delicate wispy backlit stray micro-hairs on outer 45% of bands
    if (depthNorm > 0.55) {
      const parentCol = new THREE.Color(
        CURATED_HEX[Math.floor(colorIdx * CURATED_HEX.length) % CURATED_HEX.length]
      );
      const hairsForBand = 9;
      for (let h = 0; h < hairsForBand; h++) {
        const uPos = ((h + 0.5) / hairsForBand + b * 0.13) % 1.0;
        const p0 = curve.getPointAt(uPos);
        const tDir = curve.getTangentAt(uPos);
        const nDir = p0.clone().normalize();
        const curlLen = 0.09 + ((b * 11 + h * 7) % 10) * 0.012;

        // 2-segment tiny curved mohair wisp protruding slightly from the outer band
        const p1 = p0
          .clone()
          .addScaledVector(nDir, curlLen * 0.55)
          .addScaledVector(tDir, curlLen * 0.45);
        const p2 = p1
          .clone()
          .addScaledVector(nDir, curlLen * 0.35)
          .addScaledVector(tDir, curlLen * 0.65);

        hairPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
        hairPositions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);

        for (let c = 0; c < 4; c++) {
          hairColors.push(parentCol.r, parentCol.g, parentCol.b);
        }
        hairTips.push(0.0, 0.5, 0.5, 1.0);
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
      // Cleanly framed below the hero headline (zero text collision, zero bottom clipping)
      const targetY = THREE.MathUtils.lerp(-0.52, 0.22, Math.min(1, s * 1.4));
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
    <group ref={groupRef} position={[0, -0.52, 0]}>
      {/* Layer 1: Deep pitch-dark inner occlusion core (prevents background leaking through crevices) */}
      <mesh>
        <sphereGeometry args={[1.22, 32, 32]} />
        <meshBasicMaterial color="#030205" />
      </mesh>

      {/* Layer 2: 140 Densely Wound Multi-Filament Silk Yarn Bands (22 micro-fibers per band) */}
      <mesh geometry={yarnGeo}>
        <shaderMaterial
          vertexShader={YARN_VERTEX}
          fragmentShader={YARN_FRAGMENT}
          uniforms={uniforms}
        />
      </mesh>

      {/* Layer 3: Wispy Backlit Outer Micro-Hairs ("Mohair Halo") */}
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
          toneMappingExposure: 1.04,
        }}
      >
        <color attach="background" args={["#000000"]} />

        <FibrousLightYarnOrb scrollProgress={scrollProgress} />

        {/* Subtle gallery Bloom strictly on top silk highlights — ZERO dirty static Noise */}
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.86}
            luminanceSmoothing={0.35}
            intensity={0.44}
            radius={0.55}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
