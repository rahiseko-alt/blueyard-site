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
 * Exact 3-color simplex background palettes extracted from blueyard.com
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

// 1. Background Simplex Noise Sphere (Yle)
const BG_VERTEX = `
  varying vec3 vWorldPos;
  void main() {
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
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 dir = normalize(vWorldPos);
    vec3 p = dir * 1.45 + vec3(uMouse.x * 0.25, uMouse.y * 0.25, uTime * 0.06);
    float n1 = snoise(p) * 0.5 + 0.5;
    float n2 = snoise(p * 1.9 + vec3(3.1, -1.7, uTime * 0.09)) * 0.5 + 0.5;
    float n3 = snoise(p * 3.1 - vec3(1.2, 2.4, uTime * 0.05)) * 0.5 + 0.5;

    vec3 col = mix(uColor3, uColor2, smoothstep(0.2, 0.85, n1 * 0.7 + n2 * 0.3));
    col = mix(col, uColor1, smoothstep(0.42, 0.94, n2 * 0.6 + n3 * 0.4) * 0.56);
    col = mix(vec3(1.0, 0.965, 0.957), col, 0.36);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 2. Hero Core Sphere Shader (Ace/gce: 5-octave fBm + subsurface depth + 2-light Phong + Fresnel)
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

    // 5-octave 3D fBm clouds with internal domain warp for fluid plasma motion
    vec3 baseP = vLocalPos * 2.5 + vec3(uTime * 0.18, -uTime * 0.13, uTime * 0.15) + vec3(uMouse * 0.3, 0.0);
    float warp = snoise(baseP * 0.85 + vec3(0.0, uTime * 0.12, 0.0));
    float cloud = fbm(baseP + vec3(warp * 0.42)) * 0.5 + 0.5;
    float cloudMask = smoothstep(0.24, 0.78, cloud);

    // Dual-light Phong (uShininess: 74)
    vec3 L1 = normalize(vec3(0.62, 0.82, 0.65));
    vec3 L2 = normalize(vec3(-0.78, -0.45, 0.48));
    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 74.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 36.0);

    vec3 deepShadow = vec3(0.28, 0.04, 0.12);
    vec3 base = mix(uAmbientColor, uCloudsColor, cloudMask);
    base = mix(deepShadow, base, 0.32 + 0.68 * (diff1 * 0.85 + 0.25));

    vec3 lit = base * (0.58 + diff1 * 0.68 * uLightColor1 + diff2 * 0.48 * uLightColor2);
    lit += spec1 * uLightColor1 * 0.9 + spec2 * uLightColor2 * 0.4;

    // Pearlescent Fresnel atmospheric rim (#F5E5E2)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    lit = mix(lit, uFresnelColor, fresnel * 0.84);

    gl_FragColor = vec4(lit, 0.98);
  }
`;

// Soft additive optical bloom atmosphere halo around the hero sphere
const HALO_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAGMENT = `
  uniform vec3 uGlowColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float rim = pow(clamp(0.68 - dot(N, V), 0.0, 1.0), 2.8);
    gl_FragColor = vec4(uGlowColor, rim * uIntensity);
  }
`;

