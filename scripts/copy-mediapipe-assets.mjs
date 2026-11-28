// Copies the MediaPipe vision wasm runtime out of node_modules into public/wasm so the
// app loads the inference runtime from its own origin (no third-party CDN at runtime).
import { access, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const destination = path.join(root, 'public', 'wasm');

try {
  await access(source);
  await mkdir(destination, { recursive: true });
  await cp(source, destination, { recursive: true });
  console.log('[truepsl] copied MediaPipe vision wasm assets -> public/wasm');
} catch (error) {
  console.warn(
    '[truepsl] could not copy MediaPipe wasm assets:',
    error instanceof Error ? error.message : error,
  );
  console.warn('[truepsl] run `npm ci` (or `npm install`) before building.');
}
