/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#09090b",
        panel: "#141418",
        chrome: "#101014",
        field: "#1c1c24",
        line: "#303039",
        accent: "#b7a0fa",
        "accent-hover": "#cbb9ff",
        "on-accent": "#201532",
        text: "#f4f3f8",
        muted: "#a1a1ae",
        button: "#23232b",
        hover: "#30303b",
        selected: "#302742",
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
    },
  },
  plugins: [],
};
