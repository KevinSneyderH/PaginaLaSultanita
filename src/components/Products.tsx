import { products, type Product } from "../data/products";
import { whatsappLink } from "../config/business";
import SmartImage from "./SmartImage";
import WhatsAppIcon from "./WhatsAppIcon";

function ProductCard({ product }: { product: Product }) {
  const available = product.status === "Disponible";
  const message = `Hola, quisiera información sobre: ${product.name} (${product.reference}). ¿Tienen disponibilidad y cuál es el precio?`;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-brand/15 bg-white shadow-sm transition hover:shadow-lg dark:border-white/10 dark:bg-navy-3">
      <div className="relative">
        <SmartImage file={product.image} alt={product.name} className="h-48 w-full" />
        <span
          className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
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
        <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-300">{product.description}</p>
        <a
          href={whatsappLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3.5 text-sm font-bold text-white transition hover:bg-brand-deep dark:bg-brand-bright dark:hover:bg-brand"
        >
          <WhatsAppIcon className="h-4 w-4" /> Preguntar por WhatsApp
        </a>
      </div>
    </article>
  );
}

export default function Products() {
  return (
    <section id="productos" className="bg-brand-soft py-16 dark:bg-navy-2 sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-extrabold text-navy dark:text-white sm:text-4xl">Catálogo destacado</h2>
        <div className="mt-3 h-1 w-16 rounded bg-brand dark:bg-brand-bright" />
        <p className="mt-4 max-w-2xl text-slate-600 dark:text-slate-300">
          Medidas y existencias cambian a diario. Si no ves lo que buscas, pregúntanos: probablemente lo tenemos.
        </p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
