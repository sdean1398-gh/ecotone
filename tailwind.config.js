/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        eco: {
          bg: '#f3f6f4',
          surface: '#ffffff',
          primary: '#14532d',
          primarySoft: '#dcfce7',
          hydro: '#0369a1',
          hydroSoft: '#e0f2fe',
          tech: '#334155',
          techSoft: '#f1f5f9',
          hazard: '#b45309',
          hazardSoft: '#fef3c7',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
