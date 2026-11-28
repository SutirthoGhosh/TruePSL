/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#000000',
        panel: '#1C1C1E',
        panel2: '#2C2C2E',
        hairline: 'rgba(255, 255, 255, 0.08)',
        accent: '#30D158',
        muted: '#86868B',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'SF Pro Text',
          'Inter',
          'Segoe UI',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'SF Mono',
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      letterSpacing: {
        label: '0.02em',
      },
      borderRadius: {
        card: '24px',
      },
      maxWidth: {
        content: '1120px',
      },
    },
  },
  plugins: [],
};
