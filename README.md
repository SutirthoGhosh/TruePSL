# TruePSL — Landmark Explorer

A browser-based facial-landmark visualization project. MediaPipe Face Landmarker detects 478 landmarks; the app visualizes the mesh and reports approximate geometric observations for educational exploration. It does not rank attractiveness or offer appearance-improvement advice.

## Privacy
- Photo selection and optional camera capture are processed locally in the browser.
- The current UI does not upload images, transmit measurement data, or use analytics.
- The website host may record basic request logs.
- Camera access is optional and browser permission-gated.
- Export functionality has been removed from this version.

See the in-app Privacy page at `/privacy` for details.

## Tech
- React, TypeScript, Vite, Tailwind CSS
- MediaPipe Tasks Vision / Face Landmarker

## Development
```bash
npm install
npm run dev
npm run build
```

Measurements are approximate and affected by pose, lighting, lens distortion, expression, crop, and model limitations. They are not medical, identity, attractiveness, or worth assessments.
