interface Props {
  className?: string;
}

/**
 * Logo oficial. Usa la versión azul en modo claro y la blanca en modo oscuro.
 * Archivos: public/images/logo.webp y public/images/logo-white.webp
 */
export default function Logo({ className = "h-10" }: Props) {
  const alt = "Recuperadora La Sultanita S.A.S";
  const base = import.meta.env.BASE_URL;
  return (
    <>
      <img src={`${base}images/logo.webp`} alt={alt} className={`w-auto dark:hidden ${className}`} />
      <img src={`${base}images/logo-white.webp`} alt={alt} className={`hidden w-auto dark:block ${className}`} />
    </>
  );
}
