"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export type WebGLThemeKey =
  | "landing"
  | "computing"
  | "engineering"
  | "biology"
  | "crypto"
  | "team";

const THEME_PALETTES: Record<WebGLThemeKey, [string, string, string]> = {
  landing: ["#d48291", "#ffcf9e", "#7ba5e6"],
  computing: ["#6344d5", "#7ba5e6", "#bab8e4"],
  engineering: ["#279cfb", "#94c6ea", "#ebd7ce"],
  biology: ["#19c9c9", "#8ceae4", "#119898"],
  crypto: ["#af7fd2", "#f9aab8", "#e3a2ef"],
  team: ["#c489fa", "#ff86f4", "#f3cdff"],
};

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying float vNoise;

  // Compact 3D sin-wave organic displacement
  float waveField(vec3 p, float t) {
    float w1 = sin(p.x * 1.45 + t * 0.75) * cos(p.y * 1.35 - t * 0.55);
    float w2 = sin(p.z * 1.6 + t * 0.65) * cos(p.x * 0.9 + p.y * 1.1 + t * 0.4);
    float w3 = sin((p.x + p.y + p.z) * 1.2 - t * 0.85);
    return (w1 + w2 * 0.7 + w3 * 0.45) * 0.24;
  }

  void main() {
    vNormal = normalize(normalMatrix * normal);
    float n = waveField(position, uTime + uScroll * 1.6);
    vNoise = n;
    vec3 displaced = position + normal * n;
    displaced.x += uMouse.x * 0.18 * (0.5 + n);
    displaced.y += uMouse.y * 0.18 * (0.5 + n);
    vPos = displaced;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying float vNoise;

  void main() {
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.2);
    float mix1 = clamp(vNormal.x * 0.5 + 0.5 + vNoise * 1.4, 0.0, 1.0);
    float mix2 = clamp(vNormal.y * 0.5 + 0.5 + sin(uTime * 0.4 + vPos.z) * 0.25, 0.0, 1.0);

    vec3 col = mix(uColorA, uColorB, mix1);
    col = mix(col, uColorC, mix2 * 0.65);
    // Iridescent alabaster specular sheen
    col = mix(col, vec3(1.0, 0.97, 0.96), fresnel * 0.48);

    float alpha = 0.42 + fresnel * 0.48;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function BlueYardWebGL({
  activeTheme,
  scrollProgress,
}: {
  activeTheme: WebGLThemeKey;
  scrollProgress: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<WebGLThemeKey>(activeTheme);
  const scrollRef = useRef<number>(scrollProgress);

  themeRef.current = activeTheme;
  scrollRef.current = scrollProgress;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      renderer = null;
    }

    // Fallback 2D canvas 3D-projected wireframe + iridescent aura if WebGL is unavailable
    if (!renderer) {
      const canvas = document.createElement("canvas");
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.display = "block";
      container.appendChild(canvas);
      const ctx = canvas.getContext("2d");
      let rafFallback = 0;

      const resize2d = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
      };
      resize2d();
      window.addEventListener("resize", resize2d);

      const draw2d = (now: number) => {
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const t = now * 0.0006;
          const s = scrollRef.current;
          const [cA, cB, cC] = THEME_PALETTES[themeRef.current];

          ctx.clearRect(0, 0, w, h);

          // Luminous organic iridescent halo
          const cx = w * (0.5 + Math.sin(s * Math.PI * 3.5) * 0.16);
          const cy = h * (0.52 + Math.cos(t * 0.9) * 0.04);
          const rad = Math.min(w, h) * 0.42;

          const grad = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
          grad.addColorStop(0, `${cA}66`);
          grad.addColorStop(0.5, `${cB}44`);
          grad.addColorStop(1, `${cC}00`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();

          // Rotating 3D-projected geodesic rings
          ctx.strokeStyle = `${cA}48`;
          ctx.lineWidth = 1.25;
          for (let ring = 0; ring < 7; ring++) {
            const phase = t + ring * 0.45 + s * 4.5;
            ctx.beginPath();
            for (let i = 0; i <= 72; i++) {
              const a = (i / 72) * Math.PI * 2;
              const rx = Math.cos(a) * rad * (0.58 + 0.18 * Math.sin(a * 3 + phase));
              const ry =
                Math.sin(a) *
                rad *
                (0.32 + 0.16 * Math.cos(a * 2 - phase)) *
                Math.cos(ring * 0.35 + t * 0.4);
              const px = cx + rx * Math.cos(phase * 0.35) - ry * Math.sin(phase * 0.35);
              const py = cy + rx * Math.sin(phase * 0.35) + ry * Math.cos(phase * 0.35);
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
        rafFallback = requestAnimationFrame(draw2d);
      };

      rafFallback = requestAnimationFrame(draw2d);
      return () => {
        cancelAnimationFrame(rafFallback);
        window.removeEventListener("resize", resize2d);
        if (container.contains(canvas)) container.removeChild(canvas);
      };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 5.4);

    const group = new THREE.Group();
    scene.add(group);

    // 1. Central iridescent morphing fabric sculpture (TorusKnot + custom GLSL shader)
    const knotGeo = new THREE.TorusKnotGeometry(1.48, 0.44, 140, 28, 2, 3);
    const initialColors = THEME_PALETTES[themeRef.current];
    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: new THREE.Color(initialColors[0]) },
      uColorB: { value: new THREE.Color(initialColors[1]) },
      uColorC: { value: new THREE.Color(initialColors[2]) },
    };

    const shaderMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sculpture = new THREE.Mesh(knotGeo, shaderMat);
    group.add(sculpture);

    // 2. Architectural wireframe geodesic cage orbiting the sculpture
    const icoGeo = new THREE.IcosahedronGeometry(2.6, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialColors[0]),
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const wireMesh = new THREE.Mesh(icoGeo, wireMat);
    group.add(wireMesh);

    // 3. Subtle floating quantum particle field
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.2 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: new THREE.Color(initialColors[1]),
      size: 0.036,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const targetMouse = new THREE.Vector2(0, 0);
    const targetColorA = new THREE.Color(initialColors[0]);
    const targetColorB = new THREE.Color(initialColors[1]);
    const targetColorC = new THREE.Color(initialColors[2]);

    const onPointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const onResize = () => {
      if (!renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      uniforms.uTime.value += dt * 0.8;
      uniforms.uScroll.value += (scrollRef.current - uniforms.uScroll.value) * 0.08;
      uniforms.uMouse.value.lerp(targetMouse, 0.06);

      const pal = THEME_PALETTES[themeRef.current];
      targetColorA.set(pal[0]);
      targetColorB.set(pal[1]);
      targetColorC.set(pal[2]);

      uniforms.uColorA.value.lerp(targetColorA, 0.05);
      uniforms.uColorB.value.lerp(targetColorB, 0.05);
      uniforms.uColorC.value.lerp(targetColorC, 0.05);
      wireMat.color.lerp(targetColorA, 0.05);
      particleMat.color.lerp(targetColorB, 0.05);

      const s = uniforms.uScroll.value;
      sculpture.rotation.x = uniforms.uTime.value * 0.18 + s * Math.PI * 1.4;
      sculpture.rotation.y = uniforms.uTime.value * 0.24 + s * Math.PI * 2.2;
      wireMesh.rotation.x = -uniforms.uTime.value * 0.07 - s * 1.2;
      wireMesh.rotation.y = uniforms.uTime.value * 0.09 + s * 1.6;
      particles.rotation.y = uniforms.uTime.value * 0.03 + s * 0.6;

      const targetX = Math.sin(s * Math.PI * 3.5) * 0.85 + uniforms.uMouse.value.x * 0.25;
      const targetY = Math.cos(s * Math.PI * 2.0) * 0.22 + uniforms.uMouse.value.y * 0.18;
      group.position.x += (targetX - group.position.x) * 0.05;
      group.position.y += (targetY - group.position.y) * 0.05;

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      knotGeo.dispose();
      icoGeo.dispose();
      particleGeo.dispose();
      shaderMat.dispose();
      wireMat.dispose();
      particleMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    />
  );
}
