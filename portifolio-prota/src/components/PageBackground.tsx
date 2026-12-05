"use client";

import { useEffect, useRef } from "react";

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export default function PageBackground() {
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const background = backgroundRef.current;
    const sections = document.querySelectorAll<HTMLElement>(
      "#landing-content > section",
    );
    if (!background || sections.length === 0) return;

    const visibleSections = new Map<HTMLElement, IntersectionObserverEntry>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = entry.target as HTMLElement;
          if (entry.isIntersecting) visibleSections.set(section, entry);
          else visibleSections.delete(section);
        });

        const activeSection = [...visibleSections.entries()].sort(
          (a, b) => b[1].intersectionRatio - a[1].intersectionRatio,
        )[0]?.[0];
        const id =
          activeSection?.id ||
          (activeSection?.getAttribute("aria-label") === "Destaques da Prota"
            ? "hero"
            : "");

        if (id) {
          background.dataset.tone = id;
          background.style.setProperty("--tone-hero", id === "hero" ? "1" : "0");
          background.style.setProperty(
            "--tone-cause",
            id === "nossa-causa" ? "1" : "0",
          );
          background.style.setProperty(
            "--tone-blue",
            ["servicos", "cases", "parcerias"].includes(id) ? "1" : "0",
          );
          background.style.setProperty(
            "--tone-contact",
            id === "contato" ? "1" : "0",
          );
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={backgroundRef}
      aria-hidden="true"
      className="page-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      data-tone="hero"
    >
      <div className="page-background__base absolute inset-0" />

      <div className="page-background__wash page-background__wash--hero absolute inset-0" />
      <div className="page-background__wash page-background__wash--cause absolute inset-0" />
      <div className="page-background__wash page-background__wash--blue absolute inset-0" />
      <div className="page-background__wash page-background__wash--contact absolute inset-0" />

      <div className="page-background__blob page-background__blob--one absolute" />
      <div className="page-background__blob page-background__blob--two absolute" />
      <div className="page-background__blob page-background__blob--three absolute" />
      <div className="page-background__blob page-background__blob--four absolute" />
      <div className="page-background__blob page-background__blob--amber absolute" />

      <div className="page-background__halftone absolute inset-0" />
      <div
        className="page-background__grain absolute inset-0"
        style={{ backgroundImage: GRAIN }}
      />
    </div>
  );
}
