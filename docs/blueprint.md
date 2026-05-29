# **App Name**: NovaLens AI

## Core Features:

- Spatial Neural Tracking: Utilizes MediaPipe to perform real-time, low-latency tracking of hands, faces, and body pose with temporal smoothing and motion prediction.
- NLVFX Command Tool: An AI language tool that parses natural language prompts to intelligently select, configure, and inject relevant 3D VFX components into the video scene.
- R3F Composition Pipeline: A React Three Fiber and Three.js-based rendering engine that maps 3D objects onto 2D video coordinate planes with real-time transformation matrix anchoring.
- Massive GPU Particle Engine: High-performance particle system capable of rendering 100k+ instanced sprites for plasma, smoke, and electricity effects.
- GLSL Post-Processing Stack: Custom shader pipeline including bloom, chromatic aberration, and holographic scanline effects to give live footage a cinematic look.
- Project Blueprint Storage: Saves and syncs custom VFX node graphs, UI configurations, and user presets to a high-speed Firestore database.
- Kinetic Frame Export: In-browser video recording system utilizing WebCodecs for capturing high-fidelity VFX compositions without affecting real-time render performance.

## Style Guidelines:

- The palette is centered on a Dark Cinematic aesthetic. Primary color: Electric Blue (#477AFF) to represent the high-tech AI core. Background color: A deep midnight navy (#0F1117) derived from the primary hue. Accent: Bright Azure (#00BFFF) for critical telemetry and diagnostic UI elements.
- A sophisticated pairing for a technical workstation: 'Space Grotesk' for bold, futuristic headlines and short text blocks; 'Inter' for highly legible body copy and data diagnostics. 'Source Code Pro' is utilized for technical console readouts and GLSL parameter editing.
- A glassmorphic workstation layout featuring floating, dockable control panels with semi-transparent backdrops and high-contrast glowing edges to maximize screen real-estate for the video feed.
- Thin-stroke technical icons (monolinear) with soft neon outer glows that pulse according to the status of the AI tracking confidence.
- Framer Motion transitions for panel shifts and AI scanning animations (sweep lines and bounding box flickers) that respond dynamically to landmark detection.