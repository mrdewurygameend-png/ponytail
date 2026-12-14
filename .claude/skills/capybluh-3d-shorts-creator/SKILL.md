---
name: capybluh-3d-shorts-creator
description: >
  Generates viral 3D Roblox-style YouTube Shorts (9:16) scripts, frame-by-frame storyboards,
  and complete single-file Three.js 3D code scenes inspired by the @capybluh format
  (1s vs 1h, Expectation vs Reality, Shrinkflation 2000-2050, Lucky Moments).
  Use when the user asks to create a 3D viral short, Roblox/Noob 3D animation,
  Three.js meme scene, or short-form video script with 3D code.
---

# Capybluh 3D Viral Shorts & Three.js Generator

## 1. Viral Scripting & Retention Formula
Whenever writing a script or storyboard for a 3D short, strictly enforce these pacing and retention rules:

1. **0.5s Visual Hook (Zero Intro):** Never write spoken introductions. Start immediately with large, bold top-screen text (e.g., `1s 1m 10m 1h`, `2000 / 2026 / 2050`, `When I'm Lucky`, `What parents see vs what i see`) paired with an immediate visual action and impact SFX.
2. **4-Beat Escalation Structure:**
   - **Time Escalation (`1s -> 1m -> 10m -> 1h`):** Apply an extreme action (blowtorch, hydraulic press, freezing) to an everyday object across 4 time intervals, ending with an absurd twist (e.g., burnt charcoal egg hatches a fiery phoenix chick).
   - **Perspective Contrast (`Reality vs Imagination`):** Cut every 1.5–2.0 seconds between mundane reality (digging in a sandbox, puddles, toy car) and cinematic blockbuster danger (T-Rex fossil excavation, giant shark attack, supercar police chase).
   - **Shrinkflation (`2000 -> 2026 -> 2050`):** Show a popular snack shrinking from oversized/generous in 2000, thin/disappointing in 2026, to microscopic (requiring a magnifying glass) in 2050.
   - **Lucky Streak (`When I'm Lucky`):** Chain 3–4 improbable lucky events (double egg yolk, 2 sodas from vending machine, bottle flip landing, finding cash), ending every beat with a freeze-frame **Smug Face** and heavy bass drop.
3. **Pacing & Loop:** Cut camera angles every 1.5–3.0 seconds. End immediately on the punchline to force seamless looping.

---

## 2. 3D Scene, Lighting & Character Specifications (1:1 Blueprint)
When generating Three.js code, replicate this exact visual aesthetic:

- **Aspect Ratio & Framing:** 9:16 vertical Shorts framing (`PerspectiveCamera(38, ...)` positioned at eye-level `(0, 2.3, 7.2)` looking at `(0, 1.4, 0)`).
- **Character Rig (Roblox Noob Style):**
  - **Head:** `CylinderGeometry(0.55, 0.55, 1.05, 32)` in vibrant yellow (`#FFD800`) with a dynamic 512x512 HTML5 `CanvasTexture` mapped to the front face.
  - **Torso:** `BoxGeometry(1.5, 1.6, 0.8)` in royal blue (`#1B75BC`).
  - **Arms/Legs:** `BoxGeometry(0.55, 1.5, 0.6)` in yellow (`#FFD800`) and lime green (`#A4C639`), pivoted at shoulder/hip joints.
  - **Material:** `MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 })` for semi-gloss plastic toy finish.
- **Stepped Facial Expressions (Key Signature):** Switch 2D Canvas face textures instantaneously (stepped keyframes, no morph blending) between:
  - `happy`: Classic black oval eyes + open smile with red tongue.
  - `shock`: Large white cartoon eyes with black outlines + wavy frown.
  - `smug`: Half-lidded eyes, raised asymmetric eyebrows, and side smirk (Roblox Man Face).
  - `squint`: `> <` braced eyes for heat/impact.
- **Environment & Props:**
  - Foreground wooden table (`#6E472B` with procedural horizontal wood grain lines).
  - Midground grey sofa (`#8C8782`) with a black-and-white zigzag patterned throw pillow on the left.
  - Background matte concrete wall (`#99999E`) with dark window blinds (`#262930`) on the right.
- **Studio Lighting Setup:**
  - `HemisphereLight(0xffffff, 0x6e5d4f, 0.85)` for soft ambient fill.
  - Primary `DirectionalLight(0xfffcf5, 1.4)` at `(3.5, 6.5, 5.5)` with `PCFSoftShadowMap` (`2048x2048`, `bias: -0.0005`).
  - Cool rim `DirectionalLight(0xdbe9ff, 0.45)` at `(-4, 4, -3)` to separate character edges.

---

## 3. Output Requirements
When the user requests a video concept or 3D scene using this skill, always deliver:
1. **Hook & Beat Sheet:** Timestamped frame-by-frame breakdown (`00:00` to `00:15` or `00:50`) specifying on-screen text, camera angle, character expression, and SFX cues.
2. **Complete Single-File Three.js HTML:** Self-contained `.html` file using Three.js ES modules (`https://unpkg.com/three@0.160.0/build/three.module.js`) with:
   - Full 3D character rig, environment, lighting, and procedural textures.
   - Interactive UI overlay matching the video's top header text and watermark.
   - State-machine animation controller with camera lerp tracking and trigger buttons for each beat.
