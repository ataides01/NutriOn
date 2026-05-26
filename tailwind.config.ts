import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17211b",
        leaf: "#2d7c4f",
        mint: "#d9f0df",
        clay: "#b85b35",
        oat: "#f6f1e8"
      }
    }
  },
  plugins: []
};

export default config;
