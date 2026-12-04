/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Tajawal", "Inter", "system-ui", "sans-serif"] },
      colors: {
        legacy: {
          dark: "#0a0a0f",
          panel: "#12121a",
          line: "#2a2a35",
          gold: "#d4af37",
          goldsoft: "#c9a933",
          fg: "#e8e6e3",
          muted: "#9a9aab",
        },
      },
    },
  },
  plugins: [],
};
