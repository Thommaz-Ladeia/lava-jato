import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.ts"],
  theme: {
    extend: {
      colors: {
        tinta: "#10254A",
        nevoa: "#51648A",
        azul: { DEFAULT: "#0B4FD8", escuro: "#083CA6" },
        agua: { DEFAULT: "#DDEFFB", claro: "#F1F8FD" },
        amarelo: { DEFAULT: "#FFC61A", escuro: "#F2B500" },
        perigo: "#B8232F",
      },
      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        placa: ["var(--font-barlow-condensed)", "Arial Narrow", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
