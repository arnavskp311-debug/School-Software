/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#DA291C',
          redHover: '#B82015',
          yellow: '#FFC72C',
          orange: '#FF6B00',
          dark: '#1A1A1A',
          cream: '#FFFDF9',
          card: '#FFFFFF',
          veg: '#15803D',
          nonveg: '#DC2626',
        },
      },
      fontFamily: {
        display: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        chunky: '0 5px 0 rgba(0, 0, 0, 0.9)',
        'chunky-sm': '0 3px 0 rgba(0, 0, 0, 0.9)',
        'chunky-red': '0 5px 0 #9E1A11',
        'chunky-yellow': '0 5px 0 #D49E00',
        tactile: '0 12px 30px -8px rgba(218, 41, 28, 0.18)',
      },
      borderRadius: {
        '2.5xl': '1.35rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};
