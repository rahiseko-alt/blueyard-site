# blueyard-site

High-fidelity reproduction of `blueyard.com` built with **Next.js (App Router)**, **Three.js (custom GLSL shaders)**, **GSAP + ScrollTrigger**, **Lenis**, and **Tailwind CSS v4**.

## Stack
- Next.js 16 (App Router / TypeScript)
- Three.js (`THREE.WebGLRenderer` + custom GLSL iridescent shader + geodesic wireframe + particle field)
- GSAP + ScrollTrigger (scroll-driven card choreography)
- Lenis (smooth scroll)
- Tailwind CSS v4 (32-column `.site-grid`, fluid root scaling, 6 section gradient themes)
- Instrument Sans & Geist Mono (`next/font/google`)

## Local Development
```bash
npm install
npm run dev
```

## Deploy on Vercel
Import `rahiseko-alt/blueyard-site` in Vercel — Next.js is auto-detected with zero extra configuration.
