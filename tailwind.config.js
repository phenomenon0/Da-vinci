/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'davinci': ['"IM Fell DW Pica"', 'serif'],
        'hand': ['"Homemade Apple"', 'cursive'],
      },
    },
  },
  plugins: [],
}
