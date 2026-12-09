export const PRISM_CUBE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const PRISM_CUBE_FRAGMENT = `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uOpacity;

  varying vec2 vUv;

  const float PI = 3.14159265359;
  const float INV_SQRT2 = 0.70710678118;
  const float INV_SQRT3 = 0.57735026919;

  // Standard CCW 2D rotation matrix (GLSL column-major: col0=(c,s), col1=(-s,c))
  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, s, -s, c);
  }

  float hash31(vec3 p) {
    p = fract(p * vec3(127.1, 311.7, 74.7));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  // Exact convex slab clip for symmetric plane pair (+n, -n) at distance d
  void clipSlab(
    vec3 ro,
    vec3 rd,
    vec3 n,
    float d,
    int typeId,
    inout float tNear,
    inout float tFar,
    inout vec3 nNear,
    inout vec3 nFar,
    inout int nearType,
    inout int farType
  ) {
    float denom = dot(rd, n);
    float num = dot(ro, n);
    if (abs(denom) < 1e-6) {
      if (abs(num) > d) {
        tNear = 1e9;
        tFar = -1e9;
      }
      return;
    }
    float t1 = (-d - num) / denom;
    float t2 = ( d - num) / denom;
    float s = 1.0;
    if (t1 > t2) {
      float tmp = t1;
      t1 = t2;
      t2 = tmp;
      s = -1.0;
    }
    if (t1 > tNear) {
      tNear = t1;
      nNear = -s * n;
      nearType = typeId;
    }
    if (t2 < tFar) {
      tFar = t2;
      nFar = s * n;
      farType = typeId;
    }
  }

  // Exact analytical ray intersection with chamfered optical crystal cube:
  // 6 main faces (type 0) + 12 45-deg edge bevels (type 1) + 8 triangular corner facets (type 2)
  bool intersectChamferedCube(
    vec3 ro,
    vec3 rd,
    out float tNear,
    out float tFar,
    out vec3 nNear,
    out vec3 nFar,
    out int nearType,
    out int farType
  ) {
    tNear = -1e9;
    tFar = 1e9;
    nNear = vec3(0.0);
    nFar = vec3(0.0);
    nearType = 0;
    farType = 0;

    float dFace = 1.0;
    float dEdge = 1.335;   // Crisp 45-deg beveled edges matching reference silhouette
    float dCorner = 1.565; // Crisp equilateral triangular corner facets

    // 3 main cube face pairs
    clipSlab(ro, rd, vec3(1.0, 0.0, 0.0), dFace, 0, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3(0.0, 1.0, 0.0), dFace, 0, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3(0.0, 0.0, 1.0), dFace, 0, tNear, tFar, nNear, nFar, nearType, farType);

    // 6 edge bevel pairs
    clipSlab(ro, rd, vec3( INV_SQRT2,  INV_SQRT2, 0.0), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3( INV_SQRT2, -INV_SQRT2, 0.0), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3( INV_SQRT2, 0.0,  INV_SQRT2), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3( INV_SQRT2, 0.0, -INV_SQRT2), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3(0.0,  INV_SQRT2,  INV_SQRT2), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3(0.0,  INV_SQRT2, -INV_SQRT2), dEdge, 1, tNear, tFar, nNear, nFar, nearType, farType);

    // 4 corner bevel pairs (equilateral triangular facets at all 8 vertices)
    clipSlab(ro, rd, vec3( INV_SQRT3,  INV_SQRT3,  INV_SQRT3), dCorner, 2, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3( INV_SQRT3,  INV_SQRT3, -INV_SQRT3), dCorner, 2, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3( INV_SQRT3, -INV_SQRT3,  INV_SQRT3), dCorner, 2, tNear, tFar, nNear, nFar, nearType, farType);
    clipSlab(ro, rd, vec3(-INV_SQRT3,  INV_SQRT3,  INV_SQRT3), dCorner, 2, tNear, tFar, nNear, nFar, nearType, farType);

    return tFar >= max(tNear, 0.0);
  }

  // Exact alignment of cube body diagonal (1,1,1)/sqrt(3) to world +Y,
  // then continuous spin around world Y (balanced on bottom vertex like a spinning crystal top)
  vec3 worldToLocal(vec3 v, float spinYaw, vec2 tilt) {
    v.xz = rot2(-spinYaw) * v.xz;
    v.yz = rot2(-tilt.y) * v.yz;
    v.xy = rot2(-tilt.x) * v.xy;
    v.yz = rot2(0.6154797) * v.yz;
    v.xy = rot2(-0.78539816) * v.xy;
    return v;
  }

  vec3 localToWorld(vec3 v, float spinYaw, vec2 tilt) {
    v.xy = rot2(0.78539816) * v.xy;
    v.yz = rot2(-0.6154797) * v.yz;
    v.xy = rot2(tilt.x) * v.xy;
    v.yz = rot2(tilt.y) * v.yz;
    v.xz = rot2(spinYaw) * v.xz;
    return v;
  }

  // Crisp 3D rectilinear stepped internal refractive blocks (signature blocky caustics of IMG_1051)
  float steppedInternalPattern(vec3 p) {
    vec3 q1 = floor(p * 4.6);
    vec3 q2 = floor((p + vec3(0.37, 0.19, 0.53)) * 8.6);
    float b1 = step(0.42, hash31(q1));
    float b2 = step(0.54, hash31(q2));
    float stepMask = max(b1 * 0.74, b2 * 0.54);
    vec3 f = abs(fract(p * 4.6) - 0.5);
    float edgeLine = smoothstep(0.44, 0.49, max(max(f.x, f.y), f.z));
    return clamp(stepMask + edgeLine * 0.2 * b1, 0.0, 1.0);
  }

  // Dichroic optical studio light-box environment (world-space direction)
  vec3 sampleStudioEnv(vec3 dir, float wShift) {
    vec3 d = normalize(dir);

    // Base deep sapphire studio room
    vec3 env = mix(vec3(0.008, 0.075, 0.18), vec3(0.015, 0.16, 0.34), smoothstep(-0.6, 0.7, d.y));

    // 1. Upper-left & back-left hot magenta-crimson optical panel
    float pinkPanel = smoothstep(0.04, 0.72, dot(d, normalize(vec3(-0.78, 0.22 + wShift * 0.14, -0.58))));
    env += vec3(1.25, 0.16, 0.48) * pow(pinkPanel, 1.5) * 1.55;

    // 2. Lower-right blazing incandescent coral-peach-gold prism light
    float coralPanel = smoothstep(0.02, 0.76, dot(d, normalize(vec3(0.76, -0.46 + wShift * 0.15, -0.46))));
    vec3 coralGrad = mix(vec3(1.42, 0.22, 0.42), vec3(1.45, 0.78, 0.46), smoothstep(0.22, 0.85, coralPanel));
    env += coralGrad * pow(coralPanel, 1.35) * 1.75;

    // 3. Upper-right turquoise-cyan studio softbox
    float cyanPanel = smoothstep(0.04, 0.74, dot(d, normalize(vec3(0.52, 0.76 - wShift * 0.12, -0.38))));
    env += vec3(0.08, 0.85, 0.90) * pow(cyanPanel, 1.45) * 1.45;

    // 4. Far-right electric cyan-periwinkle-white prismatic edge light
    float rightEdge = smoothstep(0.26, 0.88, dot(d, normalize(vec3(0.92, 0.10 + wShift * 0.18, 0.34))));
    vec3 rightPrism = mix(vec3(0.24, 0.95, 1.08), vec3(0.78, 0.56, 1.32), smoothstep(0.32, 0.85, rightEdge));
    env += rightPrism * pow(rightEdge, 1.9) * 1.65;

    // 5. Crisp overhead silver-white key rim strip
    float topKey = smoothstep(0.62, 0.96, dot(d, normalize(vec3(-0.15, 0.94, 0.32))));
    env += vec3(0.96, 0.99, 1.08) * pow(topKey, 2.8) * 1.35;

    // 6. Dark front-lower absorber so the lower-front face keeps dramatic deep-navy contrast
    float frontDark = smoothstep(0.10, 0.85, dot(d, normalize(vec3(-0.06, -0.52, 0.85))));
    env *= mix(1.0, 0.22, frontDark);

    return env;
  }

  // Deep studio blue backdrop + lit caustic floor directly beneath the spinning crystal vertex
  vec3 renderStudioBackdrop(vec2 uv, vec3 ro, vec3 rd, float spinYaw) {
    vec3 topBlue = vec3(0.004, 0.115, 0.265);
    vec3 midBlue = vec3(0.008, 0.195, 0.385);
    vec3 horizonBlue = vec3(0.015, 0.295, 0.515);

    float yGrad = clamp((uv.y + 0.55) / 1.1, 0.0, 1.0);
    vec3 col = mix(horizonBlue, midBlue, smoothstep(0.0, 0.48, yGrad));
    col = mix(col, topBlue, smoothstep(0.42, 1.0, yGrad));

    // Analytical studio floor plane directly underneath the bottom corner facet (y = -1.565)
    float floorY = -1.585;
    if (rd.y < -0.001) {
      float tFloor = (floorY - ro.y) / rd.y;
      if (tFloor > 0.0 && tFloor < 40.0) {
        vec3 fp = ro + rd * tFloor;
        float r2 = dot(fp.xz, fp.xz);
        float dist = sqrt(r2);

        float floorFade = exp(-dist * 0.22);
        vec3 floorCol = mix(vec3(0.012, 0.255, 0.455), vec3(0.032, 0.37, 0.59), floorFade);

        // Luminous cyan-white caustic reflection cone directly beneath the spinning bottom tip
        float forwardCone = exp(-pow(fp.x * 1.15, 2.0) - pow(max(0.0, fp.z - 0.15) * 0.40, 2.0));
        float tipGlow = exp(-r2 * 1.65) * 0.52 + forwardCone * smoothstep(-0.35, 0.35, fp.z) * 0.40;
        floorCol += vec3(0.30, 0.68, 0.88) * tipGlow;

        // Warm coral caustic bounce on floor to the right
        float coralSpill = exp(-pow((fp.x - 1.15) * 0.85, 2.0) - pow((fp.z - 0.25) * 0.75, 2.0));
        floorCol += vec3(0.55, 0.18, 0.32) * coralSpill * (0.24 + 0.08 * sin(spinYaw * 2.0));

        // Tight contact shadow directly under the touching crystal tip
        float contactShadow = exp(-r2 * 16.0);
        floorCol *= (1.0 - contactShadow * 0.72);
        float rightShadow = exp(-pow(fp.z * 2.2, 2.0)) * smoothstep(0.0, 0.5, fp.x) * exp(-fp.x * 0.45);
        floorCol *= (1.0 - rightShadow * 0.28);

        float horizonBlend = smoothstep(0.0, -0.11, rd.y);
        col = mix(col, floorCol, horizonBlend);
      }
    }

    float vig = 1.0 - dot(uv * vec2(0.52, 0.46), uv * vec2(0.52, 0.46));
    col *= clamp(vig, 0.78, 1.04);
    return col;
  }

  // Trace one spectral channel through the crystal cube (entry + internal stepped caustics + TIR bounce)
  vec3 traceSpectralRay(
    vec3 pEnterL,
    vec3 nEnterL,
    vec3 rdL,
    float ior,
    float wShift,
    float spinYaw,
    vec2 tilt
  ) {
    vec3 rdIn = refract(rdL, nEnterL, 1.0 / ior);
    if (length(rdIn) < 0.001) {
      rdIn = reflect(rdL, nEnterL);
    }
    rdIn = normalize(rdIn);

    float t1N, t1F;
    vec3 n1N, n1F;
    int ty1N, ty1F;
    vec3 pStart = pEnterL + rdIn * 0.002;
    bool hitExit = intersectChamferedCube(pStart, rdIn, t1N, t1F, n1N, n1F, ty1N, ty1F);
    if (!hitExit) {
      return sampleStudioEnv(localToWorld(rdIn, spinYaw, tilt), wShift);
    }

    vec3 pExit1 = pStart + rdIn * t1F;
    float pathLen1 = t1F;

    // Crisp stepped rectilinear internal crystal slabs along the refracted ray
    float slabA = steppedInternalPattern(pEnterL * 0.55 + pExit1 * 0.45);
    float slabB = steppedInternalPattern(pExit1 * 0.85 + vec3(0.12, -0.08, 0.06));
    float internalBlocks = clamp(slabA * 0.65 + slabB * 0.55, 0.0, 1.0);

    // Exit refraction vs Total Internal Reflection
    vec3 rdOut1 = refract(rdIn, -n1F, ior);
    float cosExit = abs(dot(rdIn, n1F));
    float fExit = mix(0.08, 1.0, pow(1.0 - cosExit, 4.0));

    vec3 transCol = vec3(0.0);
    if (length(rdOut1) > 0.001) {
      transCol = sampleStudioEnv(localToWorld(normalize(rdOut1), spinYaw, tilt), wShift);
    } else {
      fExit = 1.0;
    }

    // Second internal bounce (produces double-image prism reflections & rainbow corner bursts)
    vec3 rdBounce = normalize(reflect(rdIn, -n1F));
    float t2N, t2F;
    vec3 n2N, n2F;
    int ty2N, ty2F;
    vec3 pBounceStart = pExit1 + rdBounce * 0.002;
    vec3 bounceCol = sampleStudioEnv(localToWorld(rdBounce, spinYaw, tilt), wShift);
    float bounceBlocks = 0.0;

    if (intersectChamferedCube(pBounceStart, rdBounce, t2N, t2F, n2N, n2F, ty2N, ty2F)) {
      vec3 pExit2 = pBounceStart + rdBounce * t2F;
      bounceBlocks = steppedInternalPattern(pExit2 * 0.92);
      vec3 rdOut2 = refract(rdBounce, -n2F, ior);
      vec3 finalDir = length(rdOut2) > 0.001 ? normalize(rdOut2) : normalize(reflect(rdBounce, -n2F));
      bounceCol = sampleStudioEnv(localToWorld(finalDir, spinYaw, tilt), wShift);

      if (ty1F > 0 || ty2F > 0) {
        vec3 rainbow = 0.55 + 0.45 * cos(6.28318 * (wShift * 0.95 + 0.35 + vec3(0.0, 0.33, 0.67)));
        bounceCol += rainbow * 0.85;
      }
    }

    vec3 col = mix(transCol, bounceCol, clamp(fExit * 0.72 + 0.16, 0.0, 1.0));

    // Crisp stepped internal geometric reflections (signature texture of IMG_1051)
    vec3 worldExitPos = localToWorld(pExit1, spinYaw, tilt);
    vec3 blockTint = mix(
      vec3(1.12, 0.20, 0.52),  // hot magenta-crimson blocks on left
      vec3(1.22, 0.66, 0.44),  // luminous coral-peach blocks on lower-right
      smoothstep(-0.55, 0.75, worldExitPos.x - worldExitPos.y * 0.35)
    );
    blockTint = mix(
      blockTint,
      vec3(0.45, 0.84, 1.20),  // periwinkle-cyan blocks on far right
      smoothstep(0.55, 1.15, worldExitPos.x) * smoothstep(-0.35, 0.6, worldExitPos.y)
    );

    float blockVis = (internalBlocks * 0.65 + bounceBlocks * 0.35);
    col += blockTint * blockVis * smoothstep(-0.45, 0.55, worldExitPos.y + worldExitPos.x * 0.45) * 0.50;

    // Dichroic thin-film interference band along shallow angles & bevels
    float filmPhase = (1.0 - abs(dot(rdL, nEnterL))) * 2.4 + wShift * 1.2 + pathLen1 * 0.25;
    vec3 dichroic = 0.5 + 0.5 * cos(6.28318 * (filmPhase + vec3(0.0, 0.33, 0.67)));
    col = mix(col, col * (0.72 + 0.64 * dichroic), 0.34);

    vec3 absorb = exp(-vec3(0.15, 0.08, 0.04) * pathLen1 * 0.40);
    return col * absorb;
  }

  void main() {
    vec2 res = max(uResolution, vec2(1.0));
    float aspect = res.x / res.y;
    vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;

    // Portrait-aware camera distance so the entire spinning crystal cube fits cleanly on iPhone & desktop
    bool isPortrait = aspect < 0.82;
    float camDist = isPortrait ? (5.25 / max(aspect, 0.52)) : 5.45;
    float cubeYOffset = (isPortrait ? -0.32 : -0.18) + uScroll * 1.85;

    vec3 ro = vec3(uMouse.x * 0.16, 0.24 + uMouse.y * 0.12 - cubeYOffset, camDist);
    vec3 target = vec3(0.0, -0.05 - cubeYOffset, 0.0);
    vec3 fwd = normalize(target - ro);
    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);
    vec3 rd = normalize(fwd * 1.55 + right * uv.x + up * uv.y);

    // Continuous smooth 360-degree spin on its tip ("くるくる回る")
    // Starting yaw = PI aligns the exact iconic framing of IMG_1051 (dark diamond lower-front, corner triangle center)
    float spinYaw = PI + uTime * 0.52 + uMouse.x * 0.55;
    vec2 tilt = vec2(sin(uTime * 0.55) * 0.02, uMouse.y * 0.10 + cos(uTime * 0.42) * 0.015);

    vec3 col = renderStudioBackdrop(uv, ro, rd, spinYaw);

    // Fast bounding-sphere early-out (r = 1.72) so ~70% of pixels skip ray-tracing completely
    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.72 * 1.72;
    bool hit = false;

    if (b * b - c >= 0.0) {
      vec3 roL = worldToLocal(ro, spinYaw, tilt);
      vec3 rdL = normalize(worldToLocal(rd, spinYaw, tilt));

      float tNear, tFar;
      vec3 nNearL, nFarL;
      int nearType, farType;
      hit = intersectChamferedCube(roL, rdL, tNear, tFar, nNearL, nFarL, nearType, farType);

      if (hit && tNear > 0.0) {
        vec3 pEnterL = roL + rdL * tNear;
        vec3 nEnterW = normalize(localToWorld(nNearL, spinYaw, tilt));
        vec3 pEnterW = localToWorld(pEnterL, spinYaw, tilt);

        // 3-channel RGB spectral chromatic dispersion (fast & razor-sharp rainbow separation)
        vec3 sR = traceSpectralRay(pEnterL, nNearL, rdL, 1.42, -0.42, spinYaw, tilt);
        vec3 sG = traceSpectralRay(pEnterL, nNearL, rdL, 1.53,  0.00, spinYaw, tilt);
        vec3 sB = traceSpectralRay(pEnterL, nNearL, rdL, 1.66,  0.44, spinYaw, tilt);
        vec3 refracted = vec3(sR.r, sG.g, sB.b);

        // Exterior Fresnel specular reflection
        float ndv = max(dot(nEnterW, -rd), 0.0);
        float fresnel = 0.05 + 0.95 * pow(1.0 - ndv, 4.2);
        vec3 reflW = reflect(rd, nEnterW);
        vec3 reflCol = sampleStudioEnv(reflW, 0.0);

        // Deep dark-sapphire contrast on downward-front facing planes (authentic TIR dark face of IMG_1051)
        float darkFaceMask = smoothstep(0.22, 0.72, dot(nEnterW, normalize(vec3(-0.06, -0.60, 0.80))));
        refracted = mix(refracted, refracted * vec3(0.14, 0.24, 0.42) + vec3(0.015, 0.06, 0.14), darkFaceMask * 0.76);

        // Incandescent coral-magenta-gold internal glow along lower-right face & bottom prism edge
        float lowerRightGlow = smoothstep(0.04, 0.85, pEnterW.x * 0.72 - pEnterW.y * 0.68) * smoothstep(-0.55, 0.45, -pEnterW.y);
        vec3 hotPrism = mix(vec3(1.22, 0.16, 0.44), vec3(1.40, 0.76, 0.46), smoothstep(0.15, 0.85, lowerRightGlow));
        refracted += hotPrism * pow(lowerRightGlow, 1.75) * (1.0 - darkFaceMask * 0.78) * 0.72;

        // Blazing rainbow prism flare right above the bottom vertex (signature detail of IMG_1051!)
        float bottomTipProx = exp(-pow(pEnterW.x * 3.6, 2.0) - pow((pEnterW.y + 1.24) * 4.2, 2.0));
        vec3 tipRainbow = 0.55 + 0.45 * cos(6.28318 * (pEnterW.x * 4.2 + pEnterW.y * 3.5 + vec3(0.0, 0.33, 0.67)));
        refracted += tipRainbow * bottomTipProx * 1.25;

        col = mix(refracted, reflCol * 1.15, fresnel * 0.60);

        // Razor-sharp silver-white + prismatic highlights on beveled edges (type 1) & corner triangles (type 2)
        if (nearType == 1) {
          float bevelSpec = pow(max(dot(reflW, normalize(vec3(-0.2, 0.85, 0.5))), 0.0), 10.0);
          col += vec3(0.78, 0.92, 1.05) * (0.30 + bevelSpec * 0.90);
        } else if (nearType == 2) {
          col = mix(col, vec3(0.94, 0.97, 1.06), 0.62 + fresnel * 0.30);
        }

        // Crisp specular highlight on main faces
        vec3 keyDir = normalize(vec3(-0.35, 0.82, 0.55));
        float spec = pow(max(dot(nEnterW, normalize(keyDir - rd)), 0.0), 96.0);
        col += vec3(0.92, 0.97, 1.05) * spec * 0.55;
      }
    }

    // Volumetric optical bloom / coral-pink & cyan light bleed spilling off the prism edges into the studio air
    float proj = dot(-ro, rd);
    vec2 rel = (ro + rd * proj).xy;

    float rightCoralDist = length((rel - vec2(1.02, -0.64)) * vec2(0.82, 1.05));
    float coralBloom = exp(-rightCoralDist * rightCoralDist * 1.85);
    col += vec3(0.96, 0.28, 0.45) * coralBloom * (hit ? 0.14 : 0.38);

    float rightCyanDist = length((rel - vec2(1.18, 0.10)) * vec2(1.15, 0.95));
    float cyanBloom = exp(-rightCyanDist * rightCyanDist * 2.4);
    col += vec3(0.24, 0.74, 0.98) * cyanBloom * (hit ? 0.08 : 0.24);

    // Filmic ACES tone mapping so glowing prism edges stay luminous without harsh clipping
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 1.04));

    gl_FragColor = vec4(col, uOpacity);
  }
`;
