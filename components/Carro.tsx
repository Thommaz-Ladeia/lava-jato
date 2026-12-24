import type { Porte } from "@/lib/types";

const DESENHO: Record<Porte, { corpo: string; vidros: string[]; roda: number; rodas: [number, number] }> = {
  hatch: {
    corpo: "M44 144 Q36 144 36 134 L38 108 Q40 92 62 88 L112 81 L150 48 Q158 42 172 42 L268 42 Q288 42 302 58 L328 86 Q346 94 348 112 L350 134 Q350 144 342 144 Z",
    vidros: ["M130 80 L160 54 L204 54 L204 80 Z", "M214 54 L266 54 Q279 54 287 64 L299 80 L214 80 Z"],
    roda: 25,
    rodas: [96, 290],
  },
  sedan: {
    corpo: "M28 144 Q20 144 20 134 L20 110 Q22 95 46 91 L108 83 L150 50 Q158 44 172 44 L238 44 Q253 44 264 52 L304 82 L360 87 Q378 91 380 108 L380 134 Q380 144 372 144 Z",
    vidros: ["M126 82 L159 56 L200 56 L200 82 Z", "M210 56 L237 56 Q249 56 257 62 L284 82 L210 82 Z"],
    roda: 25,
    rodas: [86, 312],
  },
  suv: {
    corpo: "M34 140 Q26 140 26 130 L26 96 Q28 79 50 75 L104 68 L138 30 Q144 23 158 23 L316 23 Q333 23 340 38 L356 74 Q363 84 363 98 L363 130 Q363 140 355 140 Z",
    vidros: ["M121 68 L149 36 L198 36 L198 68 Z", "M208 36 L264 36 L264 68 L208 68 Z", "M274 36 L314 36 Q323 36 327 44 L337 68 L274 68 Z"],
    roda: 30,
    rodas: [92, 300],
  },
};

// x, y, raio
const ESPUMA = [
  [186, 34, 15], [208, 27, 19], [232, 34, 14], [70, 80, 12], [88, 74, 9],
  [164, 100, 10], [178, 108, 14], [250, 104, 12], [266, 112, 9],
];
const BRILHO = [[70, 62, 1], [226, 14, 1.3], [336, 58, 1], [180, 108, 0.8]];

/** Ilustração que acompanha as escolhas do cliente: muda com o porte e com o serviço. */
export default function Carro({ porte, servico, className }: { porte: Porte; servico?: string; className?: string }) {
  const d = DESENHO[porte];
  const bolhas = servico === "simples" ? 5 : servico === "completa" || servico === "higienizacao" ? 9 : 0;
  return (
    <svg viewBox="0 0 400 180" className={className} aria-hidden="true">
      <ellipse cx="200" cy="169" rx="180" ry="7" fill="#2E2E2E" />
      <path d={d.corpo} fill="#D0111B" />
      <path d="M40 122 H350" stroke="#A30D15" strokeWidth="3" />
      {d.vidros.map((v) => (
        <path key={v} d={v} fill={servico === "higienizacao" ? "#FFFFFF" : "#E6E6E6"} />
      ))}
      <path d="M216 94 h18" stroke="#141414" strokeWidth="4" strokeLinecap="round" />
      {d.rodas.map((x) => (
        <g key={x}>
          <circle cx={x} cy={168 - d.roda} r={d.roda} fill="#3D3D3D" />
          <circle cx={x} cy={168 - d.roda} r={d.roda * 0.5} fill="#E6E6E6" />
        </g>
      ))}
      <g key={servico}>
        {ESPUMA.slice(0, bolhas).map(([x, y, r], i) => (
          <circle key={i} className="bolha" style={{ animationDelay: `${i * 35}ms` }} cx={x} cy={y} r={r} fill="#fff" stroke="#CFCFCF" strokeWidth="2" />
        ))}
        {servico === "polimento" &&
          BRILHO.map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path className="bolha" style={{ animationDelay: `${i * 70}ms` }} d="M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14Z" fill="#fff" />
            </g>
          ))}
      </g>
    </svg>
  );
}
