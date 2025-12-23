import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        light: {
          bg: '#fafafa',
          fg: '#1a1a1a',
          accent: '#0ea5e9',
          muted: '#6b7280',
          border: '#e5e5e5',
        },
        night: {
          bg: '#0a0a0a',
          fg: '#e5e5e5',
          accent: '#22d3ee',
          muted: '#6b7280',
          border: '#262626',
        },
      },
      borderRadius: {
        none: '0',
        DEFAULT: '0',
      },
      boxShadow: {
        'glow-light': '0 0 8px rgba(14, 165, 233, 0.3)',
        'glow-dark': '0 0 8px rgba(34, 211, 238, 0.3)',
      },
      animation: {
        'cursor-blink': 'cursor-blink 1s step-end infinite',
      },
      keyframes: {
        'cursor-blink': {
          '0%, 50%': { opacity: '1' },
          '51%, 100%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
