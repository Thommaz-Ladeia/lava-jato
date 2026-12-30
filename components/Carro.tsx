import type { Porte } from "@/lib/types";

const DESENHO: Record<Exclude<Porte, "moto">, { corpo: string; vidros: string[]; roda: number; rodas: [number, number] }> = {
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
// Na moto, a espuma e o brilho ficam no tanque, no banco e na rabeta.
const ESPUMA_MOTO = [
  [196, 50, 13], [214, 44, 17], [234, 52, 12], [120, 72, 11], [136, 66, 8],
  [180, 104, 10], [194, 112, 13], [226, 104, 9], [152, 78, 8],
];
const BRILHO_MOTO = [[112, 52, 0.9], [206, 34, 1.3], [300, 66, 1], [186, 92, 0.7]];

function Moto() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[104, 296].map((x) => (
        <g key={x} fill="none">
          <circle cx={x} cy="132" r="30" stroke="#3D3D3D" strokeWidth="13" />
          <circle cx={x} cy="132" r="20" stroke="#BDBDBD" strokeWidth="3" />
          <circle cx={x} cy="132" r="6" fill="#BDBDBD" />
        </g>
      ))}
      <path d="M104 132 L190 126" stroke="#8A8A8A" strokeWidth="9" />
      <path d="M172 94 H232 L224 134 Q222 140 214 140 H184 Q176 140 175 132 Z" fill="#5C5C5C" />
      <path d="M180 108 H226 M181 118 H224" stroke="#8A8A8A" strokeWidth="3" />
      <path d="M206 138 L112 146" stroke="#BDBDBD" strokeWidth="9" />
      <path d="M296 132 L254 52" stroke="#BDBDBD" strokeWidth="8" />
      <path d="M256 54 L240 36 L224 38" stroke="#8A8A8A" strokeWidth="6" fill="none" />
      <path d="M262 52 Q284 54 284 68 Q282 80 268 80 Z" fill="#E6E6E6" stroke="#8A8A8A" strokeWidth="2" />
      <path d="M78 70 L104 78 L180 88 L238 92 L228 106 L168 104 Q124 102 104 92 Z" fill="#D0111B" />
      <path d="M92 68 Q104 60 122 66 L184 74 L188 90 L120 86 Q98 82 92 68 Z" fill="#3D3D3D" />
      <path d="M176 88 Q180 54 214 52 Q242 50 252 66 Q256 84 240 94 Z" fill="#D0111B" />
      <path d="M192 78 Q212 70 240 72" stroke="#A30D15" strokeWidth="3" fill="none" />
      <path d="M262 102 Q288 84 318 98" stroke="#D0111B" strokeWidth="8" fill="none" />
    </g>
  );
}

/** Desenho pequeno do veículo, para cartões e botões. */
export function MiniVeiculo({ porte, className }: { porte: Porte; className?: string }) {
  return <Carro porte={porte} mini className={className} />;
}

/** Ilustração que acompanha as escolhas do cliente: muda com o porte e com o serviço. */
export default function Carro({ porte, servico, className, mini }: { porte: Porte; servico?: string; className?: string; mini?: boolean }) {
  const moto = porte === "moto";
  const d = moto ? null : (DESENHO[porte] ?? DESENHO.hatch);
  const espuma = moto ? ESPUMA_MOTO : ESPUMA;
  const brilho = moto ? BRILHO_MOTO : BRILHO;
  const bolhas = servico === "simples" ? 5 : servico === "completa" || servico === "higienizacao" ? 9 : 0;
  return (
    <svg viewBox={mini ? "10 14 380 160" : "0 0 400 180"} className={className} aria-hidden="true">
      {!mini && <ellipse cx="200" cy="169" rx="180" ry="7" fill="#2E2E2E" />}
      {moto && <Moto />}
      {d && <>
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
      </>}
      <g key={servico}>
        {espuma.slice(0, bolhas).map(([x, y, r], i) => (
          <circle key={i} className="bolha" style={{ animationDelay: `${i * 35}ms` }} cx={x} cy={y} r={r} fill="#fff" stroke="#CFCFCF" strokeWidth="2" />
        ))}
        {servico === "polimento" &&
          brilho.map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path className="bolha" style={{ animationDelay: `${i * 70}ms` }} d="M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14Z" fill="#fff" />
            </g>
          ))}
      </g>
    </svg>
  );
}
