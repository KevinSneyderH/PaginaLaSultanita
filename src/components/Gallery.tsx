import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import SmartImage from "./SmartImage";

interface GalleryItem {
  file: string;
  title: string;
  caption: string;
}

const galleryItems: GalleryItem[] = [
  {
    file: "fachada-local.webp",
    title: "Fachada principal",
    caption: "Entrada principal en Avenida 6 KDX 26-1A, Cúcuta.",
  },
  {
    file: "hero-patio.webp",
    title: "Bodega de tubería y perfiles",
    caption: "Inventario organizado de tubería redonda, cuadrada y vigas.",
  },
  {
    file: "chatarra-industrial.webp",
    title: "Patio de carga y montacargas",
    caption: "Cargue directo de material pesado y mallas industriales.",
  },
  {
    file: "tuberia-acero.webp",
    title: "Tubería de gran diámetro",
    caption: "Tubería de acero al carbón y láminas de alto calibre.",
  },
  {
    file: "perfiles-laminas.webp",
    title: "Ángulos, vigas y láminas",
    caption: "Perfilería estructural y láminas listas para fabricación y obra.",
  },
  {
    file: "patio-laminas.webp",
    title: "Zona de láminas y patio",
    caption: "Lotes disponibles para recoger directamente en el negocio.",
  },
];

export default function Gallery() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeStartX = useRef<number | null>(null);

  const goNext = () => {
    setActiveIndex((i) => (i === null ? null : (i + 1) % galleryItems.length));
  };

  const goPrev = () => {
    setActiveIndex((i) => (i === null ? null : (i - 1 + galleryItems.length) % galleryItems.length));
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeIndex !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIndex === null && dialog.open) {
      dialog.close();
    }
  }, [activeIndex]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      setActiveIndex(null);
    };
    dialog.addEventListener("close", handleClose);

    // Fallback for browsers without native closedby="any" (e.g. Safari)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);

      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "ArrowLeft") {
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex]);

  const current = activeIndex !== null ? galleryItems[activeIndex] : null;

  return (
    <section id="galeria" className="bg-brand-soft py-12 dark:bg-navy-2 sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="reveal">
          <h2 className="text-[clamp(1.75rem,1.35rem+1.8vw,2.25rem)] font-extrabold text-navy dark:text-white">
            Conoce nuestro patio
          </h2>
          <div className="mt-3 h-1 w-16 rounded bg-brand dark:bg-brand-bright" />
          <p className="mt-4 max-w-2xl text-slate-600 dark:text-slate-300">
            Fotos reales de nuestras instalaciones y material en patio. Toca cualquier imagen para verla en tamaño completo.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {galleryItems.map((item, idx) => {
            const delayClass = idx % 3 === 1 ? "reveal-delay-1" : idx % 3 === 2 ? "reveal-delay-2" : "";
            return (
              <figure
                key={item.file}
                className={`reveal ${delayClass} group min-w-0 overflow-hidden rounded-xl border border-brand/15 bg-white shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-navy-3`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-navy text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  aria-label={`Ampliar foto: ${item.title}`}
                >
                  <SmartImage
                    file={item.file}
                    alt={`${item.title} — ${item.caption}`}
                    className="h-full w-full object-center transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-night/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors duration-200 group-hover:bg-brand">
                    <Expand className="h-3.5 w-3.5" aria-hidden /> Ampliar
                  </span>
                </button>
                <figcaption className="p-4">
                  <h3 className="text-base font-bold text-navy dark:text-white">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.caption}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="gallery-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="lightbox-dialog m-auto max-h-[92dvh] w-[min(94vw,58rem)] max-w-none overflow-hidden rounded-2xl border border-white/15 bg-night p-0 text-white shadow-2xl backdrop:backdrop-blur-xs"
      >
        {current && (
          <div className="flex max-h-[92dvh] flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3 sm:items-center sm:px-6">
              <div className="min-w-0">
                <h1 id="gallery-dialog-title" className="text-base font-bold text-white sm:text-lg">
                  {current.title}
                </h1>
                <p className="mt-0.5 text-xs text-blue-200/80 sm:text-sm">{current.caption}</p>
              </div>
              <form method="dialog" className="shrink-0">
                <button
                  type="submit"
                  autoFocus
                  aria-label="Cerrar visor"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-[background-color,transform] hover:bg-white/15 active:scale-95"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </form>
            </div>

            <div
              className="relative flex flex-1 touch-pan-y items-center justify-center overflow-hidden bg-black/50 p-3 sm:p-5"
              onPointerDown={(e) => {
                swipeStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (swipeStartX.current === null) return;
                const delta = e.clientX - swipeStartX.current;
                swipeStartX.current = null;
                if (Math.abs(delta) > 48) {
                  if (delta < 0) goNext();
                  else goPrev();
                }
              }}
            >
              <SmartImage
                file={current.file}
                alt={`${current.title} — ${current.caption}`}
                fit="contain"
                className="max-h-[58dvh] w-auto max-w-full rounded-lg sm:max-h-[68dvh]"
              />
              <button
                type="button"
                onClick={goPrev}
                aria-label="Foto anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-night/80 text-white shadow-lg transition-[background-color,transform] hover:bg-brand active:scale-95 sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Foto siguiente"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-night/80 text-white shadow-lg transition-[background-color,transform] hover:bg-brand active:scale-95 sm:right-3"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] text-xs text-blue-200/75 sm:px-6">
              <span className="font-semibold text-blue-100">
                {(activeIndex ?? 0) + 1} / {galleryItems.length}
              </span>
              <span className="hidden sm:inline">Usa las flechas o Esc para cerrar</span>
              <span className="sm:hidden">Desliza para cambiar de foto</span>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
