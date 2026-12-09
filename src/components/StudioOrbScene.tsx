"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  Lightformer,
  MeshDistortMaterial,
  MeshTransmissionMaterial,
  Sparkles,
} from "@react-three/drei";
import { EffectComposer, Bloom, Noise } from "@react-three/postprocessing";

function FineStardustShell() {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const count = 4200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    const cCoral = new THREE.Color("#E84D3D");
    const cPeach = new THREE.Color("#FF9E7D");
    const cWhite = new THREE.Color("#FFFDF9");

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const r = 2.66 + (Math.random() - 0.35) * 0.28;
      pos[i * 3] = Math.cos(theta) * rAtY * r;
      pos[i * 3 + 1] = y * r;
      pos[i * 3 + 2] = Math.sin(theta) * rAtY * r;

      const pick = Math.random();
      const chosen = pick > 0.62 ? cWhite : pick > 0.25 ? cPeach : cCoral;
      col[i * 3] = chosen.r;
      col[i * 3 + 1] = chosen.g;
      col[i * 3 + 2] = chosen.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.055;
    pointsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.08;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.024}
        vertexColors
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function HeroOpalescentOrb({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const s = scrollRef.current;

    if (groupRef.current) {
      // Rise from bottom edge like blueyard.com hero, then glide gently upward on scroll
      const targetY = THREE.MathUtils.lerp(-2.15, 0.45, Math.min(1, s * 1.45));
      const targetX = state.pointer.x * 0.35;
      const targetZ = THREE.MathUtils.lerp(0, -1.2, Math.min(1, s * 1.3));

      groupRef.current.position.x += (targetX - groupRef.current.position.x) * 0.05;
      groupRef.current.position.y +=
        (targetY + state.pointer.y * 0.18 - groupRef.current.position.y) * 0.05;
      groupRef.current.position.z += (targetZ - groupRef.current.position.z) * 0.05;

      groupRef.current.rotation.y += delta * 0.08;
      groupRef.current.rotation.x +=
        (state.pointer.y * 0.14 - groupRef.current.rotation.x) * 0.04;
    }

    if (coreRef.current) {
      coreRef.current.rotation.y = -t * 0.18;
      coreRef.current.rotation.z = t * 0.11;
    }
  });

  return (
    <group ref={groupRef} position={[0, -2.15, 0]}>
      <Float speed={1.1} rotationIntensity={0.12} floatIntensity={0.18}>
        {/* 1. Inner Luminous Coral-Peach Organic Core */}
        <mesh ref={coreRef} scale={1.85}>
          <icosahedronGeometry args={[1, 24]} />
          <MeshDistortMaterial
            color="#FF6F5E"
            emissive="#FF8666"
            emissiveIntensity={1.15}
            roughness={0.22}
            metalness={0.05}
            distort={0.34}
            speed={1.8}
            toneMapped={false}
          />
        </mesh>

        {/* 2. Secondary Warm Amber-Rose Subsurface Cloud */}
        <mesh scale={2.15} rotation={[0.4, 0.8, 0.2]}>
          <icosahedronGeometry args={[1, 16]} />
          <MeshDistortMaterial
            color="#FFC5A8"
            emissive="#FFB190"
            emissiveIntensity={0.45}
            roughness={0.35}
            transparent
            opacity={0.48}
            distort={0.24}
            speed={1.2}
          />
        </mesh>

        {/* 3. Outer Photorealistic Optical Glass Shell (Real Refraction + Chromatic Dispersion) */}
        <mesh scale={2.65}>
          <sphereGeometry args={[1, 96, 96]} />
          <MeshTransmissionMaterial
            backside
            samples={8}
            resolution={512}
            transmission={0.96}
            roughness={0.07}
            thickness={1.85}
            ior={1.32}
            chromaticAberration={0.14}
            anisotropy={0.25}
            distortion={0.28}
            distortionScale={0.45}
            temporalDistortion={0.14}
            attenuationDistance={2.8}
            attenuationColor="#FFB09B"
            color="#FFF7F4"
          />
        </mesh>

        {/* 4. Ultra-Fine Fibonacci Stippled Stardust Shell */}
        <FineStardustShell />

        {/* 5. Softly Floating Rim Sparkles (White & Coral Gold) */}
        <Sparkles
          count={140}
          scale={6.4}
          size={2.6}
          speed={0.32}
          opacity={0.85}
          color="#FFFDF8"
        />
        <Sparkles
          count={90}
          scale={5.8}
          size={2.2}
          speed={0.28}
          opacity={0.75}
          color="#FF7C66"
        />
      </Float>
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
          "radial-gradient(ellipse 85% 70% at 50% 78%, #FFE2D2 0%, #FFF1E8 42%, #FFF6F4 100%)",
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.35, 9.2], fov: 38 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        {/* Studio Key & Rim Lights */}
        <ambientLight intensity={0.9} color="#FFF4EC" />
        <directionalLight position={[5, 7, 6]} intensity={2.2} color="#FFF0DC" />
        <directionalLight position={[-6, 2, 4]} intensity={1.4} color="#FFAE9E" />
        <pointLight position={[0, -2, 4]} intensity={1.8} color="#FF7B63" />

        {/* Procedural Studio Softbox HDRI Environment (Real Glass Reflections) */}
        <Environment resolution={256} frames={1}>
          <group rotation={[-Math.PI / 3, 0, 0]}>
            <Lightformer
              form="rect"
              intensity={3.5}
              color="#FFF4E4"
              position={[0, 6, 4]}
              scale={[12, 4, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="circle"
              intensity={4.2}
              color="#FFA494"
              position={[-7, 2, 2]}
              scale={6}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="circle"
              intensity={3.0}
              color="#E2DAFF"
              position={[7, 3, -2]}
              scale={6}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={2.6}
              color="#FFD5B8"
              position={[0, -5, 2]}
              scale={10}
              target={[0, 0, 0]}
            />
          </group>
        </Environment>

        <HeroOpalescentOrb scrollProgress={scrollProgress} />

        {/* Cinema Post-Processing: Optical Bloom + Subtle Film Grain */}
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.85}
            intensity={0.72}
            radius={0.72}
          />
          <Noise opacity={0.025} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
