"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Noise } from "@react-three/postprocessing";

const STREAM_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STREAM_FRAGMENT = `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOffset;
  uniform float uRepeats;
  uniform vec3 uColorHead;
  uniform vec3 uColorTail;
  varying vec2 vUv;

  void main() {
    // Rapidly racing comet-like light packets with silky exponential tails
    float phase = fract(vUv.x * uRepeats - uTime * uSpeed + uOffset);
    float tail = pow(phase, 3.8);
    float head = pow(phase, 22.0);

    // Soft cross-section glow across tube width
    float tubeCore = sin(vUv.y * 3.14159265);
    tubeCore = pow(max(tubeCore, 0.0), 0.65);

    vec3 col = mix(uColorTail, uColorHead, clamp(head * 1.4 + tail * 0.45, 0.0, 1.0));
    // Push HDR intensity > 1.0 so mipmapBlur Bloom creates lush optical light halos
    col *= (0.45 + tail * 1.65 + head * 3.2);

    float alpha = (0.06 + tail * 0.78 + head * 0.95) * tubeCore;
    gl_FragColor = vec4(col, alpha);
  }
`;

const CORE_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 core = vec3(0.03, 0.03, 0.06);
    vec3 rim = vec3(0.45, 0.36, 0.85) * fresnel * 0.65;
    gl_FragColor = vec4(core + rim, 0.92);
  }
`;

interface StreamSpec {
  geometry: THREE.TubeGeometry;
  uniforms: {
    uTime: { value: number };
    uSpeed: { value: number };
    uOffset: { value: number };
    uRepeats: { value: number };
    uColorHead: { value: THREE.Color };
    uColorTail: { value: THREE.Color };
  };
  rotSpeed: [number, number, number];
}

function SwirlingLightSphere({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  const streams = useMemo<StreamSpec[]>(() => {
    const list: StreamSpec[] = [];
    const total = 78;
    const headPalette = [
      new THREE.Color("#FFF7EB"),
      new THREE.Color("#FFE4C4"),
      new THREE.Color("#E4F9FF"),
      new THREE.Color("#F3E8FF"),
    ];
    const tailPalette = [
      new THREE.Color("#FF6B4A"), // Luminous coral-amber
      new THREE.Color("#7B61FF"), // Electric indigo-violet
      new THREE.Color("#38E8FF"), // Crisp cyan
      new THREE.Color("#FF89C0"), // Rose-magenta
      new THREE.Color("#FFB86C"), // Warm gold
    ];

    for (let i = 0; i < total; i++) {
      const layer = i % 3;
      const baseRadius = 2.08 + layer * 0.24 + ((i * 17) % 10) * 0.015;
      const tiltX = ((i * 2.39996) % (Math.PI * 2));
      const tiltZ = ((i * 1.17) % Math.PI) - Math.PI * 0.5;
      const waveFreq = 2 + (i % 4);
      const waveAmp = 0.08 + (i % 3) * 0.055;
      const segs = 96;
      const pts: THREE.Vector3[] = [];

      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(tiltX, (i * 0.43) % (Math.PI * 2), tiltZ)
      );

      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const lat = Math.sin(a * waveFreq + i) * waveAmp;
        const r = baseRadius + Math.cos(a * (waveFreq + 1)) * 0.04;
        const v = new THREE.Vector3(
          Math.cos(a) * Math.cos(lat) * r,
          Math.sin(lat) * r,
          Math.sin(a) * Math.cos(lat) * r
        ).applyQuaternion(q);
        pts.push(v);
      }

      const curve = new THREE.CatmullRomCurve3(pts, true);
      const thickness = layer === 0 ? 0.0075 : layer === 1 ? 0.0105 : 0.006;
      const geometry = new THREE.TubeGeometry(curve, 110, thickness, 5, true);

      const dir = i % 2 === 0 ? 1 : -1;
      list.push({
        geometry,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: dir * (0.28 + ((i * 31) % 100) / 140) },
          uOffset: { value: (i * 0.37) % 1.0 },
          uRepeats: { value: 1 + (i % 3) },
          uColorHead: { value: headPalette[i % headPalette.length] },
          uColorTail: { value: tailPalette[i % tailPalette.length] },
        },
        rotSpeed: [
          dir * 0.025,
          dir * (0.04 + (layer * 0.02)),
          0.012,
        ],
      });
    }
    return list;
  }, []);

  // Fine orbiting stardust in the slipstream
  const dustGeo = useMemo(() => {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const r = 2.15 + Math.random() * 0.95;
      pos[i * 3] = Math.cos(theta) * rAtY * r;
      pos[i * 3 + 1] = y * r;
      pos[i * 3 + 2] = Math.sin(theta) * rAtY * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  const dustRef = useRef<THREE.Points>(null);

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const s = scrollRef.current;

    streams.forEach((st) => {
      st.uniforms.uTime.value = elapsed;
    });

    if (groupRef.current) {
      // Positioned gracefully below the hero headline, gliding up & expanding slightly on scroll
      const targetY = THREE.MathUtils.lerp(-1.15, 0.25, Math.min(1, s * 1.4));
      const targetZ = THREE.MathUtils.lerp(0, -1.4, Math.min(1, s * 1.2));
      const targetScale = THREE.MathUtils.lerp(1.0, 1.18, Math.min(1, s * 1.2));

      groupRef.current.position.x +=
        (state.pointer.x * 0.45 - groupRef.current.position.x) * 0.05;
      groupRef.current.position.y +=
        (targetY + state.pointer.y * 0.25 - groupRef.current.position.y) * 0.05;
      groupRef.current.position.z += (targetZ - groupRef.current.position.z) * 0.05;

      const curS = groupRef.current.scale.x;
      const nextS = curS + (targetScale - curS) * 0.05;
      groupRef.current.scale.setScalar(nextS);

      groupRef.current.rotation.y += delta * 0.16;
      groupRef.current.rotation.x +=
        (state.pointer.y * 0.22 - groupRef.current.rotation.x) * 0.04;
    }

    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * 0.11;
      dustRef.current.rotation.z += delta * 0.04;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.15, 0]}>
      {/* Subtle dark gravitational inner core for 3D front/back depth separation */}
      <mesh>
        <sphereGeometry args={[1.94, 48, 48]} />
        <shaderMaterial
          vertexShader={CORE_VERTEX}
          fragmentShader={CORE_FRAGMENT}
          transparent
        />
      </mesh>

      {/* 78 Swirling Luminous Light-Stream Filaments */}
      {streams.map((st, idx) => (
        <mesh key={idx} geometry={st.geometry}>
          <shaderMaterial
            vertexShader={STREAM_VERTEX}
            fragmentShader={STREAM_FRAGMENT}
            uniforms={st.uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Slipstream Stardust Particles */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          color="#E8F2FF"
          size={0.022}
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Outer Ambient Light Sparks */}
      <Sparkles
        count={110}
        scale={7.2}
        size={2.2}
        speed={0.4}
        opacity={0.75}
        color="#FFF2DF"
      />
    </group>
  );
}

export function StudioOrbScene({ scrollProgress }: { scrollProgress: number }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(ellipse 80% 70% at 50% 62%, #171329 0%, #0b0b14 55%, #06060a 100%)",
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.25, 8.8], fov: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
      >
        <SwirlingLightSphere scrollProgress={scrollProgress} />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.35}
            intensity={1.35}
            radius={0.78}
          />
          <Noise opacity={0.028} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
