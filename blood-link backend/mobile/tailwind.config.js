/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#B3202E",
        "primary-dark": "#8F1824",
        surface: "#F9F4F2",
        soft: "#F1E4E2",
        line: "#D9CFCC",
        ink: "#1F1A19",
        muted: "#6B6260",
        danger: "#C62828",
      },
    },
  },
  plugins: [],
};
