/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          DEFAULT: "#0f172a",
          light: "#1e293b",
          muted: "#334155",
        },
        accent: {
          DEFAULT: "#0d9488",
          dark: "#0f766e",
          light: "#14b8a6",
          muted: "#ccfbf1",
        },
        surface: {
          DEFAULT: "#f8fafc",
          card: "#ffffff",
        },
        border: "#e2e8f0",
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(0,0,0,.06), 0 1px 2px -1px rgba(0,0,0,.06)",
        "card-hover": "0 4px 12px 0 rgba(0,0,0,.08)",
        glow: "0 0 20px rgba(13,148,136,.25)",
      },
      animation: {
        "spin-slow": "spin 3s linear infinite",
        "pulse-soft": "pulse 2s cubic-bezier(0.4,0,0.6,1) infinite",
      },
    },
  },
  plugins: [],
};
