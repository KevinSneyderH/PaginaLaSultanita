/**
 * Configuración centralizada del negocio.
 * Edita aquí los datos de contacto: se reflejan en toda la página.
 */
export const business = {
  name: "Recuperadora La Sultanita S.A.S",
  shortName: "La Sultanita",
  city: "Cúcuta, Norte de Santander, Colombia",

  /** Solo dígitos, con indicativo de país (57 = Colombia). Ej: 573001234567 */
  whatsappNumber: "573204556674",
  /** Teléfono visible (opcional) */
  phoneDisplay: "320 455 6674",
  /** Déjalo vacío ("") para ocultarlo */
  email: "" as string,
  nit: "901352684-6",
  activity: "Recuperación de materiales y comercialización mayorista de chatarra y desechos",

  /** Dirección editable */
  address: "Avenida 6 KDX 26-1A, Cúcuta, Norte de Santander",

  /** Horarios editables */
  schedule: [
    { days: "Lunes a Viernes", hours: "8:00 a.m. – 12:00 m. y 1:30 p.m. – 5:00 p.m." },
    { days: "Sábados", hours: "8:00 a.m. – 12:30 p.m." },
    { days: "Domingos y festivos", hours: "Cerrado" },
  ],

  /**
   * URL del atributo src del iframe de Google Maps
   * (Google Maps > Compartir > Insertar un mapa > copiar src).
   * Por defecto muestra Cúcuta.
   */
  googleMapsEmbedUrl:
    "https://www.google.com/maps?q=7.922543,-72.500866&z=17&output=embed",

  defaultWhatsappMessage:
    "Hola, quisiera cotizar tubería / metales con Recuperadora La Sultanita S.A.S.",
} as const;

export function whatsappLink(message: string = business.defaultWhatsappMessage): string {
  return `https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(message)}`;
}




