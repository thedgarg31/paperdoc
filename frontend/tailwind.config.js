/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#1e293b", light: "#334155" },
        accent: { DEFAULT: "#0d9488", light: "#14b8a6" },
      },
    },
  },
  plugins: [],
};
