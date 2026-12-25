import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const VIRTUAL_INVENTORY_ID = "virtual:default-inventory-xlsx";
const RESOLVED_VIRTUAL_INVENTORY_ID = `\0${VIRTUAL_INVENTORY_ID}`;

/**
 * Embebe los bytes de public/data/inventario.xlsx como respaldo automático
 * si una red/proxy bloquea la descarga directa del archivo .xlsx por HTTP.
 * Siempre se compila directamente a partir del Excel real en public/data/.
 */
function defaultInventoryFallbackPlugin(): Plugin {
  const xlsxPath = resolve(import.meta.dirname, "public/data/inventario.xlsx");
  return {
    name: "default-inventory-xlsx-fallback",
    resolveId(id) {
      if (id === VIRTUAL_INVENTORY_ID) return RESOLVED_VIRTUAL_INVENTORY_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_INVENTORY_ID) return null;
      this.addWatchFile(xlsxPath);
      const base64 = readFileSync(xlsxPath).toString("base64");
      return `export const defaultInventoryBase64 = ${JSON.stringify(base64)};`;
    },
  };
}

export default defineConfig({
  base: "/PaginaLaSultanita/",
  plugins: [react(), tailwindcss(), defaultInventoryFallbackPlugin()],
});
