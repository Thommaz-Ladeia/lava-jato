import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.ts"],
  // No celular, o "hover" ficava preso depois do toque.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        // Paleta do app: vermelho, preto e branco, com cinzas neutros de apoio.
        tinta: "#141414",
        nevoa: "#5C5C5C",
        vermelho: { DEFAULT: "#D0111B", escuro: "#A30D15", claro: "#FDE8E9" },
        cinza: { DEFAULT: "#EDEDEE", escuro: "#DFDFE1" },
        linha: "#DCDCDE",
        fundo: "#F5F5F6",
        // Dinheiro: verde é o que já entrou, âmbar é o que falta. Par conferido para daltonismo.
        pago: { DEFAULT: "#0B8457", claro: "#DDF3E9", escuro: "#07593A" },
        falta: { DEFAULT: "#D98A00", claro: "#FFF0D1", escuro: "#7A4B00" },
      },
      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        placa: ["var(--font-barlow-condensed)", "Arial Narrow", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
