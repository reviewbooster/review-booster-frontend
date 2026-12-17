/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './context/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // "brand" is now the GroX purple, so every existing brand-* class
        // (buttons, focus rings, links) turns purple automatically.
        brand: {
          50:  '#F8F5FF',
          100: '#F3EDFF',
          200: '#EDE3FF',
          300: '#D8C5FD',
          400: '#A78BFA',
          500: '#7C3AED',
          600: '#6D28D9',
          700: '#5B21B6',
          800: '#4C1D95',
          900: '#2E1065',
        },
        // Secondary accent (premium upgrades and special calls to action)
        accent: {
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
        },
        navy: {
          900: '#0F102A',
          800: '#191638',
        },
        sidebar: '#0F102A',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(76 29 149 / 0.04), 0 8px 24px -10px rgb(76 29 149 / 0.14)',
        'card-hover': '0 2px 4px 0 rgb(76 29 149 / 0.05), 0 18px 36px -12px rgb(76 29 149 / 0.24)',
        'glow-sm': '0 2px 8px -2px rgb(124 58 237 / 0.5)',
        glow: '0 8px 24px -6px rgb(124 58 237 / 0.55)',
        'glow-orange': '0 8px 20px -6px rgb(249 115 22 / 0.55)',
      },
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease both',
        'slide-up': 'slideUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-in': 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        float: 'float 4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        popIn:   { from: { opacity: 0, transform: 'scale(0.6)' }, to: { opacity: 1, transform: 'scale(1)' } },
        scaleIn: { from: { opacity: 0, transform: 'scale(0.96)' }, to: { opacity: 1, transform: 'scale(1)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        float:   { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
      },
    },
  },
  plugins: [],
};