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
 * Exact 3-color background palettes calibrated against both blueyard.com state.json
 * and the real screen recording frames across all 6 sections.
 */
const BG_PALETTES: Record<
  WebGLThemeKey,
  { c1: string; c2: string; c3: string; satMix: number }
> = {
  landing: { c1: "#FFD9C4", c2: "#FFF0D8", c3: "#FFF6F0", satMix: 0.92 },
  computing: { c1: "#7B4CE2", c2: "#A5A8F6", c3: "#ECE8FF", satMix: 0.88 },
  engineering: { c1: "#4C8DF6", c2: "#B8D6FF", c3: "#F2F8FF", satMix: 0.85 },
  biology: { c1: "#1EC9C6", c2: "#7CEAE4", c3: "#E3FFFD", satMix: 0.88 },
  crypto: { c1: "#B7A0E8", c2: "#EA9EA6", c3: "#F3EBF7", satMix: 0.88 },
  team: { c1: "#F4C2FF", c2: "#FFE3F6", c3: "#F9F0FF", satMix: 0.9 },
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

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
`;

// 1. Vivid Luminous Background Sphere Shader (Yle)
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
  uniform float uSatMix;
  varying vec3 vWorldPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 dir = normalize(vWorldPos);
    vec3 p = dir * 1.3 + vec3(uMouse.x * 0.22, uMouse.y * 0.22, uTime * 0.05);
    float n1 = snoise(p) * 0.5 + 0.5;
    float n2 = snoise(p * 1.7 + vec3(2.4, -1.5, uTime * 0.07)) * 0.5 + 0.5;

    // Smooth diagonal atmospheric gradient matching recording
    float grad = clamp((dir.x * -0.45 + dir.y * 0.35) * 0.8 + 0.5 + (n1 - 0.5) * 0.35, 0.0, 1.0);
    vec3 col = mix(uColor3, uColor2, smoothstep(0.08, 0.72, grad));
    col = mix(col, uColor1, smoothstep(0.35, 0.98, grad * 0.7 + n2 * 0.38));
    col = mix(vec3(1.0, 0.965, 0.957), col, uSatMix);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 2. HERO ORB — Luminous Pastel Peach-Coral-Cream Opalescent Sphere (matching step_6_shot_1)
const HERO_CORE_VERTEX = `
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

const HERO_CORE_FRAGMENT = `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 2.2);

    vec3 p = vLocalPos * 1.8 + vec3(uTime * 0.12, -uTime * 0.09, uTime * 0.1) + vec3(uMouse * 0.2, 0.0);
    float n1 = snoise(p) * 0.5 + 0.5;
    float n2 = snoise(p * 2.3 + vec3(1.7, 3.2, -uTime * 0.14)) * 0.5 + 0.5;

    // Bright translucent pastel peach, warm cream-gold & coral-pink
    vec3 creamGold = vec3(1.0, 0.92, 0.80);
    vec3 peach = vec3(1.0, 0.71, 0.62);
    vec3 coralPink = vec3(0.97, 0.49, 0.48);
    vec3 pearlescentRim = vec3(1.0, 0.95, 0.92);

    vec3 col = mix(creamGold, peach, smoothstep(0.18, 0.85, n1 * 0.65 + (1.0 - ndv) * 0.45));
    col = mix(col, coralPink, smoothstep(0.35, 0.92, n2 * 0.7 + fresnel * 0.55) * 0.72);
    // Warm top-left illumination
    float key = max(dot(N, normalize(vec3(-0.35, 0.75, 0.65))), 0.0);
    col = mix(col, creamGold, key * 0.38);
    // Soft opalescent rim melting smoothly into the background
    col = mix(col, pearlescentRim, pow(fresnel, 1.7) * 0.72);

    float edgeAlpha = smoothstep(0.0, 0.22, ndv) * 0.92;
    gl_FragColor = vec4(col, edgeAlpha);
  }
`;

// Hero Stippled Crimson-Coral & White Glitter Particle Cloud (28,000 fine specks)
const HERO_SHELL_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPointScale;
  attribute float aSeed;
  attribute float aSize;
  varying float vSeed;
  varying float vRim;
  varying float vCluster;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vSeed = aSeed;
    vec3 dir = normalize(position);

    float n1 = snoise(dir * 2.6 + vec3(uTime * 0.18, -uTime * 0.14, aSeed * 2.5));
    float n2 = snoise(dir * 4.2 + vec3(-uTime * 0.15, uTime * 0.2, aSeed * 5.1));
    vec3 tangent = normalize(cross(dir, vec3(0.0, 1.0, 0.001)));
    vec3 bitangent = normalize(cross(dir, tangent));

    vec3 displaced = position + (tangent * n1 + bitangent * n2) * 0.22;
    displaced = normalize(displaced) * (3.01 + n1 * 0.07);
    displaced.x += uMouse.x * 0.12;
    displaced.y += uMouse.y * 0.12;

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 viewNormal = normalize(normalMatrix * normalize(displaced));
    float ndv = max(dot(viewNormal, viewDir), 0.0);
    vRim = 1.0 - ndv;

    // Concentrate dense stippled coral-red & white glitter in organic front-center swirls
    vCluster = smoothstep(-0.15, 0.68, n1 * 0.6 + n2 * 0.4 + ndv * 0.55);

    gl_PointSize = aSize * uPointScale * (9.5 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HERO_SHELL_FRAGMENT = `
  varying float vSeed;
  varying float vRim;
  varying float vCluster;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    // Crimson-coral stipples + sparkling warm white/gold glitter specks
    vec3 crimson = vec3(0.86, 0.19, 0.16);
    vec3 coral = vec3(0.97, 0.45, 0.33);
    vec3 whiteSpark = vec3(1.0, 0.97, 0.92);

    vec3 col = mix(crimson, coral, fract(vSeed * 7.13));
    if (vSeed > 0.72) {
      col = whiteSpark;
    }

    float alpha = smoothstep(0.5, 0.08, d) * vCluster * (0.45 + (vSeed > 0.72 ? 0.45 : 0.28));
    gl_FragColor = vec4(col, alpha);
  }
`;

// Hero Rim Stardust Dispersion (5,000 delicate white/cream sparks drifting off upper rim)
const HERO_FLARE_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPointScale;
  attribute float aAngle;
  attribute float aPhase;
  attribute float aSize;
  varying float vLife;

  void main() {
    float life = fract(aPhase + uTime * 0.14);
    vLife = life;

    float radius = 2.98 + life * 0.52;
    float swirl = aAngle + sin(uTime * 0.4 + aAngle * 6.0) * 0.06;
    vec3 pos = vec3(
      cos(swirl) * radius,
      sin(swirl) * radius,
      sin(aAngle * 7.0 + uTime * 0.6) * 0.25 * life
    );
    pos.x += uMouse.x * 0.18 * life;
    pos.y += uMouse.y * 0.18 * life;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPointScale * (1.0 - life * 0.55) * (9.5 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HERO_FLARE_FRAGMENT = `
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float fade = sin(vLife * 3.14159265);
    vec3 col = vec3(1.0, 0.97, 0.93);
    gl_FragColor = vec4(col, smoothstep(0.5, 0.05, d) * fade * 0.72);
  }
`;

// 2b. HERO LIGHT RIBBONS — 100-Color Continuously Orbiting Luminous Light Bands
const HERO_RIBBON_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  attribute vec4 aOrbit;   // x: radius, y: inclination, z: ascendingNode, w: phase
  attribute vec4 aMotion;  // x: speed, y: arcLen, z: halfWidth, w: waveAmp
  attribute vec3 aColor;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vFront;

  vec3 orbitPoint(float theta, vec3 e1, vec3 e2, vec3 e3, float radius, float waveAmp, float phase) {
    vec3 p = cos(theta) * e1 + sin(theta) * e2 + sin(theta * 2.0 + phase * 3.0) * waveAmp * e3;
    return normalize(p) * radius;
  }

  void main() {
    float u = position.x; // 0..1 along ribbon length (tail -> head)
    float v = position.y; // -1..1 across ribbon width

    float radius = aOrbit.x;
    float incl = aOrbit.y + uMouse.y * 0.08;
    float node = aOrbit.z + uTime * (0.045 + aMotion.x * 0.03) + uMouse.x * 0.12;
    float phase = aOrbit.w;

    float speed = aMotion.x;
    float arcLen = aMotion.y;
    float halfWidth = aMotion.z;
    float waveAmp = aMotion.w;

    // Build orthonormal orbital plane basis (e1, e2) + normal e3
    float cn = cos(node);
    float sn = sin(node);
    float ci = cos(incl);
    float si = sin(incl);
    vec3 e1 = vec3(cn, 0.0, sn);
    vec3 e2 = vec3(-sn * ci, si, cn * ci);
    vec3 e3 = vec3(sn * si, ci, -cn * si);

    float theta = phase + uTime * speed + u * arcLen;
    vec3 center = orbitPoint(theta, e1, e2, e3, radius, waveAmp, phase);
    vec3 nextPt = orbitPoint(theta + 0.025, e1, e2, e3, radius, waveAmp, phase);
    vec3 prevPt = orbitPoint(theta - 0.025, e1, e2, e3, radius, waveAmp, phase);

    vec3 tangent = normalize(nextPt - prevPt);
    vec3 radial = normalize(center);
    vec3 side = normalize(cross(tangent, radial));

    float taper = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.88, u);
    vec3 pos = center + side * (v * halfWidth * taper);

    vec3 viewRadial = normalize((modelViewMatrix * vec4(radial, 0.0)).xyz);
    vFront = viewRadial.z;
    vUv = vec2(u, v);
    vColor = aColor;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const HERO_RIBBON_FRAGMENT = `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vFront;

  void main() {
    float dist = abs(vUv.y);
    float core = exp(-dist * dist * 9.5);
    float halo = exp(-dist * dist * 2.2);

    float tailFade = smoothstep(0.0, 0.28, vUv.x);
    float headFade = smoothstep(1.0, 0.92, vUv.x);
    float headBoost = 0.52 + 0.48 * pow(vUv.x, 1.35);

    // Stronger brightness on the front hemisphere, softer glow wrapping behind the sphere
    float depthCue = smoothstep(-0.85, 0.35, vFront) * 0.78 + 0.22;

    vec3 col = mix(vColor * 1.18, vec3(1.0), core * 0.45);
    float alpha = (halo * 0.34 + core * 0.46) * tailFade * headFade * headBoost * depthCue * 0.56;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// 3. SECTION 01 COMPUTING ORB — Translucent Glass Sphere w/ Undulating Silver-Rainbow Ribbed Wave Bands (step_26)
const COMP_VERTEX = `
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

const COMP_FRAGMENT = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 2.2);

    // Organic flowing liquid-chrome ribbed contour bands wrapping the translucent glass orb
    vec3 p = normalize(vLocalPos);
    float warp = snoise(p * 2.1 + vec3(uTime * 0.18, -uTime * 0.12, uTime * 0.1));
    float bandMask = smoothstep(0.05, 0.35, sin((p.y * 5.0 + warp * 2.6) * 3.14159));
    float fineRibs = sin((p.y * 38.0 + warp * 18.0) - uTime * 2.0) * 0.5 + 0.5;
    float ribLine = smoothstep(0.42, 0.88, fineRibs) * bandMask;

    // Iridescent rainbow rim shimmer (#89D8FF, #F497FF, #FFF3B0)
    vec3 rainbow = 0.65 + 0.35 * cos(6.28318 * (fresnel * 1.4 + warp * 0.5 + vec3(0.0, 0.33, 0.67)));
    vec3 glassTint = vec3(0.84, 0.90, 0.99);
    vec3 chromeSilver = vec3(0.44, 0.55, 0.66);

    vec3 col = mix(glassTint, chromeSilver, ribLine * 0.72);
    // Specular rainbow highlights along curved ribs & rim
    float spec = pow(max(dot(reflect(-V, N), normalize(vec3(0.5, 0.8, 0.6))), 0.0), 18.0);
    col = mix(col, rainbow, fresnel * 0.75 + ribLine * spec * 0.6);
    col += vec3(1.0) * spec * 0.55;

    float alpha = 0.28 + ribLine * 0.52 + fresnel * 0.62;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

// 4. SECTION 02 ENGINEERING ORB — Massive Brushed-Silver Metallic Sphere w/ Beveled Circuit Panels (step_36)
const ENG_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ENG_FRAGMENT = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

    // Spherical tech-panel circuit seam grid (multi-scale rectilinear plates)
    vec2 gridUv = vec2(vUv.x * 26.0, vUv.y * 14.0);
    vec2 id = floor(gridUv);
    vec2 f = fract(gridUv);
    float rnd = hash21(id);

    // Sub-divide select tiles for authentic interlocking mechanical panels
    vec2 subUv = gridUv * 2.0;
    vec2 subF = fract(subUv);
    float lineW = 0.055;
    float seamX = step(f.x, lineW) + step(1.0 - lineW, f.x);
    float seamY = step(f.y, lineW) + step(1.0 - lineW, f.y);
    float subSeam = (rnd > 0.45) ? (step(subF.x, 0.06) * step(0.3, f.y) + step(subF.y, 0.06) * step(0.3, f.x)) : 0.0;
    float seam = clamp(seamX + seamY + subSeam * 0.7, 0.0, 1.0);

    // Subtle brushed-steel metallic shading + cool sky/cobalt environment reflection
    vec3 L1 = normalize(vec3(0.45, 0.85, 0.6));
    vec3 L2 = normalize(vec3(-0.7, -0.3, 0.5));
    float diff = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 42.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 16.0);

    vec3 steelDark = vec3(0.36, 0.48, 0.74);
    vec3 steelLight = vec3(0.84, 0.91, 0.98);
    vec3 chromeWhite = vec3(0.98, 0.99, 1.0);

    float tileTone = 0.88 + rnd * 0.18;
    vec3 col = mix(steelDark, steelLight, diff * 0.75 + 0.25) * tileTone;
    col += chromeWhite * spec1 * 0.75 + vec3(0.55, 0.75, 1.0) * spec2 * 0.35;
    col = mix(col, chromeWhite, fresnel * 0.65);

    // Etched beveled dark-cobalt panel seams with subtle bright edge highlight
    vec3 seamCol = vec3(0.18, 0.28, 0.56);
    col = mix(col, seamCol, seam * 0.62);

    gl_FragColor = vec4(col, 0.98);
  }
`;

// 5. SECTION 03 BIOLOGY ORB — Translucent Cyan Glass Sphere w/ Crisp Glowing Hexagonal Mesh (step_30)
const BIO_HEX_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BIO_HEX_FRAGMENT = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  // Exact 2D hexagonal distance field for crisp geodesic honeycomb mesh
  float hexDist(vec2 p) {
    p = abs(p);
    float c = dot(p, normalize(vec2(1.0, 1.7320508)));
    return max(c, p.x);
  }

  float hexEdge(vec2 uv) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(uv, r) - h;
    vec2 b = mod(uv - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float d = 0.5 - hexDist(gv);
    return smoothstep(0.065, 0.015, d);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 2.3);

    vec2 hUv = vec2(vUv.x * 38.0, vUv.y * 19.0);
    float mesh = hexEdge(hUv);

    vec3 cyanGlass = vec3(0.28, 0.85, 0.86);
    vec3 lavenderTint = vec3(0.75, 0.72, 0.96);
    vec3 meshGlow = vec3(0.92, 1.0, 1.0);

    vec3 col = mix(cyanGlass, lavenderTint, smoothstep(0.2, 0.9, vUv.y) * 0.45);
    col = mix(col, meshGlow, mesh * 0.85);
    col = mix(col, vec3(0.88, 1.0, 0.98), fresnel * 0.75);

    float alpha = 0.24 + mesh * 0.56 + fresnel * 0.52;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
  }
`;

// 6. SECTION 04 CRYPTO ORB — Soft Translucent Lavender-Pink Glass Bubble (step_34)
const CRYPTO_GLASS_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 2.1);

    vec3 lavender = vec3(0.85, 0.73, 0.93);
    vec3 pinkGlow = vec3(0.96, 0.65, 0.84);
    vec3 col = mix(lavender, pinkGlow, fresnel * 0.75);
    col += vec3(1.0, 0.92, 0.98) * pow(fresnel, 3.0) * 0.55;

    float alpha = 0.18 + fresnel * 0.54;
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
    renderer.setClearColor(0x000000, 1);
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
    camera.position.set(0, 1.2, 13.5);

    // Multi-color studio lights so the Team disco ball reflects pink, gold, blue & teal
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const pinkLight = new THREE.DirectionalLight(0xff77c8, 2.6);
    pinkLight.position.set(6, 5, 6);
    scene.add(pinkLight);
    const goldLight = new THREE.DirectionalLight(0xffd97d, 2.4);
    goldLight.position.set(4, -2, 8);
    scene.add(goldLight);
    const blueLight = new THREE.DirectionalLight(0x4f7cff, 2.2);
    blueLight.position.set(-7, 5, 5);
    scene.add(blueLight);
    const tealLight = new THREE.DirectionalLight(0x3ad6c8, 1.8);
    tealLight.position.set(-5, -6, 6);
    scene.add(tealLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // ------------------------------------------------------------------
    // A. Background Sphere (hidden for pure black background)
    // ------------------------------------------------------------------
    const bgUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColor1: { value: new THREE.Color(BG_PALETTES.landing.c1) },
      uColor2: { value: new THREE.Color(BG_PALETTES.landing.c2) },
      uColor3: { value: new THREE.Color(BG_PALETTES.landing.c3) },
      uSatMix: { value: BG_PALETTES.landing.satMix },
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
    bgMesh.scale.setScalar(48);
    bgMesh.renderOrder = -1;
    bgMesh.visible = false;
    scene.add(bgMesh);

    // ------------------------------------------------------------------
    // B. HERO ORB (step_6_shot_1): Pastel Peach-Coral Dome rising from bottom
    // ------------------------------------------------------------------
    const landingGroup = new THREE.Group();
    scene.add(landingGroup);

    const heroCoreUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };
    const heroCore = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.0, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: HERO_CORE_VERTEX,
          fragmentShader: HERO_CORE_FRAGMENT,
          uniforms: heroCoreUniforms,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    landingGroup.add(heroCore);

    // 28,000 fine stippled crimson-coral & white glitter specks
    const shellCount = 28000;
    const shellPos = new Float32Array(shellCount * 3);
    const shellSeed = new Float32Array(shellCount);
    const shellSize = new Float32Array(shellCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < shellCount; i++) {
      const y = 1 - (i / (shellCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      shellPos[i * 3] = Math.cos(theta) * rAtY * 3.01;
      shellPos[i * 3 + 1] = y * 3.01;
      shellPos[i * 3 + 2] = Math.sin(theta) * rAtY * 3.01;
      shellSeed[i] = Math.random();
      shellSize[i] = 1.0 + Math.random() * 1.9;
    }
    const shellGeo = track(new THREE.BufferGeometry());
    shellGeo.setAttribute("position", new THREE.BufferAttribute(shellPos, 3));
    shellGeo.setAttribute("aSeed", new THREE.BufferAttribute(shellSeed, 1));
    shellGeo.setAttribute("aSize", new THREE.BufferAttribute(shellSize, 1));
    const heroShellUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    landingGroup.add(
      new THREE.Points(
        shellGeo,
        track(
          new THREE.ShaderMaterial({
            vertexShader: HERO_SHELL_VERTEX,
            fragmentShader: HERO_SHELL_FRAGMENT,
            uniforms: heroShellUniforms,
            transparent: true,
            depthWrite: false,
          })
        )
      )
    );

    // 5,000 delicate white stardust rim sparks
    const flareCount = 5000;
    const flarePos = new Float32Array(flareCount * 3);
    const flareAngle = new Float32Array(flareCount);
    const flarePhase = new Float32Array(flareCount);
    const flareSize = new Float32Array(flareCount);
    for (let i = 0; i < flareCount; i++) {
      const a = (i / flareCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      flarePos[i * 3] = Math.cos(a) * 2.98;
      flarePos[i * 3 + 1] = Math.sin(a) * 2.98;
      flarePos[i * 3 + 2] = 0;
      flareAngle[i] = a;
      flarePhase[i] = Math.random();
      flareSize[i] = 1.1 + Math.random() * 2.0;
    }
    const flareGeo = track(new THREE.BufferGeometry());
    flareGeo.setAttribute("position", new THREE.BufferAttribute(flarePos, 3));
    flareGeo.setAttribute("aAngle", new THREE.BufferAttribute(flareAngle, 1));
    flareGeo.setAttribute("aPhase", new THREE.BufferAttribute(flarePhase, 1));
    flareGeo.setAttribute("aSize", new THREE.BufferAttribute(flareSize, 1));
    const heroFlareUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPointScale: { value: dpr },
    };
    landingGroup.add(
      new THREE.Points(
        flareGeo,
        track(
          new THREE.ShaderMaterial({
            vertexShader: HERO_FLARE_VERTEX,
            fragmentShader: HERO_FLARE_FRAGMENT,
            uniforms: heroFlareUniforms,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        )
      )
    );

    // 100-color continuously orbiting luminous light ribbons wrapping around the hero sphere
    const RIBBON_COUNT = 100;
    const RIBBON_SEGS = 96;
    const vertsPerRibbon = (RIBBON_SEGS + 1) * 2;
    const totalRibbonVerts = RIBBON_COUNT * vertsPerRibbon;
    const indicesPerRibbon = RIBBON_SEGS * 6;

    const rPos = new Float32Array(totalRibbonVerts * 3);
    const rOrbit = new Float32Array(totalRibbonVerts * 4);
    const rMotion = new Float32Array(totalRibbonVerts * 4);
    const rColor = new Float32Array(totalRibbonVerts * 3);
    const rIndices = new Uint32Array(RIBBON_COUNT * indicesPerRibbon);

    // 4 luminous saturation/lightness tiers × 100 evenly-distributed spectral hues = 100 distinct colors
    const colorTiers: Array<[number, number]> = [
      [0.98, 0.58], // vivid neon
      [0.94, 0.50], // rich jewel
      [0.96, 0.68], // bright luminous pastel
      [0.95, 0.54], // electric spectral
    ];
    const tmpColor = new THREE.Color();

    let vCursor = 0;
    let iCursor = 0;

    for (let i = 0; i < RIBBON_COUNT; i++) {
      // Unique color #0..#99 across the full 360-degree spectrum
      const hue = (i / RIBBON_COUNT + ((i % 4) * 0.003)) % 1.0;
      const [sat, light] = colorTiers[i % colorTiers.length];
      tmpColor.setHSL(hue, sat, light);

      // Deterministic well-distributed 3D spherical orbits wrapping from all angles
      const tNorm = (i + 0.5) / RIBBON_COUNT;
      const radius = 3.06 + ((i * 37) % RIBBON_COUNT) / RIBBON_COUNT * 0.54;
      const incl = Math.asin(1 - 2 * tNorm) * 0.92; // -83deg..+83deg full 3D wrap
      const node = i * goldenAngle;
      const phase = ((i * 73) % RIBBON_COUNT) / RIBBON_COUNT * Math.PI * 2;

      const dirSign = i % 5 === 0 ? -1 : 1; // mostly swirling together with counter-streams
      const speed = dirSign * (0.42 + ((i * 29) % RIBBON_COUNT) / RIBBON_COUNT * 0.62);
      const arcLen = 3.4 + ((i * 43) % RIBBON_COUNT) / RIBBON_COUNT * 2.2; // 195deg..320deg
      const halfWidth = 0.026 + ((i * 19) % RIBBON_COUNT) / RIBBON_COUNT * 0.036;
      const waveAmp = 0.06 + ((i * 53) % RIBBON_COUNT) / RIBBON_COUNT * 0.14;

      const baseVertex = vCursor;

      for (let sIdx = 0; sIdx <= RIBBON_SEGS; sIdx++) {
        const u = sIdx / RIBBON_SEGS;
        for (let side = 0; side < 2; side++) {
          const vVal = side === 0 ? -1 : 1;
          const p3 = vCursor * 3;
          const p4 = vCursor * 4;

          rPos[p3] = u;
          rPos[p3 + 1] = vVal;
          rPos[p3 + 2] = 0;

          rOrbit[p4] = radius;
          rOrbit[p4 + 1] = incl;
          rOrbit[p4 + 2] = node;
          rOrbit[p4 + 3] = phase;

          rMotion[p4] = speed;
          rMotion[p4 + 1] = arcLen;
          rMotion[p4 + 2] = halfWidth;
          rMotion[p4 + 3] = waveAmp;

          rColor[p3] = tmpColor.r;
          rColor[p3 + 1] = tmpColor.g;
          rColor[p3 + 2] = tmpColor.b;

          vCursor++;
        }

        if (sIdx < RIBBON_SEGS) {
          const a = baseVertex + sIdx * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          rIndices[iCursor++] = a;
          rIndices[iCursor++] = b;
          rIndices[iCursor++] = c;
          rIndices[iCursor++] = b;
          rIndices[iCursor++] = d;
          rIndices[iCursor++] = c;
        }
      }
    }

    const ribbonGeo = track(new THREE.BufferGeometry());
    ribbonGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
    ribbonGeo.setAttribute("aOrbit", new THREE.BufferAttribute(rOrbit, 4));
    ribbonGeo.setAttribute("aMotion", new THREE.BufferAttribute(rMotion, 4));
    ribbonGeo.setAttribute("aColor", new THREE.BufferAttribute(rColor, 3));
    ribbonGeo.setIndex(new THREE.BufferAttribute(rIndices, 1));

    const heroRibbonUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };
    const heroRibbons = new THREE.Mesh(
      ribbonGeo,
      track(
        new THREE.ShaderMaterial({
          vertexShader: HERO_RIBBON_VERTEX,
          fragmentShader: HERO_RIBBON_FRAGMENT,
          uniforms: heroRibbonUniforms,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    heroRibbons.frustumCulled = false;
    landingGroup.add(heroRibbons);

    // ------------------------------------------------------------------
    // C. 01 COMPUTING ORB (step_26): Translucent Glass w/ Silver-Rainbow Ribbed Waves
    // ------------------------------------------------------------------
    const computingGroup = new THREE.Group();
    const compUniforms = { uTime: { value: 0 } };
    const compSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.65, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: COMP_VERTEX,
          fragmentShader: COMP_FRAGMENT,
          uniforms: compUniforms,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    computingGroup.add(compSphere);
    scene.add(computingGroup);

    // ------------------------------------------------------------------
    // D. 02 ENGINEERING ORB (step_36): Massive Brushed-Silver Circuit-Panel Sphere
    // ------------------------------------------------------------------
    const engineeringGroup = new THREE.Group();
    const engUniforms = { uTime: { value: 0 } };
    const engSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.25, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: ENG_VERTEX,
          fragmentShader: ENG_FRAGMENT,
          uniforms: engUniforms,
        })
      )
    );
    engineeringGroup.add(engSphere);
    scene.add(engineeringGroup);

    // ------------------------------------------------------------------
    // E. 03 BIOLOGY ORB (step_30): Translucent Cyan Hex-Mesh Sphere + Glowing Eye Iris
    // ------------------------------------------------------------------
    const biologyGroup = new THREE.Group();
    const bioUniforms = { uTime: { value: 0 } };
    const bioHexSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.85, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: BIO_HEX_VERTEX,
          fragmentShader: BIO_HEX_FRAGMENT,
          uniforms: bioUniforms,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    biologyGroup.add(bioHexSphere);

    // Bright glowing cyan-white radial eye-iris filament ring on upper-left face
    const irisGroup = new THREE.Group();
    irisGroup.position.set(-1.15, 0.85, 1.95);
    irisGroup.lookAt(-2.6, 1.8, 5.0);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const r = 0.36 + u * 0.62;
        const ang = a + Math.sin(u * Math.PI) * 0.18;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, -u * 0.14));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const strand = new THREE.Mesh(
        track(new THREE.TubeGeometry(curve, 14, 0.015, 5, false)),
        track(
          new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#78F7FF" : "#A2B5FF",
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      irisGroup.add(strand);
    }
    biologyGroup.add(irisGroup);
    scene.add(biologyGroup);

    // ------------------------------------------------------------------
    // F. 04 CRYPTO ORB (step_34): Translucent Lavender Bubble + Starry White Core + Pink Arcs
    // ------------------------------------------------------------------
    const cryptoGroup = new THREE.Group();
    const cryptoBubble = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.95, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          vertexShader: HERO_CORE_VERTEX,
          fragmentShader: CRYPTO_GLASS_FRAGMENT,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    cryptoGroup.add(cryptoBubble);

    // Dense glowing white starry inner core (2,400 stars, r=1.45)
    const innerCount = 2400;
    const innerPos = new Float32Array(innerCount * 3);
    for (let i = 0; i < innerCount; i++) {
      const r = 0.85 + Math.random() * 0.72;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      innerPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      innerPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      innerPos[i * 3 + 2] = r * Math.cos(ph);
    }
    const innerGeo = track(new THREE.BufferGeometry());
    innerGeo.setAttribute("position", new THREE.BufferAttribute(innerPos, 3));
    const cryptoInner = new THREE.Points(
      innerGeo,
      track(
        new THREE.PointsMaterial({
          color: "#FFFFFF",
          size: 0.048,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    cryptoGroup.add(cryptoInner);

    // Outer pink/magenta starry shell (2,600 stars, r=2.65)
    const outerCount = 2600;
    const outerPos = new Float32Array(outerCount * 3);
    for (let i = 0; i < outerCount; i++) {
      const r = 2.0 + Math.random() * 0.92;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      outerPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      outerPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      outerPos[i * 3 + 2] = r * Math.cos(ph);
    }
    const outerGeo = track(new THREE.BufferGeometry());
    outerGeo.setAttribute("position", new THREE.BufferAttribute(outerPos, 3));
    const cryptoOuter = new THREE.Points(
      outerGeo,
      track(
        new THREE.PointsMaterial({
          color: "#FF8AE2",
          size: 0.042,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    cryptoGroup.add(cryptoOuter);

    // 2 soft glowing pink orbital light arcs
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(
        track(new THREE.TorusGeometry(2.15 + i * 0.28, 0.045, 12, 80, Math.PI * 0.65)),
        track(
          new THREE.MeshBasicMaterial({
            color: "#FF9EE8",
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      arc.rotation.set(i === 0 ? 0.5 : -0.6, i === 0 ? 0.3 : -0.4, i === 0 ? 0.2 : 3.2);
      cryptoGroup.add(arc);
    }
    scene.add(cryptoGroup);

    // ------------------------------------------------------------------
    // G. 05 TEAM ORB (step_18): Giant Iridescent Mirrored Disco Ball (Latitude/Longitude Tiles)
    // ------------------------------------------------------------------
    const teamGroup = new THREE.Group();
    const discoRadius = 3.6;
    const rings = 22;
    const tileTransforms: Array<{
      pos: THREE.Vector3;
      normal: THREE.Vector3;
      color: THREE.Color;
      phase: number;
    }> = [];

    const tilePalette = [
      "#FF7AC8",
      "#FFD88A",
      "#5D84D6",
      "#36538A",
      "#E5B2FF",
      "#7AE0E6",
      "#FF9D7E",
      "#FFFFFF",
    ];

    for (let r = 1; r < rings; r++) {
      const phi = (r / rings) * Math.PI;
      const ringRadius = Math.sin(phi) * discoRadius;
      const y = Math.cos(phi) * discoRadius;
      const circumference = 2 * Math.PI * ringRadius;
      const tilesInRing = Math.max(8, Math.round(circumference / 0.44));
      for (let t = 0; t < tilesInRing; t++) {
        const theta = (t / tilesInRing) * Math.PI * 2;
        const pos = new THREE.Vector3(
          Math.cos(theta) * ringRadius,
          y,
          Math.sin(theta) * ringRadius
        );
        const normal = pos.clone().normalize();
        const palIdx =
          Math.floor(Math.abs(Math.sin(r * 3.1 + t * 1.7) * 100)) %
          tilePalette.length;
        tileTransforms.push({
          pos,
          normal,
          color: new THREE.Color(tilePalette[palIdx]),
          phase: r * 0.4 + t * 0.25,
        });
      }
    }

    const tileGeo = track(new THREE.BoxGeometry(0.4, 0.4, 0.08));
    const tileMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#FFFFFF",
        roughness: 0.08,
        metalness: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.9,
      })
    );
    const discoInstanced = new THREE.InstancedMesh(
      tileGeo,
      tileMat,
      tileTransforms.length
    );
    const dummy = new THREE.Object3D();
    tileTransforms.forEach((item, idx) => {
      dummy.position.copy(item.pos);
      dummy.lookAt(item.pos.clone().multiplyScalar(2));
      dummy.updateMatrix();
      discoInstanced.setMatrixAt(idx, dummy.matrix);
      discoInstanced.setColorAt(idx, item.color);
    });
    discoInstanced.instanceMatrix.needsUpdate = true;
    if (discoInstanced.instanceColor) discoInstanced.instanceColor.needsUpdate = true;

    // Dark inner core behind mirror seams
    const discoCore = new THREE.Mesh(
      track(new THREE.SphereGeometry(discoRadius - 0.06, 32, 32)),
      track(new THREE.MeshBasicMaterial({ color: "#1E1928" }))
    );
    teamGroup.add(discoCore, discoInstanced);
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
    const targetBg1 = new THREE.Color(BG_PALETTES.landing.c1);
    const targetBg2 = new THREE.Color(BG_PALETTES.landing.c2);
    const targetBg3 = new THREE.Color(BG_PALETTES.landing.c3);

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
      heroCoreUniforms.uTime.value = elapsed;
      heroCoreUniforms.uMouse.value.copy(curMouse);
      heroShellUniforms.uTime.value = elapsed;
      heroShellUniforms.uMouse.value.copy(curMouse);
      heroFlareUniforms.uTime.value = elapsed;
      heroFlareUniforms.uMouse.value.copy(curMouse);
      heroRibbonUniforms.uTime.value = elapsed;
      heroRibbonUniforms.uMouse.value.copy(curMouse);
      compUniforms.uTime.value = elapsed;
      engUniforms.uTime.value = elapsed;
      bioUniforms.uTime.value = elapsed;

      const pal = BG_PALETTES[theme];
      targetBg1.set(pal.c1);
      targetBg2.set(pal.c2);
      targetBg3.set(pal.c3);
      bgUniforms.uColor1.value.lerp(targetBg1, 0.055);
      bgUniforms.uColor2.value.lerp(targetBg2, 0.055);
      bgUniforms.uColor3.value.lerp(targetBg3, 0.055);
      bgUniforms.uSatMix.value += (pal.satMix - bgUniforms.uSatMix.value) * 0.055;

      // Hero Sphere rises from bottom half (matching step_6_shot_1) and glides up smoothly on scroll
      const introT = Math.min(1, elapsed / 2.2);
      const introEase = 1 - Math.pow(1 - introT, 3);
      const heroScroll = Math.min(1, s * 6.5);
      landingGroup.position.y = THREE.MathUtils.lerp(-4.6, -2.55, introEase) + heroScroll * 2.1;
      landingGroup.rotation.y += 0.002 + dt * 0.1;

      // Exact per-section camera framing matching the recording's left/right choreography
      let camX = 0;
      let camY = 0;
      let camZ = 11.8;

      if (theme === "landing") {
        camX = 0;
        camY = 0.2;
        camZ = 11.4;
      } else if (theme === "computing") {
        // Orb on RIGHT (step_26)
        camX = -2.1;
        camY = 0.1;
        camZ = 10.6;
      } else if (theme === "engineering") {
        // Massive brushed-silver orb centered-slightly-left (step_36)
        camX = 0.4;
        camY = -0.15;
        camZ = 10.2;
      } else if (theme === "biology") {
        // Cyan hex-mesh orb on RIGHT (step_30)
        camX = -1.9;
        camY = 0.15;
        camZ = 10.8;
      } else if (theme === "crypto") {
        // Lavender glass + starry core orb on LEFT (step_34)
        camX = 1.65;
        camY = 0.0;
        camZ = 10.8;
      } else if (theme === "team") {
        // Giant disco ball on far LEFT edge behind curved team dial (step_18)
        camX = 3.2;
        camY = 0.0;
        camZ = 10.0;
      }

      camera.position.x += (camX + curMouse.x * 0.45 - camera.position.x) * 0.06;
      camera.position.y += (camY + curMouse.y * 0.35 - camera.position.y) * 0.06;
      camera.position.z += (camZ - camera.position.z) * 0.06;
      camera.lookAt(camX * 0.55, 0, 0);

      (Object.keys(orbMap) as WebGLThemeKey[]).forEach((k) => {
        const targetS = k === theme ? 1 : 0;
        orbScales[k] += (targetS - orbScales[k]) * 0.08;
        const grp = orbMap[k];
        if (orbScales[k] < 0.005) {
          grp.visible = false;
        } else {
          grp.visible = true;
          grp.scale.setScalar(orbScales[k]);
        }
      });

      computingGroup.rotation.y = elapsed * 0.16;
      computingGroup.rotation.z = 0.12;

      engineeringGroup.rotation.y = -elapsed * 0.14;
      engineeringGroup.rotation.x = 0.32 + Math.sin(elapsed * 0.25) * 0.08;

      biologyGroup.rotation.y = elapsed * 0.12;
      irisGroup.rotation.z = elapsed * 0.22;

      cryptoGroup.rotation.y = elapsed * 0.14;
      cryptoInner.rotation.y = -elapsed * 0.24;
      cryptoOuter.rotation.x = elapsed * 0.09;

      teamGroup.rotation.y = elapsed * 0.14;
      teamGroup.rotation.x = 0.08;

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
