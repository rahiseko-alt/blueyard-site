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

/**
 * Exact background 3-color simplex palettes extracted from blueyard.com
 * (/webgl/theatre/blueyard/state.json & /_nuxt/DMtH1R3f.js)
 */
const BG_PALETTES: Record<WebGLThemeKey, [string, string, string]> = {
  landing: ["#FF5050", "#D2AE41", "#FAF4C9"],
  computing: ["#6936D7", "#53ADEF", "#FFFFFF"],
  engineering: ["#F2FFFF", "#0075FF", "#2741F2"],
  biology: ["#139F9F", "#BC40FF", "#E0FFFA"],
  crypto: ["#780999", "#EC8E70", "#BEF7FF"],
  team: ["#E6D8FA", "#FFF6F4", "#C489FA"],
};

// Shared 3D Simplex noise GLSL (Ashima Arts)
const SIMPLEX_NOISE_GLSL = `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amp * snoise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return value;
}
`;

// 1. Background Sphere Shader (Yle: BackSide SphereGeometry(1,12,12) scaled 15x, 3-octave snoise)
const BG_VERTEX = `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BG_FRAGMENT = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 dir = normalize(vWorldPos);
    vec3 p = dir * 1.45 + vec3(uMouse.x * 0.25, uMouse.y * 0.25, uTime * 0.06);
    float n1 = snoise(p) * 0.5 + 0.5;
    float n2 = snoise(p * 1.9 + vec3(3.1, -1.7, uTime * 0.09)) * 0.5 + 0.5;
    float n3 = snoise(p * 3.1 - vec3(1.2, 2.4, uTime * 0.05)) * 0.5 + 0.5;

    vec3 col = mix(uColor3, uColor2, smoothstep(0.2, 0.85, n1 * 0.7 + n2 * 0.3));
    col = mix(col, uColor1, smoothstep(0.45, 0.95, n2 * 0.6 + n3 * 0.4) * 0.55);
    // Keep BlueYard warm alabaster luminosity so typography stays razor sharp
    col = mix(vec3(1.0, 0.965, 0.957), col, 0.34);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 2. Landing Core Sphere Shader (Ace/gce: 5-octave fBm clouds + 2-light Phong + Fresnel rim)
const CORE_VERTEX = `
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

const CORE_FRAGMENT = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uAmbientColor;
  uniform vec3 uCloudsColor;
  uniform vec3 uFresnelColor;
  uniform vec3 uLightColor1;
  uniform vec3 uLightColor2;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);

    // 5-octave 3D fBm noise cloud field (uCloudNoiseScale 2.5, uCloudNoiseSpeed 0.42)
    vec3 np = vLocalPos * 2.5 + vec3(uTime * 0.24, -uTime * 0.16, uTime * 0.19) + vec3(uMouse * 0.35, 0.0);
    float cloud = fbm(np) * 0.5 + 0.5;
    float cloudMask = smoothstep(0.28, 0.78, cloud);

    // Dual-light Phong (uShininess: 74)
    vec3 L1 = normalize(vec3(0.65, 0.85, 0.6));
    vec3 L2 = normalize(vec3(-0.75, -0.45, 0.5));
    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 74.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 42.0);

    vec3 base = mix(uAmbientColor, uCloudsColor, cloudMask);
    vec3 lit = base * (0.48 + diff1 * 0.72 * uLightColor1 + diff2 * 0.55 * uLightColor2);
    lit += spec1 * uLightColor1 * 0.95 + spec2 * uLightColor2 * 0.45;

    // Fresnel atmospheric rim (#F5E5E2)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
    lit = mix(lit, uFresnelColor, fresnel * 0.78);

    gl_FragColor = vec4(lit, 0.97);
  }
