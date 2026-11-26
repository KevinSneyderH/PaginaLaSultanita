import { Clock, MapPin, Phone, Mail } from "lucide-react";
import { business } from "../config/business";

export default function Location() {
  return (
    <section id="ubicacion" className="bg-brand-deep py-16 dark:bg-night text-white sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-extrabold sm:text-4xl">Ubicación y horarios</h2>
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="flex gap-4">
              <MapPin className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div>
                <h3 className="font-bold">Dirección</h3>
                <p className="text-blue-200">{business.address}</p>
                <p className="text-sm text-blue-200/70">{business.city}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Clock className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div>
                <h3 className="font-bold">Horarios de atención</h3>
                <ul className="text-blue-200">
                  {business.schedule.map((s) => (
                    <li key={s.days}>
                      <span className="font-medium text-white">{s.days}:</span> {s.hours}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex gap-4">
              <Phone className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
              <div>
                <h3 className="font-bold">Teléfono / WhatsApp</h3>
                <a href={`tel:+${business.whatsappNumber}`} className="text-blue-200 hover:text-white">
                  {business.phoneDisplay}
                </a>
              </div>
            </div>
            {business.email && (
              <div className="flex gap-4">
                <Mail className="mt-1 h-6 w-6 shrink-0 text-blue-200" aria-hidden />
                <div>
                  <h3 className="font-bold">Correo</h3>
                  <a href={`mailto:${business.email}`} className="text-blue-200 hover:text-white">
                    {business.email}
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-white/15 bg-white/5">
            <iframe
              title={`Mapa de ${business.name}`}
              src={business.googleMapsEmbedUrl}
              className="h-80 w-full border-0 lg:h-full lg:min-h-[22rem]"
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


