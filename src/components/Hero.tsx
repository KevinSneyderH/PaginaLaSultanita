import { ArrowDown, MapPin } from "lucide-react";
import { business, whatsappLink } from "../config/business";
import SmartImage from "./SmartImage";
import WhatsAppIcon from "./WhatsAppIcon";

export default function Hero() {
  return (
    <section id="inicio" className="relative isolate overflow-hidden bg-navy pt-20">
      <SmartImage
        file="hero-patio.webp"
        alt="Patio de Recuperadora La Sultanita con tubería pesada"
        priority
        className="absolute inset-0 -z-20 h-full w-full opacity-35"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-navy/90 to-brand-deep/60" />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24 lg:py-32">
        <p className="inline-flex items-center gap-2 rounded-full border border-brand-bright/50 bg-brand-bright/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-200">
          <MapPin className="h-3.5 w-3.5" aria-hidden /> Cúcuta, Norte de Santander
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
          Tubería pesada y recuperación de metales en <span className="text-brand-bright">Cúcuta</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-blue-100/90 sm:text-xl">
          Trato directo con el dueño, disponibilidad inmediata y precios negociables según tu volumen.
          {" "}{business.name}.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="#productos"
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-white/40 px-6 py-4 text-base font-bold text-white transition hover:border-white hover:bg-white hover:text-brand-deep"
          >
            Explorar Productos <ArrowDown className="h-5 w-5" aria-hidden />
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-bright px-6 py-4 text-base font-bold text-white shadow-lg shadow-brand-bright/30 transition hover:bg-white hover:text-brand-deep"
          >
            <WhatsAppIcon /> Cotizar por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

