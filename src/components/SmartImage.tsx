import { useState } from "react";
import { ImageOff } from "lucide-react";

interface Props {
  /** Nombre de archivo dentro de public/images/, ej. "hero-patio.webp" */
  file: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

/**
 * Imagen que busca /images/<file>. Si no existe (o falla), muestra un
 * placeholder industrial indicando el archivo exacto que se debe subir.
 */
export default function SmartImage({ file, alt, className = "", priority = false }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} (imagen pendiente: ${file})`}
        className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-brand-deep p-4 text-center ${className}`}
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 12px, transparent 12px 24px)",
        }}
      >
        <ImageOff className="h-8 w-8 text-zinc-300" aria-hidden />
        <span className="text-xs uppercase tracking-widest text-blue-200">Imagen pendiente</span>
        <code className="max-w-full break-all rounded bg-night px-2 py-1 text-xs font-semibold text-zinc-200">
          public/images/{file}
        </code>
      </div>
    );
  }

  return (
    <img
      src={`/images/${file}`}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}


