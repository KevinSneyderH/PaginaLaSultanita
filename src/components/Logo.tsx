interface Props {
  className?: string;
}

/**
 * Logo oficial. Usa la versión azul en modo claro y la blanca en modo oscuro.
 * Archivos: public/images/logo.webp y public/images/logo-white.webp
 */
export default function Logo({ className = "h-10" }: Props) {
  const alt = "Recuperadora La Sultanita S.A.S";
  return (
    <>
      <img src="/images/logo.webp" alt={alt} className={`w-auto dark:hidden ${className}`} />
      <img src="/images/logo-white.webp" alt={alt} className={`hidden w-auto dark:block ${className}`} />
    </>
  );
}
