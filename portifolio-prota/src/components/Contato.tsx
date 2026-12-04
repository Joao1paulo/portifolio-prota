"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

/**
 * Contato.tsx
 * Seção final de CTA: "Sua marca merece sair dos bastidores. Pronto para assumir o
 * PROTAGONISMO?" em papel rasgado laranja, dois botões (WhatsApp / Instagram),
 * stickers com flutuação + parallax do mouse e pedaços de papel rasgado em
 * diagonal (≈ 40°, como na referência) nos cantos inferiores, por cima dos stickers. Letras do título sobem
 * em cascata quando a seção entra na tela; no hover do título as letras fazem uma
 * onda, o papel inclina e um brilho passa por cima.
 *
 * Ajuste aqui:
 *  - WHATSAPP_NUMBER / WHATSAPP_MESSAGE / INSTAGRAM_URL
 *  - CONDENSED_FONT / BODY_FONT: fontes do design system
 *  - caminhos dos stickers (public/stickers/...)
 *  - CORNER_ANGLE e as classes -left/-right do CornerPaper (quanto o papel
 *    fica empurrado para fora da seção)
 */

const WHATSAPP_NUMBER = "5513996508185";
const WHATSAPP_MESSAGE = "Olá! Vim pelo site da Prota e quero assumir o protagonismo da minha marca.";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
const INSTAGRAM_URL = "https://www.instagram.com/prota.agencia/";

const CONDENSED_FONT = "font-[family-name:var(--font-anton,Anton,Impact,'Arial_Narrow',sans-serif)]";
const BODY_FONT = "font-[family-name:var(--font-poppins,Poppins,sans-serif)]";

const NAVY = "#002147";
const ORANGE = "#FF8F14";

const TITLE = "PROTAGONISMO?";

/* ------------------------------------------------------------------ */
/* Papel rasgado orgânico (bordas geradas com PRNG com semente)       */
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

function tornPolygon(seed: number, amp: number, nx: number, ny: number) {
  const rand = mulberry32(seed);
  const pct = (t: number) => `${(t * 100).toFixed(2)}%`;
  const px = (d: number) => `${d.toFixed(1)}px`;
  const fromEnd = (d: number) => `calc(100% - ${px(d)})`;

  const top = edge(rand, nx, amp);
  const bottom = edge(rand, nx, amp);
  const right = edge(rand, ny, amp);
  const left = edge(rand, ny, amp);

  const points: string[] = [];
  top.forEach((p) => points.push(`${pct(p.t)} ${px(p.d)}`));
  right.forEach((p) => points.push(`${fromEnd(p.d)} ${pct(p.t)}`));
  [...bottom].reverse().forEach((p) => points.push(`${pct(p.t)} ${fromEnd(p.d)}`));
  [...left].reverse().forEach((p) => points.push(`${px(p.d)} ${pct(p.t)}`));
  return `polygon(${points.join(", ")})`;
}

const orangeFront = tornPolygon(3, 9, 70, 12);
const orangeBack = tornPolygon(13, 16, 55, 14);
const cornerLeftFront = tornPolygon(5, 14, 30, 18);
const cornerLeftUnder = tornPolygon(17, 18, 26, 16);
const cornerRightFront = tornPolygon(23, 14, 30, 18);
const cornerRightUnder = tornPolygon(31, 18, 26, 16);

/* Papel pautado + grão */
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
      "linear-gradient(to bottom, #FFFFFF, #F1F4F9)",
    ].join(", "),
    backgroundSize: "160px 160px, auto, auto",
  };
}

/* ------------------------------------------------------------------ */
/* Peças menores                                                      */
/* ------------------------------------------------------------------ */

type StickerProps = {
  src: string;
  width: number;
  height: number;
  /** posição e tamanho (classes do Tailwind) */
  className: string;
  /** rotação fixa do sticker */
  rotate: string;
  /** intensidade do parallax (px); negativo inverte o sentido */
  depth: number;
  /** duração da flutuação (s) */
  float: number;
  delay: number;
  inView: boolean;
};

