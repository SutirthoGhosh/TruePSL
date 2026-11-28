import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite only answers requests whose Host header it trusts. Cloud previews arrive
// on a per-workspace hostname, so the exact host is injected at launch time
// (VITE_PREVIEW_HOST) rather than hard-coded or wildcarded here.
// Vite 5 also ignores __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS (only Vite 6.1+ reads
// it), so under the Base44 preview the platform's own host suffixes are appended
// here, derived at runtime from the environment. With the flag unset this file
// behaves exactly as before.
declare const process: { env: Record<string, string | undefined> };

const hostList = (name: string) =>
  (process.env[name] ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);

const previewHosts = hostList('VITE_PREVIEW_HOST');
if (process.env.BASE44_PREVIEW_MODE === '1') {
  previewHosts.push(...hostList('__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS'));
  for (const domain of [process.env.BASE44_SANDBOX_HOST_DOMAIN, process.env.BASE44_PUBLIC_HOST_SUFFIX]) {
    if (domain) previewHosts.push(`.${domain}`);
  }
  // The public preview is served as <port>-<public suffix>.
  if (process.env.BASE44_PUBLIC_HOST_SUFFIX) {
    previewHosts.push(`3000-${process.env.BASE44_PUBLIC_HOST_SUFFIX}`);
  }
}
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
