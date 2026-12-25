/**
 * Fallback con IntersectionObserver para navegadores que aún no soportan
 * animaciones CSS nativas vinculadas al scroll (`animation-timeline: view()`).
 * Respeta `prefers-reduced-motion` y solo oculta elementos tras activar la clase
 * `reveal-fallback-ready`, garantizando que el contenido siempre sea visible.
 */
export function initScrollRevealFallback(): () => void {
  if (typeof window === "undefined") return () => {};

  const supportsViewTimeline = CSS.supports(
    "(animation-timeline: view()) and (animation-range: entry)"
  );
  const allowsMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  if (supportsViewTimeline || !allowsMotion) {
    return () => {};
  }

  const root = document.documentElement;
  root.classList.add("reveal-fallback-ready");

  const elements = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
  );

  for (const el of elements) {
    observer.observe(el);
  }

  return () => {
    observer.disconnect();
    root.classList.remove("reveal-fallback-ready");
  };
}
