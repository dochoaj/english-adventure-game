/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#7dd3fc",
        secondary: "#a7f3d0",
      },
    },
  },
  plugins: [],
};
