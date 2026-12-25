import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import ChatPanel from "./chat/ChatPanel";

/**
 * Widget flotante del asistente cotizador conectado al inventario Excel (.xlsx)
 * con soporte de medidas en pulgadas y cortes personalizados de lámina y tubería.
 */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Asistente cotizador de Recuperadora La Sultanita"
          className="chat-popover-panel fixed inset-x-2 bottom-2 z-50 flex h-[min(86dvh,42rem)] flex-col overflow-hidden rounded-2xl border border-brand/25 bg-white shadow-2xl dark:border-white/15 dark:bg-navy-3 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(40rem,calc(100dvh-7.5rem))] sm:w-[25.5rem]"
        >
          <ChatPanel onClose={() => setOpen(false)} />
        </div>
      )}

      <div
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] z-50 items-center gap-2 sm:bottom-6 sm:right-6 ${
          open ? "hidden sm:flex" : "flex"
        }`}
      >
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden rounded-full border border-brand/20 bg-white px-3.5 py-2 text-xs font-bold text-navy shadow-lg transition hover:bg-brand-soft dark:border-white/15 dark:bg-navy-3 dark:text-white dark:hover:bg-navy-2 sm:inline-flex"
          >
            Cotizar tubos o cortes
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Cerrar asistente cotizador" : "Abrir asistente cotizador"}
          aria-expanded={open}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-xl transition-[background-color,transform,box-shadow] duration-200 hover:scale-105 hover:bg-brand-deep hover:shadow-2xl active:scale-95 dark:bg-brand-bright dark:hover:bg-brand"
        >
          {open ? <X className="h-6 w-6" aria-hidden /> : <MessageCircle className="h-7 w-7" aria-hidden />}
        </button>
      </div>
    </>
  );
}