// 3. Ultra-fine 24,000 Surface Particle Shell (pce)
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

    float n1 = snoise(dir * 2.4 + vec3(uTime * 0.28, -uTime * 0.19, aSeed * 3.7));
    float n2 = snoise(dir * 2.4 + vec3(-uTime * 0.22, uTime * 0.25, aSeed * 6.1));
    vec3 tangent = normalize(cross(dir, vec3(0.0, 1.0, 0.001)));
    vec3 bitangent = normalize(cross(dir, tangent));

    vec3 displaced = position + (tangent * n1 + bitangent * n2) * 0.26;
    displaced = normalize(displaced) * (2.97 + n1 * 0.13 + sin(uTime * 1.3 + aSeed * 14.0) * 0.035);
    displaced.x += uMouse.x * 0.16 * (0.4 + abs(n1));
    displaced.y += uMouse.y * 0.16 * (0.4 + abs(n2));

    vCloud = n1 * 0.5 + 0.5;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 viewNormal = normalize(normalMatrix * normalize(displaced));
    vRim = pow(1.0 - max(dot(viewNormal, viewDir), 0.0), 1.9);

    gl_PointSize = aSize * uPointScale * (11.5 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHELL_FRAGMENT = `
  varying float vSeed;
  varying float vRim;
  varying float vCloud;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    vec3 base1 = vec3(0.867, 0.298, 0.298);
    vec3 base2 = vec3(1.0, 0.584, 0.322);
    vec3 edge1 = vec3(0.988, 0.608, 0.494);
    vec3 edge2 = vec3(1.0, 0.745, 0.529);
    vec3 shadowCol = vec3(0.176, 0.020, 0.153);

    vec3 col = mix(base1, base2, vCloud);
    col = mix(col, mix(edge1, edge2, vSeed), vRim * 0.8);
    col = mix(shadowCol, col, 0.5 + 0.5 * (1.0 - d * 1.1));

    if (vSeed > 0.98) {
      col = vec3(1.0, 0.92, 0.82) * 1.8;
    }

    float alpha = smoothstep(0.5, 0.08, d) * (0.38 + vRim * 0.52);
    gl_FragColor = vec4(col, alpha);
  }
`;

// 4. Ultra-fine 6,000 Additive Corona Flare Filaments (wce)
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
    float life = fract(aPhase + uTime * 0.15);
    vLife = life;

    float radius = 2.92 + life * 0.78;
    float swirl = aAngle + life * 0.32 + sin(uTime * 0.55 + aAngle * 4.0) * 0.09;
    vec3 pos = vec3(
      cos(swirl) * radius,
      sin(swirl) * radius,
      sin(aAngle * 6.0 + uTime * 0.8) * 0.28 * life
    );
    pos.x += uMouse.x * 0.24 * life;
    pos.y += uMouse.y * 0.24 * life;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPointScale * (1.0 - life * 0.6) * (13.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLARE_FRAGMENT = `
  varying float vLife;
  varying float vPhase;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    vec3 coral = vec3(1.0, 0.24, 0.18);
    vec3 cyan = vec3(0.54, 0.93, 0.94);
    vec3 col = mix(coral, cyan, smoothstep(0.3, 0.95, vPhase));

    float fade = sin(vLife * 3.14159265);
    float alpha = smoothstep(0.5, 0.02, d) * fade * 0.45;
    gl_FragColor = vec4(col, alpha);
  }
`;

// 5. Computing Orb Traveling Data-Pulse Ribbon Shader (f6 / Xce+Yce)
const RIBBON_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const RIBBON_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uPulseColor;
  uniform float uSpeed;
  uniform float uOffset;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(N, V)), 2.2);

    // Traveling sharp HDR highlight pulse along the braided optical thread
    float wave = sin(vUv.x * 18.8495 - uTime * uSpeed + uOffset) * 0.5 + 0.5;
    float pulse = pow(wave, 14.0);

    vec3 col = mix(uBaseColor, vec3(1.0), fresnel * 0.55);
    col += uPulseColor * pulse * 1.65;
    gl_FragColor = vec4(col, 0.92);
  }
`;

// 6. Biology Cellular Iridescent Glass Shader (Oue: hex micro-structure + mint sheen + lavender attenuation)
const BIO_VERTEX = `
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

