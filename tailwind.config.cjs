/**** Tailwind config for DigiHunt Racing Dashboard ****/
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'Rajdhani', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        dh: {
          bg: '#0B0B0C',
          card: '#1C1C1E',
          // F1-inspired: Ferrari red + warm orange accent
          primary: '#DC0000',
          secondary: '#FF6B00',
        },
      },
      boxShadow: {
        neon: '0 0 10px rgba(220, 0, 0, 0.75), 0 0 20px rgba(255, 107, 0, 0.35)',
        card: '0 8px 20px rgba(0,0,0,0.35)',
      },
      keyframes: {
        fireFlicker: {
          '0%, 100%': { filter: 'drop-shadow(0 0 6px rgba(220,0,0,0.7))' },
          '50%': { filter: 'drop-shadow(0 0 12px rgba(255,107,0,0.95))' },
        },
        floatParticle: {
          '0%': { transform: 'translateY(0) translateX(0)' },
          '50%': { transform: 'translateY(-10px) translateX(4px)' },
          '100%': { transform: 'translateY(0) translateX(0)' },
        },
      },
      animation: {
        fire: 'fireFlicker 2s ease-in-out infinite',
        particle: 'floatParticle 6s ease-in-out infinite',
      },
      backgroundImage: {
        racingGrid:
          'linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(0deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '40px 40px',
      },
    },
  },
  plugins: [],
};
