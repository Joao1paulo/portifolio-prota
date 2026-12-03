import Image from "next/image";
import type { CSSProperties } from "react";

/**
 * Parcerias.tsx
 * Seção "Quem confia?" — título em papel de caderno rasgado (com fita) e
 * carrossel infinito de logos em duas linhas sobre uma faixa de papel pautado.
 * As logos perdem opacidade conforme se afastam do centro (máscara de gradiente).
 *
 * Ajuste aqui:
 *  - LOGOS: caminhos dos arquivos (public/...)
 *  - ITEMS_PER_SET: nº de logos por ciclo (precisa cobrir a largura da tela)
 *  - TITLE_FONT / SERIF_FONT: fontes do design system
 */

type Logo = { name: string; src: string; width: number; height: number };

const LOGOS: Logo[] = [
  { name: "Bico Doce", src: "/bico-doce.svg", width: 180, height: 72 },
  { name: "FBW Academia", src: "/fbw.svg", width: 180, height: 72 },
  { name: "Dra. Heloísa Cantuária", src: "/heloisa.svg", width: 180, height: 72 },
];

const ITEMS_PER_SET = 9;

const TITLE_FONT = "font-[family-name:var(--font-nura,Nura,sans-serif)]";
const SERIF_FONT = "font-[family-name:var(--font-serif,Georgia,'Times New Roman',serif)]";

const NAVY = "#002147";
const AMBER = "#D78521";

/** Repete a lista até ter `size` itens, com deslocamento para variar a ordem entre linhas. */
function buildSet(offset: number, size = ITEMS_PER_SET): Logo[] {
  return Array.from({ length: size }, (_, i) => LOGOS[(i + offset) % LOGOS.length]);
}

/* ------------------------------------------------------------------ */
/* Papel rasgado orgânico                                             */
/* Bordas geradas com PRNG com semente (mesmo resultado no servidor e  */
/* no cliente). Passos irregulares + ondulação suave + rasgos fundos   */
/* ocasionais, em px, para a espessura do rasgo não depender da altura.*/
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = { t: number; d: number };

function edge(rand: () => number, n: number, amp: number): Pt[] {
  const steps = Array.from({ length: n }, () => 0.35 + rand() * 1.3);
  const total = steps.reduce((a, b) => a + b, 0);
  const phase = rand() * Math.PI * 2;
  const freq = 5 + rand() * 6;
  let acc = 0;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    if (i > 0) acc += steps[i - 1];
    const t = acc / total;
    const wave = (Math.sin(t * freq + phase) * 0.5 + 0.5) * amp * 0.45;
    const jitter = rand() * amp * 0.5;
    const tear = rand() < 0.08 ? amp * 0.45 : 0;
    pts.push({ t, d: wave + jitter + tear });
  }
  return pts;
}

type TornOptions = { seed: number; amp: number; nx: number; ny?: number; allSides?: boolean };

function tornPolygon({ seed, amp, nx, ny = 0, allSides = false }: TornOptions) {
  const rand = mulberry32(seed);
  const pct = (t: number) => `${(t * 100).toFixed(2)}%`;
  const px = (d: number) => `${d.toFixed(1)}px`;
  const fromEnd = (d: number) => `calc(100% - ${px(d)})`;

  const top = edge(rand, nx, amp);
  const bottom = edge(rand, nx, amp);

  const points: string[] = [];
  top.forEach((p) => points.push(`${pct(p.t)} ${px(p.d)}`));

  if (allSides) {
    const right = edge(rand, ny, amp);
    const left = edge(rand, ny, amp);
    right.forEach((p) => points.push(`${fromEnd(p.d)} ${pct(p.t)}`));
    [...bottom].reverse().forEach((p) => points.push(`${pct(p.t)} ${fromEnd(p.d)}`));
    [...left].reverse().forEach((p) => points.push(`${px(p.d)} ${pct(p.t)}`));
  } else {
    [...bottom].reverse().forEach((p) => points.push(`${pct(p.t)} ${fromEnd(p.d)}`));
  }

  return `polygon(${points.join(", ")})`;
}

