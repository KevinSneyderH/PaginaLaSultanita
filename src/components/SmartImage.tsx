import { useState } from "react";
import { ImageOff } from "lucide-react";

interface Props {
  /** Nombre de archivo dentro de public/images/, ej. "hero-patio.webp" */
  file: string;
  alt: string;
  className?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  width?: number;
  height?: number;
}

/**
 * Imagen que busca /images/<file>. Si no existe (o falla), muestra un
 * placeholder industrial indicando el archivo exacto que se debe subir.
 */
export default function SmartImage({
  file,
  alt,
  className = "",
  priority = false,
  fit = "cover",
  width = 1024,
  height = 768,
}: Props) {
  const [failedFile, setFailedFile] = useState<string | null>(null);
  const failed = failedFile === file;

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

  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

  return (
    <img
      src={`${import.meta.env.BASE_URL}images/${file}`}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailedFile(file)}
      className={`${fitClass} ${className}`}
    />
  );
}


