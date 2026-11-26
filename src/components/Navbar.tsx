import { useState } from "react";
import { Menu, X } from "lucide-react";
import { whatsappLink } from "../config/business";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import WhatsAppIcon from "./WhatsAppIcon";

const links = [
  { href: "#inicio", label: "Inicio" },
  { href: "#productos", label: "Productos" },
  { href: "#como-comprar", label: "Cómo Comprar" },
  { href: "#ubicacion", label: "Ubicación" },
];

const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand font-bold text-white transition hover:bg-brand-deep dark:bg-brand-bright dark:hover:bg-brand";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-brand/15 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-navy/95">
      <nav className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-4">
        <a href="#inicio" aria-label="Recuperadora La Sultanita S.A.S - Inicio">
          <Logo className="h-14" />
        </a>

        <ul className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="text-sm font-semibold text-navy/80 transition hover:text-brand dark:text-slate-300 dark:hover:text-white"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={`${btn} px-4 py-2 text-sm`}>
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
            className="rounded p-2 text-brand dark:text-white"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-brand/15 bg-white px-4 pb-4 dark:border-white/10 dark:bg-navy md:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-brand/10 py-4 text-base font-semibold text-navy dark:border-white/10 dark:text-slate-200"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={`${btn} mt-4 w-full py-3.5 text-base`}>
            <WhatsAppIcon /> Escribir por WhatsApp
          </a>
        </div>
      )}
    </header>
  );
}