`;

// 3. Surface Particle Shell Shader (pce: curl-flow particles wrapping radius 2.95)
const SHELL_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPointScale;
  attribute float aSeed;
  attribute float aSize;
  varying float vSeed;
  varying float vRim;
  varying float vCloud;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vSeed = aSeed;
    vec3 dir = normalize(position);

    // Curl-like tangential surface drift + breathing
    float n1 = snoise(dir * 2.2 + vec3(uTime * 0.32, -uTime * 0.21, aSeed * 3.1));
    float n2 = snoise(dir * 2.2 + vec3(-uTime * 0.25, uTime * 0.28, aSeed * 5.7));
    vec3 tangent = normalize(cross(dir, vec3(0.0, 1.0, 0.001)));
    vec3 bitangent = normalize(cross(dir, tangent));

    vec3 displaced = position + (tangent * n1 + bitangent * n2) * 0.28;
    displaced = normalize(displaced) * (2.96 + n1 * 0.14 + sin(uTime * 1.4 + aSeed * 12.0) * 0.04);
    displaced.x += uMouse.x * 0.18 * (0.4 + abs(n1));
    displaced.y += uMouse.y * 0.18 * (0.4 + abs(n2));

    vCloud = n1 * 0.5 + 0.5;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 viewNormal = normalize(normalMatrix * normalize(displaced));
    vRim = pow(1.0 - max(dot(viewNormal, viewDir), 0.0), 1.8);

    gl_PointSize = aSize * uPointScale * (18.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHELL_FRAGMENT = `
  varying float vSeed;
  varying float vRim;
  varying float vCloud;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Exact LandingOrbParticles palette (#DD4C4C -> #FF9552, edge #FC9B7E -> #FFBE87, shadow #2D0527)
    vec3 base1 = vec3(0.867, 0.298, 0.298);
    vec3 base2 = vec3(1.0, 0.584, 0.322);
    vec3 edge1 = vec3(0.988, 0.608, 0.494);
    vec3 edge2 = vec3(1.0, 0.745, 0.529);
    vec3 shadowCol = vec3(0.176, 0.020, 0.153);

    vec3 col = mix(base1, base2, vCloud);
    col = mix(col, mix(edge1, edge2, vSeed), vRim * 0.75);
    col = mix(shadowCol, col, 0.45 + 0.55 * (1.0 - d * 1.2));

    // Top 2% glowing HDR random highlights (uRandomHighlightSelect: 0.98)
    if (vSeed > 0.98) {
      col = vec3(1.0, 0.88, 0.76) * 1.6;
    }

    float alpha = smoothstep(0.5, 0.12, d) * (0.52 + vRim * 0.42);
    gl_FragColor = vec4(col, alpha);
  }
