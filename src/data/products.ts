export type ProductStatus = "Disponible" | "Consultar";

export interface Product {
  id: string;
  name: string;
  /** Medida o referencia */
  reference: string;
  description: string;
  status: ProductStatus;
  /** Nombre de archivo dentro de public/images/ */
  image: string;
}

/**
 * Datos de ejemplo. En Fase 2 reemplazar por fetch a API / base de datos
 * manteniendo la interfaz `Product`.
 */
export const products: Product[] = [
  {
    id: "tuberia-acero-carbon",
    name: "Tubería de Acero al Carbón",
    reference: "Diámetros de 2\" a 24\"",
    description: "Tubo sin costura y con costura para conducción, estructuras y obra civil.",
    status: "Disponible",
    image: "tuberia-acero.webp",
  },
  {
    id: "tuberia-estructural-pesada",
    name: "Tubería Estructural Pesada",
    reference: "Espesores de 6 mm a 25 mm",
    description: "Ideal para pilotes, columnas, cimentaciones y soportes de alta carga.",
    status: "Disponible",
    image: "tuberia-estructural.webp",
  },
  {
    id: "tuberia-cedula-40-80",
    name: "Tubería Cédula 40 / 80",
    reference: "Sch 40 y Sch 80, 1\" a 12\"",
    description: "Tubería para presión y procesos industriales en varias longitudes.",
    status: "Consultar",
    image: "tuberia-cedula.webp",
  },
  {
    id: "perfiles-laminas",
    name: "Perfiles y Láminas",
    reference: "Ángulos, vigas, canales y láminas",
    description: "Perfilería y lámina de acero para fabricación y montaje.",
    status: "Disponible",
    image: "perfiles-laminas.webp",
  },
  {
    id: "compra-metales",
    name: "Compra de Cobre / Bronce / Aluminio",
    reference: "Pago según peso y calidad",
    description: "Compramos metales no ferrosos con pesaje y pago claros.",
    status: "Consultar",
    image: "metales-no-ferrosos.webp",
  },
  {
    id: "chatarra-industrial",
    name: "Chatarra Industrial",
    reference: "Por tonelada o lote",
    description: "Recuperación de chatarra industrial y desmantelamiento de material.",
    status: "Consultar",
    image: "chatarra-industrial.webp",
  },
];
