/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        stadium: {
          950: '#05080F',
          900: '#0B101C',
          850: '#101726',
          800: '#172136',
          700: '#22304A',
          600: '#314468',
        },
        volt: {
          200: '#E5FF99',
          300: '#D4FF5E',
          400: '#BEF264',
          500: '#A3E635',
          600: '#84CC16',
        },
        teal: {
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
        },
        ice: '#F4F7FB',
        signal: {
          live: '#FF4757',
          wicket: '#FF5C6C',
          four: '#38BDF8',
          six: '#A3E635',
          warn: '#FBBF24',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        broadcast: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -24px rgba(0,0,0,0.85)',
        volt: '0 0 0 1px rgba(163,230,53,0.35), 0 12px 30px -16px rgba(163,230,53,0.45)',
      },
    },
  },
  plugins: [],
};