function Sticker({ src, width, height, className, rotate, depth, float, delay, inView }: StickerProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute z-10 ${className}`}
      style={{
        transform: `translate3d(calc(var(--mx, 0) * ${depth}px), calc(var(--my, 0) * ${depth}px), 0)`,
        transition: "transform 0.25s ease-out",
      }}
    >
      <div
        className={`${rotate} transition-all duration-700 ease-out motion-reduce:transition-none ${
          inView ? "scale-100 opacity-100" : "scale-50 opacity-0"
        }`}
        style={{ transitionDelay: `${delay}ms` }}
      >
        <div className="contato-float" style={{ animationDuration: `${float}s` }}>
          <Image
            src={src}
            alt=""
            width={width}
            height={height}
            draggable={false}
            className="h-auto w-full drop-shadow-[0_14px_18px_rgba(0,12,40,0.45)]"
          />
        </div>
      </div>
    </div>
  );
}

function Tape({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`absolute z-10 h-8 w-24 shadow-[0_4px_8px_-2px_rgba(0,20,60,0.35)] md:h-10 md:w-32 ${className}`}
      style={{
        background: "linear-gradient(135deg, rgba(247,190,92,0.92) 0%, rgba(226,157,52,0.9) 55%, rgba(247,190,92,0.88) 100%)",
        clipPath:
          "polygon(0 0, 100% 0, 97% 20%, 100% 40%, 96% 60%, 100% 80%, 98% 100%, 0 100%, 3% 80%, 0 60%, 4% 40%, 0 20%)",
      }}
    />
  );
}

function Sparks() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 80 80"
      className="contato-spark pointer-events-none absolute -right-6 -top-10 h-14 w-14 md:-right-14 md:-top-14 md:h-20 md:w-20"
    >
      <g stroke={ORANGE} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M10 40 L30 10" />
        <path d="M32 58 L62 34" />
        <path d="M44 74 L76 68" />
      </g>
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0 md:h-8 md:w-8" fill="none" aria-hidden>
      <path
        d="M16 4C9.4 4 4 9.3 4 15.8c0 2.2.6 4.2 1.7 6L4.4 28l6.4-1.7c1.7.9 3.5 1.4 5.2 1.4 6.6 0 12-5.3 12-11.8C28 9.3 22.6 4 16 4Z"
        stroke={NAVY}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 10.8c.3-.5.6-.5 1-.5l.7 1.8c.1.3 0 .5-.2.7l-.6.7c.8 1.6 2.1 2.8 3.8 3.5l.8-.9c.2-.2.4-.3.7-.2l1.8.9c.2.1.3.5.2.8-.3 1-1.3 1.7-2.3 1.6-3.8-.5-7-3.6-7.4-7.4-.1-.4.1-.8.3-1Z"
        fill={NAVY}
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white md:h-10 md:w-10">
      <svg viewBox="0 0 24 24" className="h-6 w-6 md:h-7 md:w-7" fill="none" stroke={NAVY} strokeWidth="2" aria-hidden>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill={NAVY} stroke="none" />
      </svg>
    </span>
  );
}

/**
 * Pedaço de papel pautado rasgado em forma de "triângulo" no cantinho inferior.
 * A borda rasgada desce em direção ao centro com CORNER_ANGLE (≈ 40°, medido na
 * imagem de referência). O retângulo gira em torno de um ponto de pivô.
 *
 * O pivô fica FORA da seção (-left / -right), então o canto do papel, as bordas
 * laterais e a quina do retângulo ficam todos escondidos pelo overflow-hidden:
 * só aparece a diagonal rasgada atravessando o canto. Para empurrar mais para
 * fora, aumente o valor negativo de -left/-right; para mostrar mais papel,
 * diminua-o (ou aumente a altura h-[...vw] do wrapper).
 */
const CORNER_ANGLE = 40;

function CornerPaper({ side, inView }: { side: "left" | "right"; inView: boolean }) {
  const isLeft = side === "left";
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute bottom-0 z-[15] h-[22vw] w-px transition-all duration-1000 ease-out motion-reduce:transition-none md:h-[11vw] ${
        isLeft ? "-left-[8vw] md:-left-[4vw]" : "-right-[8vw] md:-right-[4vw]"
      } ${inView ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"}`}
      style={{
        transitionDelay: "800ms",
        filter: "drop-shadow(0 -6px 16px rgba(0, 12, 40, 0.45))",
      }}
    >
      <div
        className={`absolute top-0 h-[40vw] w-[40vw] ${isLeft ? "left-0 origin-top-left" : "right-0 origin-top-right"}`}
        style={{ transform: `rotate(${isLeft ? CORNER_ANGLE : -CORNER_ANGLE}deg)` }}
      >
        {/* papel de baixo (cor), ângulo um pouco mais aberto para aparecer acima */}
        <div
          className={`absolute inset-0 ${
            isLeft
              ? "origin-top-left -translate-y-[0.8vw] -rotate-[6deg] bg-[#FF8F14]"
              : "origin-top-right -translate-y-[0.8vw] rotate-[6deg] bg-[#BFD6F5]"
          }`}
          style={{ clipPath: isLeft ? cornerLeftUnder : cornerRightUnder }}
        />
        {/* papel pautado (linhas correm paralelas à borda rasgada) */}
        <div
          className="absolute inset-0"
          style={{ ...notebookPaper(28), clipPath: isLeft ? cornerLeftFront : cornerRightFront }}
        >
          <div className={`absolute inset-y-0 w-px bg-red-400/40 ${isLeft ? "left-[18%]" : "right-[18%]"}`} />
        </div>
        {/* fita atravessando a borda (mais adiante na diagonal, para ficar inteira dentro da seção) */}
        <Tape
          className={`-top-4 ${isLeft ? "left-[9vw] rotate-[78deg]" : "right-[9vw] -rotate-[78deg]"}`}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Seção                                                              */