const bandFront = tornPolygon({ seed: 11, amp: 18, nx: 110 });
const bandBack = tornPolygon({ seed: 29, amp: 22, nx: 90 });
const cardFront = tornPolygon({ seed: 7, amp: 11, nx: 46, ny: 16, allSides: true });
const cardBack = tornPolygon({ seed: 41, amp: 14, nx: 40, ny: 14, allSides: true });

/* ---------- Textura de papel pautado (caderno) ---------- */

const noiseSvg = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>" +
    "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/>" +
    "<feColorMatrix values='0 0 0 0 .35  0 0 0 0 .4  0 0 0 0 .5  0 0 0 .55 0'/></filter>" +
    "<rect width='100%' height='100%' filter='url(#n)' opacity='.3'/></svg>",
);

function notebookPaper(lineGap: number): CSSProperties {
  const line = "rgba(58, 110, 200, 0.2)";
  return {
    backgroundImage: [
      `url("data:image/svg+xml,${noiseSvg}")`,
      `repeating-linear-gradient(to bottom, transparent 0, transparent ${lineGap - 1}px, ${line} ${lineGap - 1}px, ${line} ${lineGap}px)`,
      "linear-gradient(to bottom, #FFFFFF, #F4F6FA)",
    ].join(", "),
    backgroundSize: "160px 160px, auto, auto",
  };
}

/* Opacidade máxima no centro, desaparecendo nas bordas */
const centerFade =
  "linear-gradient(to right, transparent 0%, rgba(0,0,0,.35) 15%, #000 38%, #000 62%, rgba(0,0,0,.35) 85%, transparent 100%)";

/* ---------- Carrossel ---------- */

type RowProps = {
  logos: Logo[];
  direction: "left" | "right";
  duration: number;
};

function MarqueeRow({ logos, direction, duration }: RowProps) {
  const renderSet = (hidden: boolean) =>
    logos.map((logo, i) => (
      <li
        key={`${hidden ? "b" : "a"}-${logo.name}-${i}`}
        aria-hidden={hidden || undefined}
        className="flex h-16 w-40 shrink-0 items-center justify-center px-6 md:h-20 md:w-56 md:px-10"
      >
        <Image
          src={logo.src}
          alt={hidden ? "" : logo.name}
          width={logo.width}
          height={logo.height}
          unoptimized
          draggable={false}
          className="h-full w-auto max-w-full object-contain opacity-80 grayscale transition duration-500 hover:opacity-100 hover:grayscale-0"
        />
      </li>
    ));

  return (
    <div className="overflow-hidden" style={{ maskImage: centerFade, WebkitMaskImage: centerFade }}>
      <ul
        className={`parcerias-track flex w-max ${
          direction === "left" ? "parcerias-left" : "parcerias-right"
        }`}
        style={{ animationDuration: `${duration}s` }}
      >
        {renderSet(false)}
        {renderSet(true)}
      </ul>
    </div>
  );
}

/* ---------- Detalhes do título ---------- */

function Tape() {
  return (
    <div
      aria-hidden
      className="absolute -top-5 left-1/2 h-9 w-24 -translate-x-1/2 -rotate-2 shadow-[0_4px_8px_-2px_rgba(0,20,60,0.35)] md:w-28"
      style={{
        background: `linear-gradient(135deg, ${AMBER}E6 0%, #C47A1C 55%, ${AMBER}D9 100%)`,
        clipPath:
          "polygon(0 0, 100% 0, 97% 20%, 100% 40%, 96% 60%, 100% 80%, 98% 100%, 0 100%, 3% 80%, 0 60%, 4% 40%, 0 20%)",
      }}
    />
  );
}

