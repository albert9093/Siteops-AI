/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Construction-copilot light theme: brown + white + green
        cream: {
          50: '#FDFCF8',
          100: '#F7F4EC',
          200: '#EFE9DC',
        },
        brown: {
          50: '#F5EFE6',
          100: '#E8DBC4',
          200: '#CFB78F',
          300: '#B5935F',
          400: '#9A7742',
          500: '#7C5E32',
          600: '#5E4527',
          700: '#43321C',
          800: '#2A1F11',
        },
        moss: {
          50: '#F0F5EC',
          100: '#DCE8D2',
          200: '#B8D0A6',
          300: '#8FB574',
          400: '#6E9951',
          500: '#557D3D',
          600: '#426130',
          700: '#324825',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['"Fraunces"', '"Georgia"', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(67,50,28,0.05), 0 4px 18px rgba(67,50,28,0.06)',
        lift: '0 4px 10px rgba(67,50,28,0.08), 0 18px 40px rgba(67,50,28,0.10)',
      },
    },
  },
  plugins: [],
};
