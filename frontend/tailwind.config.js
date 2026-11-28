/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Humanized School ERP Color Palette ────────────────────────────
        // Primary: deep navy
        navy: {
          50:  "#EEF2F9",
          100: "#D6E0F0",
          200: "#ADC1E1",
          300: "#84A2D2",
          400: "#5B83C3",
          500: "#3264B4",
          600: "#284FA0", // primary action
          700: "#1E3C8C",
          800: "#142978",
          900: "#0F2060", // darkest
        },
        // Surface: warm paper / slate
        surface: {
          DEFAULT: "#F8F7F4", // warm paper white
          50:  "#FDFCFA",
          100: "#F8F7F4",
          200: "#EEF0F3", // light slate
          300: "#E2E5EA",
          400: "#C8CDD6",
        },
        // Accent: calm teal
        teal: {
          400: "#2DB6B0",
          500: "#209E98",
          600: "#138880",
        },
        // Status
        success: "#166534",
        warning: "#854D0E",
        danger:  "#991B1B",
        info:    "#1E40AF",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
}