/* ------------------------------------------------------------------ */

export default function Contato() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  /* entra na tela → dispara as animações */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* parallax do mouse: atualiza variáveis CSS (sem re-render) */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      el.style.setProperty("--my", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
    };
    const onLeave = () => {
      el.style.setProperty("--mx", "0");
      el.style.setProperty("--my", "0");
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const reveal = (shown: boolean) =>
    `transition-all duration-700 ease-out motion-reduce:transition-none ${
      shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
    }`;

  return (
    <section
      id="contato"
      ref={sectionRef}
      aria-labelledby="contato-titulo"
      className="relative overflow-hidden bg-gradient-to-b from-[#0050AD] to-[#002147] pb-44 pt-28 md:pb-56 md:pt-36"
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
      {/* brilho central atrás do título */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] h-[60vw] max-h-[720px] w-[60vw] max-w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2D7BE0]/30 blur-3xl"
      />

      {/* papéis rasgados nos cantos inferiores */}
      <CornerPaper side="left" inView={inView} />
      <CornerPaper side="right" inView={inView} />

      {/* stickers */}
      <Sticker
        src="/stickers/coroa2.png"
        width={320}
        height={320}
        className="left-[3%] top-[6%] w-20 sm:w-28 md:left-[5%] md:top-[9%] md:w-40"
        rotate="-rotate-[8deg]"
        depth={16}
        float={7}
        delay={500}
        inView={inView}
      />
      <Sticker
        src="/stickers/mao-escrevendo.png"
        width={360}
        height={360}
        className="right-[3%] top-[6%] w-20 sm:w-28 md:right-[5%] md:top-[9%] md:w-40"
        rotate="rotate-[8deg]"
        depth={-16}
        float={7.5}
        delay={600}
        inView={inView}
      />
      <Sticker
        src="/stickers/megafone2.png"
        width={420}
        height={420}
        className="bottom-[9%] left-[2%] w-28 sm:w-40 md:bottom-[11%] md:left-[3%] md:w-56"
        rotate="rotate-[4deg]"
        depth={-22}
        float={6}
        delay={700}
        inView={inView}
      />
      <Sticker
        src="/stickers/microfone2.png"
        width={360}
        height={520}
        className="bottom-[8%] right-[2%] w-20 sm:w-32 md:bottom-[10%] md:right-[3%] md:w-44"
        rotate="rotate-[8deg]"
        depth={20}
        float={8}
        delay={900}
        inView={inView}
      />

      {/* conteúdo */}
      <div className="relative z-20 mx-auto flex max-w-6xl flex-col items-center px-4 text-center sm:px-6">
        <p
          className={`${BODY_FONT} flex flex-col items-center text-[clamp(0.85rem,4.2vw,1.875rem)] font-bold leading-snug tracking-tight text-white ${reveal(inView)}`}
        >
          {/* <span className="whitespace-nowrap">Sua marca merece sair dos bastidores.</span> */}
          <span className="whitespace-nowrap">Pronto para assumir o</span>
        </p>

        {/* título em papel rasgado laranja */}
        <div
          className={`contato-title relative mt-6 max-w-full cursor-default transition-all duration-700 ease-out motion-reduce:transition-none md:mt-8 ${
            inView ? "-rotate-1 scale-100 opacity-100" : "-rotate-3 scale-90 opacity-0"
          }`}
          style={{ transitionDelay: "150ms" }}
        >
          <Tape className="-top-4 left-[58%] -translate-x-1/2 rotate-2 md:-top-5" />
          <Sparks />

          <div className="contato-paper" style={{ filter: "drop-shadow(0 18px 26px rgba(0, 12, 40, 0.45))" }}>
            <div className="relative">
              {/* borda branca rasgada aparecendo atrás */}
              <div
                aria-hidden
                className="absolute -inset-x-2 -inset-y-1.5 bg-white sm:-inset-x-3 md:-inset-x-5"
                style={{ clipPath: orangeBack }}
              />
              <div
                className="relative px-3 py-3 sm:px-6 md:px-14 md:py-5"
                style={{
                  background: `linear-gradient(170deg, #FFA02E 0%, ${ORANGE} 55%, #F27F00 100%)`,
                  clipPath: orangeFront,
                }}
              >
                <h2
                  id="contato-titulo"
                  aria-label="Protagonismo?"
                  className={`${CONDENSED_FONT} flex select-none justify-center whitespace-nowrap text-[clamp(2rem,calc((100vw_-_3.5rem)/6.6),10rem)] font-bold uppercase leading-[1.05] tracking-tight [-webkit-text-stroke:1px_currentColor] md:font-normal md:text-[clamp(2.75rem,12.5vw,10rem)] md:[-webkit-text-stroke:0]`}
                  style={{ color: NAVY }}
                >
                  {TITLE.split("").map((char, i) => (
                    <span
                      key={`${char}-${i}`}
                      aria-hidden
                      className={`inline-block transition-all duration-700 ease-out motion-reduce:transition-none ${
                        inView ? "translate-y-0 opacity-100" : "translate-y-[60%] opacity-0"
                      }`}
                      style={{ transitionDelay: `${350 + i * 45}ms` }}
                    >
                      {/* o hover fica no span interno para não herdar o delay da entrada */}
                      <span className="contato-letter inline-block" style={{ "--i": i } as CSSProperties}>
                        {char}
                      </span>
                    </span>
                  ))}
                </h2>

                {/* brilho que atravessa o papel no hover */}
                <span aria-hidden className="contato-gloss pointer-events-none absolute inset-0" />
              </div>
            </div>
          </div>
        </div>

        {/* botões */}
        <div
          className={`${BODY_FONT} mt-10 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row md:mt-14 md:gap-6 ${reveal(inView)}`}
          style={{ transitionDelay: "1000ms" }}
        >
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex w-full items-center justify-center gap-3 rounded-full px-8 py-4 text-lg font-bold shadow-[0_14px_30px_-10px_rgba(255,143,20,0.8)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_36px_-10px_rgba(255,143,20,0.95)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto md:px-10 md:py-5 md:text-2xl"
            style={{ backgroundColor: ORANGE, color: NAVY }}
          >
            <span aria-hidden className="contato-ring pointer-events-none absolute inset-0 rounded-full" />
            <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              <span className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[420%]" />
            </span>
            <WhatsAppIcon />
            <span className="relative">Chamar no WhatsApp</span>
          </a>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex w-full items-center justify-center gap-3 rounded-full border-2 border-white/80 bg-white/5 px-8 py-4 text-lg font-bold text-white backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-white hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto md:px-10 md:py-5 md:text-2xl"
          >
            <InstagramIcon />
            <span>Seguir no Instagram</span>
          </a>
        </div>
      </div>

      <style>{`
        .contato-float { animation: contato-float ease-in-out infinite; will-change: transform; }
        @keyframes contato-float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50%      { transform: translateY(-12px) rotate(2deg); }
        }
        .contato-spark { transform-origin: 20% 80%; animation: contato-spark 2.4s ease-in-out infinite; }
        @keyframes contato-spark {
          0%, 100% { opacity: 1;   transform: scale(1); }
          50%      { opacity: .55; transform: scale(.88); }
        }
        .contato-ring { animation: contato-ring 2.6s ease-out infinite; }
        @keyframes contato-ring {
          0%   { box-shadow: 0 0 0 0 rgba(255, 143, 20, .55); }
          70%  { box-shadow: 0 0 0 18px rgba(255, 143, 20, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 143, 20, 0); }
        }
        /* hover do título: papel inclina, letras fazem onda, brilho atravessa */
        .contato-paper { transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
        .contato-title:hover .contato-paper { transform: rotate(1.2deg) scale(1.025); }

        .contato-letter { will-change: transform; }
        .contato-title:hover .contato-letter {
          animation: contato-wave 0.9s cubic-bezier(0.3, 0.7, 0.3, 1) both;
          animation-delay: calc(var(--i) * 45ms);
        }
        @keyframes contato-wave {
          0%   { transform: translateY(0) rotate(0deg) scale(1); text-shadow: 0 0 0 rgba(255,255,255,0); }
          35%  { transform: translateY(-0.1em) rotate(-4deg) scale(1.07); text-shadow: 0 0.06em 0 rgba(255,255,255,0.55); }
          70%  { transform: translateY(0.02em) rotate(1.5deg) scale(1); text-shadow: 0 0.02em 0 rgba(255,255,255,0.25); }
          100% { transform: translateY(0) rotate(0deg) scale(1); text-shadow: 0 0 0 rgba(255,255,255,0); }
        }

        .contato-gloss {
          background: linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.38) 50%, transparent 62%);
          transform: translateX(-130%);
        }
        .contato-title:hover .contato-gloss {
          transform: translateX(130%);
          transition: transform 1.1s ease-in-out;
        }

        .contato-title:hover .contato-spark { animation-duration: 0.7s; }

        @media (prefers-reduced-motion: reduce) {
          .contato-float, .contato-spark, .contato-ring { animation: none; }
          .contato-title:hover .contato-letter { animation: none; }
          .contato-title:hover .contato-paper { transform: none; }
          .contato-title:hover .contato-gloss { transition: none; transform: translateX(-130%); }
        }
      `}</style>
    </section>
  );
}