const BIO_FRAGMENT = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

    float cell = snoise(vLocalPos * 5.2 + vec3(0.0, uTime * 0.25, uTime * 0.18));
    float ridge = smoothstep(0.15, 0.85, abs(cell));

    vec3 mint = vec3(0.259, 1.0, 0.804);       // #42FFCD
    vec3 lavender = vec3(0.835, 0.541, 0.973); // #D58AF8
    vec3 teal = vec3(0.075, 0.624, 0.624);     // #139F9F

    vec3 col = mix(teal, lavender, ridge * 0.65);
    col = mix(col, mint, fresnel * 0.85);
    col += vec3(0.85, 1.0, 0.98) * pow(fresnel, 4.0) * 0.7;

    float alpha = 0.38 + fresnel * 0.56;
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

    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    camera.setFocalLength(50);
    camera.position.set(0, 3.1, 16.6);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(0xe7b56b, 2.4);
    sunLight.position.set(6, 8, 7);
    scene.add(sunLight);
    const fillLight = new THREE.DirectionalLight(0x7ba5e6, 1.5);
    fillLight.position.set(-7, -4, 6);
    scene.add(fillLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // ------------------------------------------------------------------
    // A. Background Sphere (Yle)
    // ------------------------------------------------------------------
    const bgUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColor1: { value: new THREE.Color(BG_PALETTES.landing[0]) },
      uColor2: { value: new THREE.Color(BG_PALETTES.landing[1]) },
      uColor3: { value: new THREE.Color(BG_PALETTES.landing[2]) },
    };
    const bgMesh = new THREE.Mesh(
      track(new THREE.SphereGeometry(1, 20, 20)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: BG_VERTEX,
          fragmentShader: BG_FRAGMENT,
          uniforms: bgUniforms,
          side: THREE.BackSide,
          depthWrite: false,
        })
      )
    );
    bgMesh.scale.setScalar(42);
    bgMesh.renderOrder = -1;
    scene.add(bgMesh);

    // ------------------------------------------------------------------
    // B. HERO 3-LAYER LANDING SPHERE + VOLUMETRIC HALO
    // ------------------------------------------------------------------
    const landingGroup = new THREE.Group();
    landingGroup.position.set(0, -4, 8);
    landingGroup.rotation.x = 2;
    scene.add(landingGroup);

    const coreUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uAmbientColor: { value: new THREE.Color("#FFA077") },
      uCloudsColor: { value: new THREE.Color("#DB1010") },
      uFresnelColor: { value: new THREE.Color("#F5E5E2") },
      uLightColor1: { value: new THREE.Color("#E7B56B") },
      uLightColor2: { value: new THREE.Color("#B82E51") },
    };
    const coreSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(1, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: CORE_VERTEX,
          fragmentShader: CORE_FRAGMENT,
          uniforms: coreUniforms,
          transparent: true,
        })
      )
    );
    coreSphere.scale.setScalar(3);
    landingGroup.add(coreSphere);

    // Optical Bloom Atmospheric Halo
    const haloMesh = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.48, 48, 48)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: HALO_VERTEX,
          fragmentShader: HALO_FRAGMENT,
          uniforms: {
            uGlowColor: { value: new THREE.Color("#FF8E64") },
            uIntensity: { value: 0.72 },
          },
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    landingGroup.add(haloMesh);

    // Layer 2: 24,000 Ultra-Fine Surface Curl-Noise Particles
    const shellCount = 24000;
    const shellPos = new Float32Array(shellCount * 3);
    const shellSeed = new Float32Array(shellCount);
    const shellSize = new Float32Array(shellCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < shellCount; i++) {
      const y = 1 - (i / (shellCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const rad = 2.97;
      shellPos[i * 3] = Math.cos(theta) * rAtY * rad;
      shellPos[i * 3 + 1] = y * rad;
      shellPos[i * 3 + 2] = Math.sin(theta) * rAtY * rad;
      shellSeed[i] = Math.random();
      shellSize[i] = 1.2 + Math.random() * 2.1;
    }
    const shellGeo = track(new THREE.BufferGeometry());
    shellGeo.setAttribute("position", new THREE.BufferAttribute(shellPos, 3));
    shellGeo.setAttribute("aSeed", new THREE.BufferAttribute(shellSeed, 1));
    shellGeo.setAttribute("aSize", new THREE.BufferAttribute(shellSize, 1));
    const shellUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    const shellPoints = new THREE.Points(
      shellGeo,
      track(
        new THREE.ShaderMaterial({
          vertexShader: SHELL_VERTEX,
          fragmentShader: SHELL_FRAGMENT,
          uniforms: shellUniforms,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    landingGroup.add(shellPoints);

    // Layer 3: 6,000 Fine Additive Corona Flare Filaments
    const flareCount = 6000;
    const flarePos = new Float32Array(flareCount * 3);
    const flareAngle = new Float32Array(flareCount);
    const flarePhase = new Float32Array(flareCount);
    const flareSize = new Float32Array(flareCount);
    for (let i = 0; i < flareCount; i++) {
      const a = (i / flareCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      flarePos[i * 3] = Math.cos(a) * 2.92;
      flarePos[i * 3 + 1] = Math.sin(a) * 2.92;
      flarePos[i * 3 + 2] = 0;
      flareAngle[i] = a;
      flarePhase[i] = Math.random();
      flareSize[i] = 1.4 + Math.random() * 2.6;
    }
    const flareGeo = track(new THREE.BufferGeometry());
    flareGeo.setAttribute("position", new THREE.BufferAttribute(flarePos, 3));
    flareGeo.setAttribute("aAngle", new THREE.BufferAttribute(flareAngle, 1));
    flareGeo.setAttribute("aPhase", new THREE.BufferAttribute(flarePhase, 1));
    flareGeo.setAttribute("aSize", new THREE.BufferAttribute(flareSize, 1));
    const flareUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    const flarePoints = new THREE.Points(
      flareGeo,
      track(
        new THREE.ShaderMaterial({
          vertexShader: FLARE_VERTEX,
          fragmentShader: FLARE_FRAGMENT,
          uniforms: flareUniforms,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    landingGroup.add(flarePoints);

    // ------------------------------------------------------------------
    // C. 01 COMPUTING ORB: 24 Braided Optical-Fiber Ribbons w/ Traveling Pulses
    // ------------------------------------------------------------------
    const computingGroup = new THREE.Group();
    const compCore = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.05, 48, 48)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: "#F0E3FA",
          roughness: 0.14,
          metalness: 0.65,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          iridescence: 0.85,
          emissive: "#6936D7",
          emissiveIntensity: 0.14,
        })
      )
    );
    computingGroup.add(compCore);

    const ribbonMats: THREE.ShaderMaterial[] = [];
    for (let i = 0; i < 20; i++) {
      const pts: THREE.Vector3[] = [];
      const tilt = (i / 20) * Math.PI;
      const freq = 2 + (i % 3);
      const rad = 2.24 + (i % 4) * 0.11;
      for (let s = 0; s <= 72; s++) {
        const t = (s / 72) * Math.PI * 2;
        const x = Math.cos(t) * rad;
        const y = Math.sin(t) * Math.cos(tilt) * rad + Math.sin(t * freq) * 0.16;
        const z = Math.sin(t) * Math.sin(tilt) * rad;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const tubeGeo = track(new THREE.TubeGeometry(curve, 96, i % 3 === 0 ? 0.032 : 0.018, 8, true));
      const rMat = track(
        new THREE.ShaderMaterial({
          vertexShader: RIBBON_VERTEX,
          fragmentShader: RIBBON_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uBaseColor: { value: new THREE.Color(i % 2 === 0 ? "#B9EBF6" : "#ACABF7") },
            uPulseColor: { value: new THREE.Color(i % 2 === 0 ? "#E962FF" : "#F527E0") },
            uSpeed: { value: 2.2 + (i % 5) * 0.45 },
            uOffset: { value: i * 1.1 },
          },
          transparent: true,
        })
      );
      ribbonMats.push(rMat);
      computingGroup.add(new THREE.Mesh(tubeGeo, rMat));
    }
    scene.add(computingGroup);

    // ------------------------------------------------------------------
    // D. 02 ENGINEERING ORB: Multi-Shell Segmented Chrome Geodesic Armor + Plasma Gaps
    // ------------------------------------------------------------------
    const engineeringGroup = new THREE.Group();
    const engPlasma = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.18, 3)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#0075FF",
          emissive: "#2741F2",
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.4,
        })
      )
    );
    const engShellA = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.42, 2)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: "#E8F4FF",
          roughness: 0.14,
          metalness: 0.88,
          clearcoat: 0.9,
          flatShading: true,
        })
      )
    );
    const engShellB = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.58, 1)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#F2FFFF",
          emissive: "#0075FF",
          emissiveIntensity: 0.35,
          roughness: 0.16,
          metalness: 0.82,
          wireframe: true,
        })
      )
    );
    const engRing1 = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.05, 0.025, 16, 128)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#F2FFFF",
          emissive: "#0075FF",
          emissiveIntensity: 0.7,
          metalness: 0.9,
          roughness: 0.1,
        })
      )
    );
    engRing1.rotation.set(Math.PI * 0.38, 0.25, 0);
    const engRing2 = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.22, 0.014, 12, 128)),
      track(
        new THREE.MeshBasicMaterial({
          color: "#94C6EA",
          transparent: true,
          opacity: 0.6,
        })
      )
    );
    engRing2.rotation.set(-Math.PI * 0.28, -0.4, 0.2);
    engineeringGroup.add(engPlasma, engShellA, engShellB, engRing1, engRing2);
    scene.add(engineeringGroup);

    // ------------------------------------------------------------------
    // E. 03 BIOLOGY ORB: Cellular Iridescent Glass + 36 Bioluminescent Iris Filaments
    // ------------------------------------------------------------------
    const biologyGroup = new THREE.Group();
    const bioUniforms = { uTime: { value: 0 } };
    const bioCore = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.38, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: BIO_VERTEX,
          fragmentShader: BIO_FRAGMENT,
          uniforms: bioUniforms,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    biologyGroup.add(bioCore);

    const irisPalette = ["#60E2FF", "#8068FA", "#49FFFA"];
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 18; s++) {
        const u = s / 18;
        const r = 0.55 + u * 1.75;
        const swirl = angle + Math.sin(u * Math.PI) * 0.42;
        const z = Math.cos(u * Math.PI) * 0.95;
        pts.push(new THREE.Vector3(Math.cos(swirl) * r, Math.sin(swirl) * r, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const strandGeo = track(new THREE.TubeGeometry(curve, 24, 0.012, 6, false));
      const strandMat = track(
        new THREE.MeshBasicMaterial({
          color: irisPalette[i % irisPalette.length],
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
        })
      );
      biologyGroup.add(new THREE.Mesh(strandGeo, strandMat));
    }
    scene.add(biologyGroup);

    // ------------------------------------------------------------------
    // F. 04 CRYPTO ORB: Dispersive Glass Core + Dual 3,000-Node Constellations + 18 Arcs
    // ------------------------------------------------------------------
    const cryptoGroup = new THREE.Group();
    const cryptoCore = new THREE.Mesh(
      track(new THREE.SphereGeometry(1.85, 48, 48)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: "#F8E8FF",
          roughness: 0.06,
          metalness: 0.12,
          iridescence: 0.95,
          iridescenceIOR: 1.35,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.68,
        })
      )
    );
    cryptoGroup.add(cryptoCore);

    const cCount = 3000;
    const cPos = new Float32Array(cCount * 3);
    for (let i = 0; i < cCount; i++) {
      const rad = i % 2 === 0 ? 2.38 : 2.98;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      cPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      cPos[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
      cPos[i * 3 + 2] = rad * Math.cos(ph);
    }
    const cGeo = track(new THREE.BufferGeometry());
    cGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3));
    const cryptoPts = new THREE.Points(
      cGeo,
      track(
        new THREE.PointsMaterial({
          color: "#EC8E70",
          size: 0.045,
          transparent: true,
          opacity: 0.85,
        })
      )
    );
    cryptoGroup.add(cryptoPts);

    for (let i = 0; i < 14; i++) {
      const arc = new THREE.Mesh(
        track(new THREE.TorusGeometry(2.55 + (i % 4) * 0.15, 0.009, 6, 96)),
        track(
          new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? "#BEF7FF" : i % 3 === 1 ? "#EC8E70" : "#AF7FD2",
            transparent: true,
            opacity: 0.58,
          })
        )
      );
      arc.rotation.set(i * 0.45, i * 0.68, i * 0.31);
      cryptoGroup.add(arc);
    }
    scene.add(cryptoGroup);

    // ------------------------------------------------------------------
    // G. 05 TEAM ORB: 640 Instanced Micro-Cubes in Latitude Rings + Godrays Halo
    // ------------------------------------------------------------------
    const teamGroup = new THREE.Group();
    const cubeCount = 640;
    const teamInstanced = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.145, 0.145, 0.145)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: "#090B11",
          roughness: 0.18,
          metalness: 0.85,
          clearcoat: 0.8,
          emissive: "#C489FA",
          emissiveIntensity: 0.25,
        })
      ),
      cubeCount
    );
    const dummy = new THREE.Object3D();
    const baseCubeDirs: THREE.Vector3[] = [];
    for (let i = 0; i < cubeCount; i++) {
      const y = 1 - (i / (cubeCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      baseCubeDirs.push(new THREE.Vector3(Math.cos(theta) * rAtY, y, Math.sin(theta) * rAtY));
    }
    teamGroup.add(teamInstanced);

    const teamHalo = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.1, 32, 32)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: HALO_VERTEX,
          fragmentShader: HALO_FRAGMENT,
          uniforms: {
            uGlowColor: { value: new THREE.Color("#C489FA") },
            uIntensity: { value: 0.6 },
          },
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    teamGroup.add(teamHalo);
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

      bgUniforms.uTime.value = elapsed;
      bgUniforms.uMouse.value.copy(curMouse);
      coreUniforms.uTime.value = elapsed;
      coreUniforms.uMouse.value.copy(curMouse);
      shellUniforms.uTime.value = elapsed;
      shellUniforms.uMouse.value.copy(curMouse);
      flareUniforms.uTime.value = elapsed;
      flareUniforms.uMouse.value.copy(curMouse);
      bioUniforms.uTime.value = elapsed;
      ribbonMats.forEach((m) => {
        m.uniforms.uTime.value = elapsed;
      });

      const pal = BG_PALETTES[theme];
      targetBg1.set(pal[0]);
      targetBg2.set(pal[1]);
      targetBg3.set(pal[2]);
      bgUniforms.uColor1.value.lerp(targetBg1, 0.045);
      bgUniforms.uColor2.value.lerp(targetBg2, 0.045);
      bgUniforms.uColor3.value.lerp(targetBg3, 0.045);

      // 4s power2.out intro animation for landing orb
      const introT = Math.min(1, elapsed / 3.4);
      const introEase = 1 - Math.pow(1 - introT, 2);
      landingGroup.position.y = -4 * (1 - introEase);
      landingGroup.position.z = 8 * (1 - introEase);
      landingGroup.rotation.x = 2 * (1 - introEase);
      landingGroup.rotation.y += 0.002 + dt * 0.14;

      const heroScroll = Math.min(1, s * 5.0);
      let camX = THREE.MathUtils.lerp(0, 2.2, heroScroll);
      let camY = THREE.MathUtils.lerp(1.4, -0.6, heroScroll);
      let camZ = THREE.MathUtils.lerp(14.6, 12.0, heroScroll);

      if (theme === "computing" || theme === "biology") {
        camX = -1.65;
        camY = 0;
        camZ = 11.4;
      } else if (theme === "engineering" || theme === "crypto") {
        camX = 1.65;
        camY = 0;
        camZ = 11.6;
      } else if (theme === "team") {
        camX = -1.25;
        camY = 0.2;
        camZ = 10.6;
      }

      camera.position.x += (camX + curMouse.x * 0.65 - camera.position.x) * 0.05;
      camera.position.y += (camY + curMouse.y * 0.45 - camera.position.y) * 0.05;
      camera.position.z += (camZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0, 0);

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

      computingGroup.rotation.y = elapsed * 0.22;
      computingGroup.rotation.x = 0.18 + Math.sin(elapsed * 0.35) * 0.12;

      engineeringGroup.rotation.y = -elapsed * 0.2;
      engShellA.rotation.x = elapsed * 0.14;
      engShellB.rotation.z = -elapsed * 0.18;

      biologyGroup.rotation.y = elapsed * 0.18;
      biologyGroup.rotation.x = Math.sin(elapsed * 0.45) * 0.2;

      cryptoGroup.rotation.y = elapsed * 0.18;
      cryptoPts.rotation.x = -elapsed * 0.12;

      if (teamGroup.visible) {
        for (let i = 0; i < cubeCount; i++) {
          const dir = baseCubeDirs[i];
          const beat =
            1.0 +
            0.12 * Math.sin(elapsed * 3.4 + dir.y * 6.0 + dir.x * 3.2) +
            0.05 * Math.cos(elapsed * 2.1 - dir.z * 4.0);
          dummy.position.copy(dir).multiplyScalar(2.38 * beat);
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
      disposables.forEach((d) => d.dispose());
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
