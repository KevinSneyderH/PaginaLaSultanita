import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { whatsappLink } from "../config/business";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import WhatsAppIcon from "./WhatsAppIcon";

const links = [
  { href: "#inicio", label: "Inicio" },
  { href: "#productos", label: "Productos" },
  { href: "#como-comprar", label: "Cómo Comprar" },
  { href: "#galeria", label: "Galería" },
  { href: "#ubicacion", label: "Ubicación" },
];

const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand font-bold text-white transition-[background-color,transform,box-shadow] duration-200 hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="site-header fixed inset-x-0 top-0 z-40 border-b border-brand/15 bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md dark:border-white/10 dark:bg-navy/95">
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-2 px-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))]"
      >
        <a
          href="#inicio"
          onClick={() => setOpen(false)}
          aria-label="Recuperadora La Sultanita S.A.S - Inicio"
          className="inline-flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Logo className="h-11 sm:h-14" />
        </a>

        <ul className="hidden items-center gap-5 md:flex lg:gap-6">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="relative inline-flex items-center text-sm font-semibold text-navy/80 transition-colors hover:text-brand dark:text-slate-300 dark:hover:text-white after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform after:duration-200 hover:after:scale-x-100 dark:after:bg-brand-bright"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={`${btn} px-4 py-2 text-sm shadow-sm hover:shadow-md`}>
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
          </li>
          <li>
            <ThemeToggle />
          </li>
        </ul>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-brand/20 text-brand transition-[background-color,transform] hover:bg-brand-soft active:scale-95 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            aria-controls="mobile-nav-menu"
          >
            {open ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </nav>

      {/* Indicador sutil de progreso de lectura (CSS Scroll-Driven Animation) */}
      <div
        aria-hidden
        className="scroll-progress-bar h-[2px] w-full bg-gradient-to-r from-brand via-brand-bright to-sky-400"
      />

      {open && (
        <div
          id="mobile-nav-menu"
          className="mobile-menu-panel border-t border-brand/15 bg-white/98 px-[max(1rem,env(safe-area-inset-left,0px))] pb-5 pr-[max(1rem,env(safe-area-inset-right,0px))] shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-navy/98 md:hidden"
        >
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center border-b border-brand/10 py-3 text-base font-semibold text-navy transition-colors hover:text-brand active:bg-brand-soft/60 dark:border-white/10 dark:text-slate-200 dark:hover:text-white dark:active:bg-white/5"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className={`${btn} mt-4 min-h-12 w-full py-3.5 text-base shadow-md`}
          >
            <WhatsAppIcon /> Escribir por WhatsApp
          </a>
        </div>
      )}
    </header>
  );
}
