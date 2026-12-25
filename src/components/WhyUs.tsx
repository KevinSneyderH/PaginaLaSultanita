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
    <section id="como-comprar" className="bg-white py-12 dark:bg-navy sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="reveal">
          <h2 className="text-[clamp(1.75rem,1.35rem+1.8vw,2.25rem)] font-extrabold text-navy dark:text-white">
            ¿Por qué elegirnos?
          </h2>
          <div className="mt-3 h-1 w-16 rounded bg-brand dark:bg-brand-bright" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 md:grid-cols-3">
          {reasons.map(({ icon: Icon, title, text }, idx) => {
            const delayClass = idx === 1 ? "reveal-delay-1" : idx === 2 ? "reveal-delay-2" : "";
            return (
              <div
                key={title}
                className={`reveal ${delayClass} group min-w-0 rounded-xl border border-brand/15 bg-brand-soft p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-navy-3 sm:p-6`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand text-white transition-transform duration-300 group-hover:scale-105 dark:bg-brand-bright">
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-bold text-navy dark:text-white">{title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
              </div>
            );
          })}
        </div>

        <div className="reveal mt-8 rounded-2xl border-2 border-brand bg-brand-soft p-5 transition-shadow duration-300 hover:shadow-md dark:border-brand-bright dark:bg-navy-3 sm:mt-10 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand-bright sm:h-14 sm:w-14">
              <Truck className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-navy dark:text-white sm:text-xl">Política de transporte</h3>
              <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-200">
                Con mucho gusto te atendemos, pero <strong>no prestamos servicio de domicilio</strong>. Tienes dos opciones
                sencillas:
              </p>
              <ul className="mt-3 space-y-2.5 text-navy dark:text-slate-100">
                <li className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
                  <span>Recoger el material directamente en nuestro negocio en Cúcuta.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
                  <span>Enviar tu propio transporte de carga a cargar el material.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
