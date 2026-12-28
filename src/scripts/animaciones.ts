/** Animaciones ligadas al desplazamiento, con GSAP. Con "reducir movimiento" activado no se aplica ninguna. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);
import("./globo").then((m) => m.iniciaGlobo()); // Three.js se descarga aparte, sin frenar el texto

const barra = document.getElementById("barra")!, viaje = document.getElementById("viaje")!;
ScrollTrigger.create({ trigger: viaje, start: "bottom 70px", end: "max", onToggle: (s) => barra.toggleAttribute("data-claro", s.isActive) });
const cambiaBarra = () => barra.toggleAttribute("data-claro", viaje.getBoundingClientRect().bottom < 70);
addEventListener("scroll", cambiaBarra, { passive: true }); cambiaBarra();

gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  document.fonts.ready.then(() => {
    /* portada */
    const letras = SplitText.create(".nombre-linea", { type: "chars", mask: "chars", aria: "none" });
    gsap.timeline({ defaults: { ease: "power4.out" } })
      .from(letras.chars, { yPercent: 110, duration: 1.1, stagger: 0.028 })
      .from("[data-entra]", { y: 24, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.55);

    /* pasos del viaje */
    gsap.utils.toArray<HTMLElement>(".paso:not(.portada)").forEach((paso) => {
      const lineas = SplitText.create(paso.querySelector("h2")!, { type: "lines", mask: "lines" });
      const tl = gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: paso.querySelector(".marco"), start: "top 72%", toggleActions: "play none none reverse" } });
      tl.from(lineas.lines, { yPercent: 105, duration: 0.8, stagger: 0.09 })
        .from(paso.querySelectorAll(".marco > :not(h2)"), { y: 28, opacity: 0, duration: 0.7, stagger: 0.09 }, 0.2);
      const tics = paso.querySelectorAll("[data-tic] path"), cols = paso.querySelectorAll("[data-columna]"), total = paso.querySelector("[data-total]");
      if (tics.length) tl.fromTo(tics, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, stagger: 0.22 }, 0.7);
      if (cols.length) tl.from(cols, { scaleY: 0, duration: 0.7, stagger: 0.08 }, 0.5);
      if (total) tl.from(total, { textContent: 0, snap: { textContent: 1 }, duration: 1 }, 0.4);
    });

    /* secciones del currículum */
    gsap.utils.toArray<HTMLElement>("[data-titulo]").forEach((h) => {
      const s = SplitText.create(h, { type: "lines,words", mask: "lines" });
      gsap.from(s.words, { yPercent: 105, duration: 0.9, ease: "power4.out", stagger: 0.06, scrollTrigger: { trigger: h, start: "top 88%" } });
    });
    gsap.utils.toArray<HTMLElement>("[data-fila], #demo").forEach((f) =>
      gsap.from(f, { y: 36, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: f, start: "top 90%" } }));
    gsap.utils.toArray<HTMLElement>("[data-palabras]").forEach((d) => {
      const s = SplitText.create(d, { type: "words" });
      gsap.from(s.words, { y: 30, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.05, scrollTrigger: { trigger: d, start: "top 90%" } });
    });
  });
});
