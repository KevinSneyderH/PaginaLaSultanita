import { products, type Product } from "../data/products";
import { whatsappLink } from "../config/business";
import SmartImage from "./SmartImage";
import WhatsAppIcon from "./WhatsAppIcon";

function ProductCard({ product, index }: { product: Product; index: number }) {
  const available = product.status === "Disponible";
  const message = `Hola, quisiera información sobre: ${product.name} (${product.reference}). ¿Tienen disponibilidad y cuál es el precio?`;
  const delayClass = index % 3 === 1 ? "reveal-delay-1" : index % 3 === 2 ? "reveal-delay-2" : "";

  return (
    <article
      className={`reveal ${delayClass} group flex min-w-0 flex-col overflow-hidden rounded-xl border border-brand/15 bg-white shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-navy-3`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-navy">
        <SmartImage
          file={product.image}
          alt={product.name}
          className="h-full w-full object-center transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span
          className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
            available
              ? "bg-brand text-white dark:bg-brand-bright"
              : "border border-brand bg-white text-brand dark:border-white/40 dark:bg-navy dark:text-blue-200"
          }`}
        >
          {product.status}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-navy dark:text-white">{product.name}</h3>
        <p className="mt-1 text-sm font-semibold text-brand dark:text-blue-300">{product.reference}</p>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>
        <a
          href={whatsappLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 text-sm font-bold text-white transition-[background-color,transform] duration-200 hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" /> Preguntar por WhatsApp
        </a>
      </div>
    </article>
  );
}

export default function Products() {
  return (
    <section id="productos" className="bg-brand-soft py-12 dark:bg-navy-2 sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="reveal">
          <h2 className="text-[clamp(1.75rem,1.35rem+1.8vw,2.25rem)] font-extrabold text-navy dark:text-white">
            Catálogo destacado
          </h2>
          <div className="mt-3 h-1 w-16 rounded bg-brand dark:bg-brand-bright" />
          <p className="mt-4 max-w-2xl text-slate-600 dark:text-slate-300">
            Medidas y existencias cambian a diario. Si no ves lo que buscas, pregúntanos: probablemente lo tenemos.
          </p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {products.map((p, idx) => (
            <ProductCard key={p.id} product={p} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
