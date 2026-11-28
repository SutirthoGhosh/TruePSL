import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite only answers requests whose Host header it trusts. Cloud previews arrive
// on a per-workspace hostname, so the exact host is injected at launch time
// (VITE_PREVIEW_HOST) rather than hard-coded or wildcarded here.
declare const process: { env: Record<string, string | undefined> };
const previewHosts = (process.env.VITE_PREVIEW_HOST ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);
const allowedHosts = previewHosts.length > 0 ? previewHosts : undefined;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts,
  },
});
