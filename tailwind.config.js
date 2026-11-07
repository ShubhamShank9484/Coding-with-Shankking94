/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316', // Primary Brand Orange
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          DEFAULT: 'var(--brand-primary, #f97316)',
          hover: 'var(--brand-hover, #ea580c)',
          light: 'var(--brand-light, #ffedd5)',
          dark: 'var(--brand-dark, #c2410c)',
          ring: 'var(--brand-ring, rgba(249, 115, 22, 0.35))',
          darkSurface: 'var(--brand-dark-surface, rgba(249, 115, 22, 0.15))',
        },
        navy: {
          800: '#1e293b',
          850: '#151f30',
          900: '#0f172a',
          950: '#0a0f1d',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'Consolas', 'Courier New', 'monospace'],
      },
      boxShadow: {
        'brand': '0 4px 20px -2px rgba(249, 115, 22, 0.25)',
        'brand-lg': '0 10px 25px -3px rgba(249, 115, 22, 0.3)',
      }
    },
  },
  plugins: [],
}
