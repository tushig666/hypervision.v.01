# NovaLens AI | Real-Time Generative VFX Engine

![NovaLens Banner](https://picsum.photos/seed/novalens/1200/400)

NovaLens AI is a world-class, browser-native cinematic VFX platform designed for real-time video augmentation. By fusing advanced computer vision, neural language processing, and GPU-accelerated 3D rendering, NovaLens enables users to inject Hollywood-grade visual effects into live video streams through natural language commands.

## 🚀 Visionary Features

- **Spatial Neural Tracking**: High-fidelity, real-time hand and pose detection powered by MediaPipe with predictive anchor stabilization.
- **Generative VFX Pipeline**: An AI tool that interprets complex natural language prompts (e.g., *"Put a glowing plasma sword in my hand"*) and dynamically builds structured VFX metadata.
- **Cinematic Rendering Stack**: Built on React Three Fiber and custom GLSL shader systems, featuring volumetric lighting, bloom, and depth-aware compositing.
- **Offscreen Performance Architecture**: Utilizes Web Workers and OffscreenCanvas to ensure AI inference and rendering loops remain decoupled and high-performance.
- **Studio-Grade Interface**: A futuristic glassmorphic UI designed for professional creative workflows.

## 🛠 Tech Stack

- **Framework**: Next.js 15, React 19, TypeScript
- **Rendering**: Three.js, React Three Fiber (R3F)
- **AI/Vision**: MediaPipe Tasks, Genkit AI Flows
- **Styling**: Tailwind CSS, Framer Motion
- **Shader Systems**: Custom GLSL (Holograms, Plasma, Distortion)

## 🏗 Architecture

### Rendering Pipeline
The system maps 3D coordinate spaces onto 2D video frames using transformation matrices derived from neural landmark tracking.
1. **Source Acquisition**: WebRTC stream / File Upload.
2. **Neural Inference**: MediaPipe landmark extraction (Offscreen).
3. **VFX Generation**: NLVFX flow parses user intent into shader/geometry properties.
4. **Scene Composition**: R3F renders the 3D layer atop the video texture.
5. **Post-Processing**: Global GLSL passes (Bloom, Aberration).

### Performance Optimization
- **GPU Instancing**: Capable of handling 100k+ particles.
- **Texture Batching**: Optimized video-to-texture uploads.
- **Async Workers**: Heavy AI lifting performed off the main thread.

## 📖 Deployment

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` to access the Studio.

---
Created with ❤️ by the NovaLens Engineering Team.
