import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { business, whatsappLink } from "../config/business";
import WhatsAppIcon from "./WhatsAppIcon";

/**
 * Widget flotante. Fase 1: popover con acceso a WhatsApp.
 * Fase 2: reemplazar el contenido de <ChatPanel /> por el chatbot de IA;
 * el botón y la lógica de apertura se mantienen.
 */
function ChatPanel() {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-navy dark:text-slate-200">
        ¡Hola! 👋 Escríbenos y te atiende directamente el equipo de <strong>{business.shortName}</strong>.
      </p>
      <a
        href={whatsappLink()}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand py-3 font-bold text-white transition-[background-color,transform] duration-200 hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
      >
        <WhatsAppIcon /> Chatear por WhatsApp
      </a>
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Contacto"
          className="chat-popover-panel w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-brand/20 bg-white shadow-2xl dark:border-white/10 dark:bg-navy-3"
        >
          <div className="bg-brand-deep px-4 py-3 text-sm font-bold text-white">¿Necesitas cotizar?</div>
          <div className="p-4">
            <ChatPanel />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Cerrar chat" : "Abrir chat"}
        aria-expanded={open}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-xl transition-[background-color,transform,box-shadow] duration-200 hover:scale-105 hover:bg-brand-deep hover:shadow-2xl active:scale-95 dark:bg-brand-bright dark:hover:bg-brand"
      >
        {open ? <X className="h-6 w-6" aria-hidden /> : <MessageCircle className="h-7 w-7" aria-hidden />}
      </button>
    </div>
  );
}
