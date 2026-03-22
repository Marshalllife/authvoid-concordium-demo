import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        auth: {
          primary: "#2a5298",
          "primary-dark": "#1e3c72",
          accent: "#00E5FF",
          "accent-soft": "#4ECDC4",
          dark: "#2D3748",
          light: "#EDF2F7",
          "off-white": "#F8FAFC",
        },
        void: {
          bg: "#0f172a",
          card: "rgba(30, 60, 114, 0.3)",
          border: "rgba(0, 229, 255, 0.2)",
        },
      },
      backgroundImage: {
        "auth-gradient": "linear-gradient(to right, #1e3c72, #2a5298, #1e3c72)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "fade-in": "fade-in 0.5s ease-out",
        "slide-up": "slide-up 0.4s ease-out",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 5px rgba(0, 229, 255, 0.3)" },
          "50%": { boxShadow: "0 0 20px rgba(0, 229, 255, 0.6)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
