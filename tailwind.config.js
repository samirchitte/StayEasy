/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./views/**/*.{html,ejs}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#FF385C", dark: "#E31C5F", soft: "#FFF1F3" },
        ink: "#222222",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 6px 24px rgba(0,0,0,0.08)",
        pop: "0 10px 40px rgba(0,0,0,0.14)",
      },
    },
  },
  plugins: [],
};
