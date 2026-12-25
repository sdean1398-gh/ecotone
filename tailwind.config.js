/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        eco: {
          bg: '#F6F2E8',
          surface: '#FDFBF6',
          border: '#DDD4C1',
          ink: '#232B24',
          muted: '#5C665B',
          primary: '#264B34',
          primarySoft: '#DCE8D0',
          hydro: '#1F7A8C',
          hydroSoft: '#E4F2F5',
          bio: '#3A7D44',
          bioSoft: '#E8F3E8',
          tech: '#C88A24',
          techSoft: '#FBF3E0',
          hazard: '#B45309',
          hazardSoft: '#F3E7D3',
          soil: '#E3D9C4',
          river: '#B8D5DC',
          blight: '#C7C2B8',
          meadow: '#DCE8D0',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        serif: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', '"Book Antiqua"', 'Georgia', '"Liberation Serif"', 'serif'],
      },
    },
  },
  plugins: [],
};
