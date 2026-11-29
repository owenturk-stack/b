/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        brand: {
          950: '#0B0F19',
          900: '#101826',
          800: '#172133',
          700: '#22304a',
          accent: 'rgb(var(--brand-accent) / <alpha-value>)',
          violet: 'rgb(var(--brand-violet) / <alpha-value>)'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.08), 0 24px 80px rgba(91,140,255,0.18)',
        panel: '0 24px 60px rgba(5, 10, 22, 0.45)'
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)'
      }
    }
  },
  plugins: []
};