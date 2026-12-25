import { ArrowDown, MapPin } from "lucide-react";
import { business, whatsappLink } from "../config/business";
import SmartImage from "./SmartImage";
import WhatsAppIcon from "./WhatsAppIcon";

export default function Hero() {
  return (
    <section
      id="inicio"
      className="relative isolate overflow-hidden bg-navy pt-[calc(5rem+env(safe-area-inset-top,0px))]"
    >
      <div className="hero-parallax-layer absolute inset-0 -z-20">
        <SmartImage
          file="hero-patio.webp"
          alt="Patio de Recuperadora La Sultanita con tubería pesada"
          priority
          className="hero-bg-motion h-full w-full object-center opacity-40"
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-navy/85 to-brand-deep/55" />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-24 lg:py-32">
        <p className="hero-stagger inline-flex items-center gap-2 rounded-full border border-brand-bright/50 bg-brand-bright/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-200">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> Cúcuta, Norte de Santander
        </p>
        <h1 className="hero-stagger hero-delay-1 mt-5 max-w-3xl text-[clamp(1.95rem,1.25rem+3.5vw,3.75rem)] font-extrabold leading-[1.12] text-white">
          Tubería pesada y recuperación de metales en <span className="text-brand-bright">Cúcuta</span>
        </h1>
        <p className="hero-stagger hero-delay-2 mt-5 max-w-2xl text-[clamp(1rem,0.92rem+0.4vw,1.25rem)] leading-relaxed text-blue-100/90">
          Trato directo con el dueño, disponibilidad inmediata y precios negociables según tu volumen.
          {" "}{business.name}.
        </p>

        <div className="hero-stagger hero-delay-3 mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="#productos"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-white/40 px-6 py-3.5 text-base font-bold text-white transition-[border-color,background-color,color,transform] duration-200 hover:border-white hover:bg-white hover:text-brand-deep active:scale-[0.98] sm:w-auto"
          >
            Explorar Productos <ArrowDown className="h-5 w-5 shrink-0" aria-hidden />
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-bright px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-bright/30 transition-[background-color,color,transform,box-shadow] duration-200 hover:bg-white hover:text-brand-deep hover:shadow-xl active:scale-[0.98] sm:w-auto"
          >
            <WhatsAppIcon /> Cotizar por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