function Underline() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 16"
      preserveAspectRatio="none"
      className="absolute -bottom-3 left-0 h-3 w-full md:-bottom-4 md:h-4"
    >
      <path
        d="M2 11 C 60 4, 120 13, 180 8 S 270 5, 298 9"
        fill="none"
        stroke={AMBER}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Parcerias() {
  return (
    <section
      id="parceiras"
      aria-labelledby="parcerias-titulo"
      className="relative overflow-hidden bg-gradient-to-b from-[#0050AD] to-[#002147] pb-28 pt-24 md:pb-36 md:pt-28"
    >
      {/* textura de pontos sutil, igual às outras seções */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Título em papel de caderno rasgado */}
      <div className="relative mx-auto flex max-w-6xl justify-center px-6">
        <div className="relative -rotate-1">
          <Tape />

          <div style={{ filter: "drop-shadow(0 14px 22px rgba(0, 16, 48, 0.4))" }}>
            <div className="relative">
              {/* borda rasgada: fibras mais claras aparecendo atrás */}
              <div
                aria-hidden
                className="absolute -inset-[3px] bg-[#E3E8F1]"
                style={{ clipPath: cardBack }}
              />
              <div
                className="relative px-12 pb-10 pt-8 md:px-20 md:pb-12 md:pt-10"
                style={{ ...notebookPaper(28), clipPath: cardFront }}
              >
                {/* margem vermelha do caderno */}
                <div
                  aria-hidden
                  className="absolute inset-y-0 left-7 w-px bg-red-400/45 md:left-10"
                />

                <p
                  className={`${SERIF_FONT} text-sm italic text-[#1F5FBF] md:text-base`}
                >
                  Marcas que assumiram o protagonismo com a gente
                </p>

                <h2
                  id="parcerias-titulo"
                  className="mt-2 flex items-baseline gap-3 leading-none md:gap-5"
                  style={{ color: NAVY }}
                >
                  <span
                    className={`${TITLE_FONT} text-5xl font-extrabold lowercase tracking-tight md:text-7xl`}
                  >
                    Quem
                  </span>
                  <span
                    className={`${SERIF_FONT} relative text-5xl font-normal italic md:text-7xl`}
                  >
                    confia?
                    <Underline />
                  </span>
                </h2>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Faixa de papel pautado rasgado */}
      <div className="relative -mx-[2%] mt-16 w-[104%] -rotate-[0.5deg] md:mt-24">
        <div style={{ filter: "drop-shadow(0 22px 30px rgba(0, 16, 48, 0.45))" }}>
          <div className="relative">
            {/* fibras do rasgo, atrás da folha */}
            <div
              aria-hidden
              className="absolute -inset-y-[4px] inset-x-0 bg-[#E3E8F1]"
              style={{ clipPath: bandBack }}
            />
            <div
              className="relative flex flex-col gap-3 py-16 md:gap-5 md:py-20"
              style={{ ...notebookPaper(32), clipPath: bandFront }}
            >
              {/* margem vermelha do caderno */}
              <div
                aria-hidden
                className="absolute inset-y-0 left-[calc(2%+28px)] w-px bg-red-400/40 md:left-[calc(2%+72px)]"
              />
              <MarqueeRow logos={buildSet(0)} direction="left" duration={45} />
              <MarqueeRow logos={buildSet(1)} direction="right" duration={55} />
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .parcerias-track { will-change: transform; animation-timing-function: linear; animation-iteration-count: infinite; }
        .parcerias-left  { animation-name: parcerias-left; }
        .parcerias-right { animation-name: parcerias-right; }
        @keyframes parcerias-left  { from { transform: translateX(0); }    to { transform: translateX(-50%); } }
        @keyframes parcerias-right { from { transform: translateX(-50%); } to { transform: translateX(0); } }
        @media (prefers-reduced-motion: reduce) {
          .parcerias-track { animation: none; }
        }
      `}</style>
    </section>
  );
}