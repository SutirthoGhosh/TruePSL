# TruePSL

**Deterministic, 100% client-side facial geometry analysis. No LLM hallucinations, no random number generators, and zero server uploads.**

Most online "AI face raters" are black-box wrappers that guess arbitrary numbers or upload your photos to remote servers. **TruePSL** extracts **478 real 3D facial landmarks** directly in your browser using MediaPipe Face Landmarker and calculates exact Euclidean distances, angles, and harmonic proportions in real time.

### What It Measures
- **Canthal Tilt:** Medial-to-lateral canthus angle in degrees.
- **fWHR (Facial Width-to-Height Ratio):** Bizygomatic width relative to upper facial height.
- **Midface Ratio:** Interpupillary distance (IPD) normalized against pupil-to-upper-lip height.
- **Jaw-to-Cheekbone Ratio:** Bigonial-to-bizygomatic width proportion.
- **Bilateral Symmetry:** Deviation scoring across paired left/right cranial and facial landmarks.

### Key Features
- 🔒 **100% Local & Private:** All computer vision inference runs locally in WebAssembly—your photos never leave your device.
- 📐 **Pure Geometry:** Every score is derived mathematically from normalized landmark coordinates, not an LLM prompt.
- 🎛️ **Interactive Landmark Overlay & Fine-Tuning:** Inspect the 478-point mesh and drag key anchor points to manually refine alignment.
- ⚖️ **Side-by-Side Comparison:** Compare focal lengths, lighting, or grooming changes with exact metric deltas.

### Tech Stack
- **Frontend:** React, TypeScript, Tailwind CSS
- **Computer Vision:** `@mediapipe/tasks-vision` (478 3D Face Landmarks)
