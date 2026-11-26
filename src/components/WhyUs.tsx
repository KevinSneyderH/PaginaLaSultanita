import { Handshake, Scale, Ruler, Truck, Building2 } from "lucide-react";

const reasons = [
  {
    icon: Handshake,
    title: "Trato directo con el dueño",
    text: "Sin intermediarios ni vueltas: negocias con quien toma la decisión.",
  },
  {
    icon: Scale,
    title: "Precios ajustables por volumen",
    text: "Mientras más material lleves, mejor se acomoda el precio.",
  },
  {
    icon: Ruler,
    title: "Asesoría en medidas alternativas",
    text: "¿No hay la referencia exacta? Te ayudamos a encontrar una medida equivalente que sirva para tu obra.",
  },
];

export default function WhyUs() {
  return (
    <section id="como-comprar" className="bg-white py-16 dark:bg-navy sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-extrabold text-navy dark:text-white sm:text-4xl">¿Por qué elegirnos?</h2>
        <div className="mt-3 h-1 w-16 rounded bg-brand dark:bg-brand-bright" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {reasons.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border border-brand/15 bg-brand-soft p-6 dark:border-white/10 dark:bg-navy-3"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand text-white dark:bg-brand-bright">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg font-bold text-navy dark:text-white">{title}</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-300">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border-2 border-brand bg-brand-soft p-6 dark:border-brand-bright dark:bg-navy-3 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand-bright">
              <Truck className="h-7 w-7" aria-hidden />
            </span>
            <div>
              <h3 className="text-xl font-extrabold text-navy dark:text-white">Política de transporte</h3>
              <p className="mt-2 text-slate-700 dark:text-slate-200">
                Con mucho gusto te atendemos, pero <strong>no prestamos servicio de domicilio</strong>. Tienes dos opciones
                sencillas:
              </p>
              <ul className="mt-3 space-y-2 text-navy dark:text-slate-100">
                <li className="flex items-start gap-2">
                  <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
                  Recoger el material directamente en nuestro negocio en Cúcuta.
                </li>
                <li className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
                  Enviar tu propio transporte de carga a cargar el material.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
