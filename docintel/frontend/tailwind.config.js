/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#f8f8f6',
          100: '#f1f1ed',
        },
        ink: {
          50: '#f5f6f7',
          100: '#e8e9ec',
          200: '#cdd0d6',
          300: '#a6abb5',
          400: '#787f8c',
          500: '#5b6270',
          600: '#454b57',
          700: '#383d47',
          800: '#2a2e36',
          900: '#1c1f25',
          950: '#101216',
        },
        brand: {
          50: '#eef0ff',
          100: '#e0e3ff',
          200: '#c5cafe',
          300: '#a3a9fc',
          400: '#8186f8',
          500: '#635bef', // primary indigo
          600: '#5245db',
          700: '#4536ba',
          800: '#392e97',
          900: '#312a79',
        },
        highlight: {
          200: '#fdf0a8',
          300: '#fbe27a',
          400: '#f6cf3e',
        },
      },
      fontFamily: {
        display: ['"Source Serif 4"', 'serif'],
        sans: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
