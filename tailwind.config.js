/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B0D0F',
        panel: '#15181A',
        panel2: '#202427',
        hairline: 'rgba(255, 255, 255, 0.08)',
        accent: '#77D0B1',
        muted: '#858D92',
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
