import { Clock, MapPin, Phone, Mail } from "lucide-react";
import { business } from "../config/business";
import SmartImage from "./SmartImage";

export default function Location() {
  return (
    <section id="ubicacion" className="bg-brand-deep py-12 text-white dark:bg-night sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="reveal">
          <h2 className="text-[clamp(1.75rem,1.35rem+1.8vw,2.25rem)] font-extrabold">Ubicación y horarios</h2>
          <div className="mt-3 h-1 w-16 rounded bg-brand-bright" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-8 sm:mt-10 lg:grid-cols-2">
          <div className="reveal min-w-0 space-y-6">
            <div className="flex gap-3.5 sm:gap-4">
              <MapPin className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div className="min-w-0">
                <h3 className="font-bold">Dirección</h3>
                <p className="text-blue-200">{business.address}</p>
                <p className="text-sm text-blue-200/70">{business.city}</p>
              </div>
            </div>
            <div className="flex gap-3.5 sm:gap-4">
              <Clock className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div className="min-w-0">
                <h3 className="font-bold">Horarios de atención</h3>
                <ul className="mt-0.5 space-y-1 text-blue-200">
                  {business.schedule.map((s) => (
                    <li key={s.days}>
                      <span className="font-medium text-white">{s.days}:</span> {s.hours}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex gap-3.5 sm:gap-4">
              <Phone className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div className="min-w-0">
                <h3 className="font-bold">Teléfono / WhatsApp</h3>
                <a
                  href={`tel:+${business.whatsappNumber}`}
                  className="inline-flex min-h-11 items-center text-blue-200 underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  {business.phoneDisplay}
                </a>
              </div>
            </div>
            {business.email && (
              <div className="flex gap-3.5 sm:gap-4">
                <Mail className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
                <div className="min-w-0">
                  <h3 className="font-bold">Correo</h3>
                  <a
                    href={`mailto:${business.email}`}
                    className="inline-flex min-h-11 items-center break-all text-blue-200 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {business.email}
                  </a>
                </div>
              </div>
            )}

            <figure className="overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-lg">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SmartImage
                  file="fachada-local.webp"
                  alt="Fachada de Recuperadora La Sultanita en Avenida 6 KDX 26-1A"
                  className="h-full w-full object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              </div>
              <figcaption className="px-4 py-2.5 text-xs text-blue-200/85">
                Fachada de entrada — {business.address}
              </figcaption>
            </figure>
          </div>

          <div className="reveal reveal-delay-1 min-w-0 overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-lg">
            <iframe
              title={`Mapa de ${business.name}`}
              src={business.googleMapsEmbedUrl}
              className="h-72 w-full border-0 sm:h-80 lg:h-full lg:min-h-[24rem]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