`;

// 4. Corona Flare Ring Shader (wce: additive particles expanding radially 2.9 -> 3.45)
const FLARE_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPointScale;
  attribute float aAngle;
  attribute float aPhase;
  attribute float aSize;
  varying float vLife;
  varying float vPhase;

  void main() {
    vPhase = aPhase;
    float life = fract(aPhase + uTime * 0.16);
    vLife = life;

    float radius = 2.9 + life * 0.68;
    float swirl = aAngle + life * 0.35 + sin(uTime * 0.5 + aAngle * 3.0) * 0.08;
    vec3 pos = vec3(
      cos(swirl) * radius,
      sin(swirl) * radius,
      sin(aAngle * 5.0 + uTime * 0.9) * 0.26 * life
    );
    pos.x += uMouse.x * 0.24 * life;
    pos.y += uMouse.y * 0.24 * life;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPointScale * (1.0 - life * 0.55) * (19.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLARE_FRAGMENT = `
  varying float vLife;
  varying float vPhase;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    // Red-coral (#FF0000) + Cyan HDR bloom (#8AEDF0)
    vec3 red = vec3(1.0, 0.22, 0.18);
    vec3 cyan = vec3(0.54, 0.93, 0.94);
    vec3 col = mix(red, cyan, smoothstep(0.35, 0.95, vPhase));

    float fade = sin(vLife * 3.14159265);
    float alpha = smoothstep(0.5, 0.05, d) * fade * 0.58;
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
        alpha: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0xfff6f4, 1);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Camera matching blueyard.com: PerspectiveCamera(45, w/h, 0.1, 500) + focalLength 50mm (~39.6deg)
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    camera.setFocalLength(50);
    camera.position.set(0, 3.1, 16.6);

    // Scene lighting for physical/metallic section orbs
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(0xe7b56b, 2.2);
    sunLight.position.set(6, 8, 7);
    scene.add(sunLight);
    const fillLight = new THREE.DirectionalLight(0x7ba5e6, 1.4);
    fillLight.position.set(-7, -4, 6);
    scene.add(fillLight);

    // ------------------------------------------------------------------
    // A. Full-Viewport Simplex Noise Background Sphere (Yle, BackSide 15x)
    // ------------------------------------------------------------------
    const bgUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColor1: { value: new THREE.Color(BG_PALETTES.landing[0]) },
      uColor2: { value: new THREE.Color(BG_PALETTES.landing[1]) },
      uColor3: { value: new THREE.Color(BG_PALETTES.landing[2]) },
    };
    const bgGeo = new THREE.SphereGeometry(1, 20, 20);
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERTEX,
      fragmentShader: BG_FRAGMENT,
      uniforms: bgUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.scale.setScalar(42);
    bgMesh.renderOrder = -1;
    scene.add(bgMesh);

    // ------------------------------------------------------------------
    // B. HERO ORB (landing-orb: Core Sphere + Surface Shell + Corona Flare)
    // ------------------------------------------------------------------
    const landingGroup = new THREE.Group();
    // 4s power2.out intro starts from {y: -4, z: 8, rotX: 2} -> {0, 0, 0}
    landingGroup.position.set(0, -4, 8);
    landingGroup.rotation.x = 2;
    scene.add(landingGroup);

    // Layer 1: Core Sphere (SphereGeometry(1, 32, 32) scaled 3x)
    const coreUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uAmbientColor: { value: new THREE.Color("#FFA077") },
      uCloudsColor: { value: new THREE.Color("#DB1010") },
      uFresnelColor: { value: new THREE.Color("#F5E5E2") },
      uLightColor1: { value: new THREE.Color("#E7B56B") },
      uLightColor2: { value: new THREE.Color("#B82E51") },
    };
    const coreGeo = new THREE.SphereGeometry(1, 48, 48);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX,
      fragmentShader: CORE_FRAGMENT,
      uniforms: coreUniforms,
      transparent: true,
    });
    const coreSphere = new THREE.Mesh(coreGeo, coreMat);
    coreSphere.scale.setScalar(3);
    landingGroup.add(coreSphere);

    // Layer 2: Surface Particle Shell (8,000 Fibonacci-distributed curl-noise particles, r=2.96)
    const shellCount = 8000;
    const shellPos = new Float32Array(shellCount * 3);
    const shellSeed = new Float32Array(shellCount);
    const shellSize = new Float32Array(shellCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < shellCount; i++) {
      const y = 1 - (i / (shellCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const rad = 2.96;
      shellPos[i * 3] = Math.cos(theta) * rAtY * rad;
      shellPos[i * 3 + 1] = y * rad;
      shellPos[i * 3 + 2] = Math.sin(theta) * rAtY * rad;
      shellSeed[i] = Math.random();
      shellSize[i] = 2.0 + Math.random() * 2.8;
    }
    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute("position", new THREE.BufferAttribute(shellPos, 3));
    shellGeo.setAttribute("aSeed", new THREE.BufferAttribute(shellSeed, 1));
    shellGeo.setAttribute("aSize", new THREE.BufferAttribute(shellSize, 1));
    const shellUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    const shellMat = new THREE.ShaderMaterial({
      vertexShader: SHELL_VERTEX,
      fragmentShader: SHELL_FRAGMENT,
      uniforms: shellUniforms,
      transparent: true,
      depthWrite: false,
    });
    const shellPoints = new THREE.Points(shellGeo, shellMat);
    landingGroup.add(shellPoints);

    // Layer 3: Corona Flare Ring (2,400 additive-blended radial flare particles, r=2.9 -> 3.58)
    const flareCount = 2400;
    const flarePos = new Float32Array(flareCount * 3);
    const flareAngle = new Float32Array(flareCount);
    const flarePhase = new Float32Array(flareCount);
    const flareSize = new Float32Array(flareCount);
    for (let i = 0; i < flareCount; i++) {
      const a = (i / flareCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      flarePos[i * 3] = Math.cos(a) * 2.9;
      flarePos[i * 3 + 1] = Math.sin(a) * 2.9;
      flarePos[i * 3 + 2] = 0;
      flareAngle[i] = a;
      flarePhase[i] = Math.random();
      flareSize[i] = 2.4 + Math.random() * 3.8;
    }
    const flareGeo = new THREE.BufferGeometry();
    flareGeo.setAttribute("position", new THREE.BufferAttribute(flarePos, 3));
    flareGeo.setAttribute("aAngle", new THREE.BufferAttribute(flareAngle, 1));
    flareGeo.setAttribute("aPhase", new THREE.BufferAttribute(flarePhase, 1));
    flareGeo.setAttribute("aSize", new THREE.BufferAttribute(flareSize, 1));
    const flareUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    const flareMat = new THREE.ShaderMaterial({
      vertexShader: FLARE_VERTEX,
      fragmentShader: FLARE_FRAGMENT,
      uniforms: flareUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flarePoints = new THREE.Points(flareGeo, flareMat);
    landingGroup.add(flarePoints);

    // ------------------------------------------------------------------
    // C. SECTION 01–05 PROCEDURAL ORBS (matching each section's aesthetic)
    // ------------------------------------------------------------------
    // 01 Computing Orb: Woven lavender/cyan bands + magenta thread highlights
    const computingGroup = new THREE.Group();
    const compCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 36, 36),
      new THREE.MeshStandardMaterial({
        color: "#F0E3FA",
        roughness: 0.22,
        metalness: 0.55,
        emissive: "#6936D7",
        emissiveIntensity: 0.15,
      })
    );
    computingGroup.add(compCore);
    for (let i = 0; i < 6; i++) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(2.45 + (i % 2) * 0.22, 0.055, 16, 84),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? "#B9EBF6" : "#E962FF",
          emissive: i % 2 === 0 ? "#53ADEF" : "#F527E0",
          emissiveIntensity: 0.42,
          roughness: 0.18,
          metalness: 0.65,
        })
      );
      band.rotation.set(i * 0.52, i * 0.78, i * 0.35);
      computingGroup.add(band);
    }
    scene.add(computingGroup);

    // 02 Engineering Orb: Precision chrome-blue geodesic armor + glowing gaps
    const engineeringGroup = new THREE.Group();
    const engInner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.25, 2),
      new THREE.MeshStandardMaterial({
        color: "#0075FF",
        emissive: "#2741F2",
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.8,
      })
    );
    const engArmor = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.55, 1),
      new THREE.MeshStandardMaterial({
        color: "#E8F4FF",
        roughness: 0.16,
        metalness: 0.72,
        wireframe: true,
      })
    );
    const engRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.0, 0.04, 16, 96),
      new THREE.MeshStandardMaterial({
        color: "#F2FFFF",
        emissive: "#0075FF",
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.12,
      })
    );
    engRing.rotation.x = Math.PI * 0.38;
    engineeringGroup.add(engInner, engArmor, engRing);
    scene.add(engineeringGroup);

    // 03 Biology Orb: Translucent iridescent glass cell + glowing cyan/violet iris rings
    const biologyGroup = new THREE.Group();
    const bioGlass = new THREE.Mesh(
      new THREE.SphereGeometry(2.35, 48, 48),
      new THREE.MeshPhysicalMaterial({
        color: "#E0FFFA",
        roughness: 0.08,
        metalness: 0.05,
        transmission: 0.75,
        ior: 1.18,
        iridescence: 1.0,
        iridescenceIOR: 1.28,
        sheen: 1.0,
        sheenColor: new THREE.Color("#42FFCD"),
        transparent: true,
        opacity: 0.86,
      })
    );
    biologyGroup.add(bioGlass);
    const irisColors = ["#60E2FF", "#8068FA", "#49FFFA"];
    for (let i = 0; i < 9; i++) {
      const iris = new THREE.Mesh(
        new THREE.TorusGeometry(1.1 + i * 0.19, 0.018, 12, 72),
        new THREE.MeshBasicMaterial({
          color: irisColors[i % irisColors.length],
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
        })
      );
      iris.rotation.set(0.2 * i, 0.15 * i, 0);
      biologyGroup.add(iris);
    }
    scene.add(biologyGroup);

    // 04 Crypto Orb: Dispersive glass sphere + inner/outer orbital point clouds + rings
    const cryptoGroup = new THREE.Group();
    const cryptoGlass = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 40, 40),
      new THREE.MeshPhysicalMaterial({
        color: "#F6E4FF",
        roughness: 0.06,
        metalness: 0.1,
        iridescence: 0.65,
        transparent: true,
        opacity: 0.62,
      })
    );
    cryptoGroup.add(cryptoGlass);
    const cPtsCount = 1200;
    const cPts = new Float32Array(cPtsCount * 3);
    for (let i = 0; i < cPtsCount; i++) {
      const rad = i % 2 === 0 ? 2.45 : 3.05;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      cPts[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      cPts[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
      cPts[i * 3 + 2] = rad * Math.cos(ph);
    }
    const cPtsGeo = new THREE.BufferGeometry();
    cPtsGeo.setAttribute("position", new THREE.BufferAttribute(cPts, 3));
    const cryptoPts = new THREE.Points(
      cPtsGeo,
      new THREE.PointsMaterial({
        color: "#EC8E70",
        size: 0.065,
        transparent: true,
        opacity: 0.85,
      })
    );
    cryptoGroup.add(cryptoPts);
    for (let i = 0; i < 4; i++) {
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(2.65 + i * 0.18, 0.015, 8, 96),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? "#BEF7FF" : "#AF7FD2",
          transparent: true,
          opacity: 0.7,
        })
      );
      orbit.rotation.set(i * 0.7, i * 0.5, i * 0.4);
      cryptoGroup.add(orbit);
    }
    scene.add(cryptoGroup);

    // 05 Team Orb: InstancedMesh of pulsing cubes arranged in latitude rings over a sphere
    const teamGroup = new THREE.Group();
    const cubeCount = 320;
    const cubeGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: "#090B11",
      roughness: 0.25,
      metalness: 0.75,
      emissive: "#C489FA",
      emissiveIntensity: 0.22,
    });
    const teamInstanced = new THREE.InstancedMesh(cubeGeo, cubeMat, cubeCount);
    const dummy = new THREE.Object3D();
    const baseCubeDirs: THREE.Vector3[] = [];
    for (let i = 0; i < cubeCount; i++) {
      const y = 1 - (i / (cubeCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      baseCubeDirs.push(new THREE.Vector3(Math.cos(theta) * rAtY, y, Math.sin(theta) * rAtY));
    }
    teamGroup.add(teamInstanced);
    scene.add(teamGroup);

    const orbMap: Record<WebGLThemeKey, THREE.Group> = {
      landing: landingGroup,
      computing: computingGroup,
      engineering: engineeringGroup,
      biology: biologyGroup,
      crypto: cryptoGroup,
      team: teamGroup,
    };

    const orbScales: Record<WebGLThemeKey, number> = {
      landing: 1,
      computing: 0,
      engineering: 0,
      biology: 0,
      crypto: 0,
      team: 0,
    };

    // Hide non-landing orbs initially
    (Object.keys(orbMap) as WebGLThemeKey[]).forEach((k) => {
      if (k !== "landing") orbMap[k].scale.setScalar(0.0001);
    });

    const targetMouse = new THREE.Vector2(0, 0);
    const curMouse = new THREE.Vector2(0, 0);
    const targetBg1 = new THREE.Color(BG_PALETTES.landing[0]);
    const targetBg2 = new THREE.Color(BG_PALETTES.landing[1]);
    const targetBg3 = new THREE.Color(BG_PALETTES.landing[2]);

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
    const startTs = performance.now();
    let lastTs = startTs;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = (now - startTs) / 1000;

      curMouse.lerp(targetMouse, 0.06);
      const theme = themeRef.current;
      const s = scrollRef.current;

      // Update uniforms
      bgUniforms.uTime.value = elapsed;
      bgUniforms.uMouse.value.copy(curMouse);
      coreUniforms.uTime.value = elapsed;
      coreUniforms.uMouse.value.copy(curMouse);
      shellUniforms.uTime.value = elapsed;
      shellUniforms.uMouse.value.copy(curMouse);
      flareUniforms.uTime.value = elapsed;
      flareUniforms.uMouse.value.copy(curMouse);

      // Smoothly interpolate 3-color background palette per active section
      const pal = BG_PALETTES[theme];
      targetBg1.set(pal[0]);
      targetBg2.set(pal[1]);
      targetBg3.set(pal[2]);
      bgUniforms.uColor1.value.lerp(targetBg1, 0.045);
      bgUniforms.uColor2.value.lerp(targetBg2, 0.045);
      bgUniforms.uColor3.value.lerp(targetBg3, 0.045);

      // 4s power2.out intro animation for landing orb ({y:-4, z:8, rotX:2} -> {0,0,0})
      const introT = Math.min(1, elapsed / 3.6);
      const introEase = 1 - Math.pow(1 - introT, 2);
      landingGroup.position.y = -4 * (1 - introEase);
      landingGroup.position.z = 8 * (1 - introEase);
      landingGroup.rotation.x = 2 * (1 - introEase);
      landingGroup.rotation.y += 0.002 + dt * 0.14;

      // Scroll-reactive camera scrub matching blueyard.com (0, 3.1, 16.6) -> (3, -2, 12) + mouse pivot
      const heroScroll = Math.min(1, s * 5.0);
      let camX = THREE.MathUtils.lerp(0, 2.2, heroScroll);
      let camY = THREE.MathUtils.lerp(1.4, -0.6, heroScroll);
      let camZ = THREE.MathUtils.lerp(14.8, 12.2, heroScroll);

      // Section-specific framing offsets (left/right alternating with thesis copy)
      if (theme === "computing" || theme === "biology") {
        camX = -1.6;
        camY = 0;
        camZ = 11.5;
      } else if (theme === "engineering" || theme === "crypto") {
        camX = 1.6;
        camY = 0;
        camZ = 11.8;
      } else if (theme === "team") {
        camX = -1.2;
        camY = 0.2;
        camZ = 10.6;
      }

      camera.position.x += (camX + curMouse.x * 0.65 - camera.position.x) * 0.05;
      camera.position.y += (camY + curMouse.y * 0.45 - camera.position.y) * 0.05;
      camera.position.z += (camZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0, 0);

      // Smooth scale crossfade between the 6 orbs
      (Object.keys(orbMap) as WebGLThemeKey[]).forEach((k) => {
        const targetS = k === theme ? 1 : 0;
        orbScales[k] += (targetS - orbScales[k]) * 0.07;
        const grp = orbMap[k];
        if (orbScales[k] < 0.005) {
          grp.visible = false;
        } else {
          grp.visible = true;
          grp.scale.setScalar(orbScales[k]);
        }
      });

      // Animate section orbs
      computingGroup.rotation.y = elapsed * 0.25;
      computingGroup.rotation.x = 0.2 + Math.sin(elapsed * 0.4) * 0.15;

      engineeringGroup.rotation.y = -elapsed * 0.22;
      engineeringGroup.rotation.z = 0.26 + Math.cos(elapsed * 0.35) * 0.12;

      biologyGroup.rotation.y = elapsed * 0.18;
      biologyGroup.rotation.x = Math.sin(elapsed * 0.5) * 0.22;

      cryptoGroup.rotation.y = elapsed * 0.2;
      cryptoGroup.rotation.z = elapsed * 0.08;

      // Animate Team InstancedMesh cube-sphere beat oscillation (uBeatSpeed: 0.9)
      if (teamGroup.visible) {
        for (let i = 0; i < cubeCount; i++) {
          const dir = baseCubeDirs[i];
          const beat = 1.0 + 0.11 * Math.sin(elapsed * 3.2 + dir.y * 5.0 + dir.x * 3.0);
          dummy.position.copy(dir).multiplyScalar(2.35 * beat);
          dummy.lookAt(0, 0, 0);
          dummy.updateMatrix();
          teamInstanced.setMatrixAt(i, dummy.matrix);
        }
        teamInstanced.instanceMatrix.needsUpdate = true;
        teamGroup.rotation.y = elapsed * 0.16;
      }

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      bgGeo.dispose();
      bgMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      flareGeo.dispose();
      flareMat.dispose();
      cPtsGeo.dispose();
      cubeGeo.dispose();
      cubeMat.dispose();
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
