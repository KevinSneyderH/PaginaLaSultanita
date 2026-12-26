import { Fragment, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileSpreadsheet, RotateCcw, Ruler, Send, Upload, X } from "lucide-react";
import { business, whatsappLink } from "../../config/business";
import {
  createChatProvider,
  INITIAL_QUICK_REPLIES,
  PERSISTENT_SHORTCUTS,
} from "../../chatbot/engine";
import { loadDefaultInventory, parseInventoryFromFile } from "../../chatbot/inventoryLoader";
import { calculateSheetCutQuote, calculateTubeCutQuote } from "../../chatbot/quoteCalculator";
import type {
  ChatMessage,
  ConversationContext,
  InventoryData,
  QuickReply,
} from "../../chatbot/types";
import WhatsAppIcon from "../WhatsAppIcon";
import CustomCutForm, { type CustomCutSubmission } from "./CustomCutForm";
import QuoteCard from "./QuoteCard";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: "bot",
    timestamp: nowTimeLabel(),
    text: `¡Hola! Soy el asistente cotizador de **${business.shortName}**. Pregúntame por tubería en pulgadas, láminas 4×8 pies, cortes personalizados a medida, compra de metales o horarios.`,
    quickReplies: INITIAL_QUICK_REPLIES,
  };
}

/** Renderiza **negritas** de forma segura usando nodos React (sin HTML crudo). */
function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function ChatPanel({ isOpen, onClose }: Props) {
  const provider = useMemo(() => createChatProvider(), []);
  const [inventory, setInventory] = useState<InventoryData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [context, setContext] = useState<ConversationContext>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const [cutFormState, setCutFormState] = useState<{
    open: boolean;
    mode: "sheet" | "tube";
    sku?: string;
  }>({ open: false, mode: "sheet" });

  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);

  const listRef = useRef<HTMLDivElement>(null);
  const lastBotMsgRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadDefaultInventory()
      .then((data) => {
        if (!active) return;
        setInventory(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "No se pudo cargar el catálogo.");
      });
    return () => {
      active = false;
    };
  }, []);

  // Enfocar automáticamente el campo de texto solo en escritorio (sin abrir teclado en celular)
  useEffect(() => {
    if (!isOpen) return;
    if (window.matchMedia("(pointer: fine)").matches) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
  }, [isOpen]);

  // Desplazamiento cómodo: si el último mensaje es una cotización alta, alinear su inicio a la vista
  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const latest = messages[messages.length - 1];
    if (latest?.role === "bot" && (latest.quote || (latest.products && latest.products.length > 2))) {
      lastBotMsgRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const handleResetChat = () => {
    setContext({});
    setCutFormState((s) => ({ ...s, open: false }));
    setMessages([createWelcomeMessage()]);
  };

  const sendUserText = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || sending) return;

    setCutFormState((s) => ({ ...s, open: false }));

    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      text: clean,
      timestamp: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    if (!inventory) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: loadError
            ? `No pude leer el catálogo en este momento (${loadError}). Puedes escribirnos directo por WhatsApp para cotizar de inmediato.`
            : "Estoy terminando de cargar el catálogo, intenta en un segundo.",
          whatsappFallback: {
            label: "Cotizar directo por WhatsApp",
            message: `Hola, quisiera cotizar en ${business.shortName}: ${clean}`,
          },
        },
      ]);
      return;
    }

    setSending(true);
    try {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const delayPromise = reducedMotion
        ? Promise.resolve()
        : new Promise<void>((resolve) => window.setTimeout(resolve, 180));

      const [{ response, nextContext }] = await Promise.all([
        provider.sendMessage(clean, inventory, context),
        delayPromise,
      ]);

      setContext(nextContext);
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: response.text,
          quote: response.quote,
          products: response.products,
          quickReplies: response.quickReplies,
          whatsappFallback: response.whatsappFallback,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendUserText(input);
  };

  const handleQuickReply = (qr: QuickReply) => {
    if (qr.action === "open-cut-form") {
      setCutFormState({
        open: true,
        mode: qr.cutMode ?? "sheet",
        sku: qr.sku,
      });
      return;
    }
    void sendUserText(qr.prompt);
  };

  const handleCustomCutSubmit = (sub: CustomCutSubmission) => {
    if (!inventory) return;
    setCutFormState((prev) => ({ ...prev, open: false }));

    const unitLabel = sub.unit === "in" ? '"' : ` ${sub.unit}`;
    const userSummary =
      sub.mode === "sheet"
        ? `Cotizar ${sub.quantity} ${sub.quantity === 1 ? "pieza" : "piezas"} de ${sub.rawWidth}${unitLabel} × ${sub.rawLength}${unitLabel} en ${sub.product.nombre}`
        : `Cotizar ${sub.quantity} ${sub.quantity === 1 ? "tramo" : "tramos"} de ${sub.rawLength}${unitLabel} en ${sub.product.nombre}`;

    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      text: userSummary,
      timestamp: nowTimeLabel(),
    };

    const result =
      sub.mode === "sheet"
        ? calculateSheetCutQuote({
            product: sub.product,
            widthM: sub.widthM ?? sub.lengthM,
            lengthM: sub.lengthM,
            quantity: sub.quantity,
            cuttingRates: inventory.cuttingRates,
          })
        : calculateTubeCutQuote({
            product: sub.product,
            cutLengthM: sub.lengthM,
            quantity: sub.quantity,
            cuttingRates: inventory.cuttingRates,
          });

    const botMsg: ChatMessage = result.ok
      ? {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: `Listo, aquí tienes tu cotización estimada para el corte personalizado:`,
          quote: result.quote,
          quickReplies: [
            {
              label: "📐 Ajustar medidas",
              prompt: "Ajustar medidas",
              action: "open-cut-form",
              cutMode: sub.mode,
              sku: sub.product.sku,
            },
            { label: "Consultar otro producto", prompt: "¿Qué otros productos manejan?" },
          ],
        }
      : {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: `${result.reason}${result.suggestion ? ` ${result.suggestion}` : ""}`,
          quickReplies: [
            {
              label: "📐 Probar otra medida",
              prompt: "Probar otra medida",
              action: "open-cut-form",
              cutMode: sub.mode,
              sku: sub.product.sku,
            },
          ],
          whatsappFallback: {
            label: "Consultar corte especial por WhatsApp",
            message: `Hola, necesito ayuda con este corte especial: ${userSummary}`,
          },
        };

    setContext({ lastProduct: sub.product });
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const handleUploadExcel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const parsed = await parseInventoryFromFile(file);
      setInventory(parsed);
      setLoadError(null);
      setContext({});
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: `Se cargó **"${parsed.sourceLabel}"** en modo prueba con ${parsed.products.length} productos y ${parsed.cuttingRates.length} tarifas de corte. Ya puedes cotizar con estos datos.`,
          quickReplies: INITIAL_QUICK_REPLIES,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "bot",
          timestamp: nowTimeLabel(),
          text: `No pude leer ese archivo Excel: ${err instanceof Error ? err.message : "formato inválido"}. Asegúrate de mantener la hoja "Productos".`,
        },
      ]);
    }
  };

  const isCustomFile = inventory && inventory.sourceLabel !== "inventario.xlsx";

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-navy-3">
      {/* Encabezado limpio y cómodo */}
      <div className="flex items-center justify-between gap-2 bg-brand-deep px-3.5 py-3 text-white dark:bg-night">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold leading-tight">Asistente {business.shortName}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-blue-200/90">
            <span
              aria-hidden
              className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                inventory ? "bg-emerald-400" : loadError ? "bg-amber-400" : "bg-blue-300"
              }`}
            />
            {isCustomFile ? (
              <span className="inline-flex items-center gap-1 truncate">
                <FileSpreadsheet className="h-3 w-3 shrink-0" aria-hidden />
                Prueba: {inventory.sourceLabel} ({inventory.products.length} ref.)
              </span>
            ) : inventory ? (
              `En línea · ${inventory.products.length} referencias`
            ) : loadError ? (
              "Catálogo sin conexión"
            ) : (
              "Cargando catálogo..."
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setCutFormState((s) => ({ ...s, open: !s.open }))}
            title="Cotizador guiado de cortes a medida"
            aria-label="Abrir cotizador de cortes a medida"
            aria-expanded={cutFormState.open}
            className={`inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition active:scale-95 ${
              cutFormState.open
                ? "bg-white text-brand-deep"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden />
            <span>Corte</span>
          </button>

          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              title="Nueva conversación"
              aria-label="Reiniciar conversación"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-100/90 transition hover:bg-white/15 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Probar otro archivo Excel (.xlsx) de inventario"
            aria-label="Cargar otro archivo Excel de inventario"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-100/75 transition hover:bg-white/15 hover:text-white active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={handleUploadExcel}
            className="hidden"
            aria-hidden
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-100 transition hover:bg-white/15 active:scale-95"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Mini-asistente colapsable de corte a medida */}
      {cutFormState.open && inventory && (
        <CustomCutForm
          products={inventory.products}
          cuttingRates={inventory.cuttingRates}
          initialMode={cutFormState.mode}
          initialSku={cutFormState.sku}
          onSubmit={handleCustomCutSubmit}
          onClose={() => setCutFormState((s) => ({ ...s, open: false }))}
        />
      )}

      {/* Historial de mensajes */}
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Mensajes del asistente"
        className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50/80 p-3 dark:bg-navy-2/70"
      >
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          const isLatest = idx === messages.length - 1;
          return (
            <div
              key={msg.id}
              ref={!isUser && isLatest ? lastBotMsgRef : undefined}
              className={`flex flex-col scroll-mt-2 ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                  isUser
                    ? "rounded-br-sm bg-brand text-white dark:bg-brand-bright"
                    : "rounded-bl-sm border border-brand/15 bg-white text-navy dark:border-white/10 dark:bg-navy-3 dark:text-slate-100"
                }`}
              >
                <p className="whitespace-pre-line">{renderInlineBold(msg.text)}</p>

                {/* Tarjeta de cotización de corte personalizado */}
                {msg.quote && <QuoteCard quote={msg.quote} />}

                {/* Tarjetas de productos encontrados */}
                {msg.products && msg.products.length > 0 && (
                  <ul className="mt-2.5 space-y-2">
                    {msg.products.map(({ product, priceLabel }) => (
                      <li
                        key={product.sku}
                        className="rounded-xl border border-brand/15 bg-brand-soft/65 p-2.5 text-xs dark:border-white/10 dark:bg-navy"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold leading-snug text-navy dark:text-white">{product.nombre}</span>
                          <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-bold text-brand-deep dark:bg-brand-bright/25 dark:text-blue-200">
                            {product.stockEstado}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-extrabold tabular-nums text-brand dark:text-brand-bright">
                          {priceLabel}
                        </p>
                        {product.notas && (
                          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{product.notas}</p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {product.permiteCorte && (
                            <button
                              type="button"
                              onClick={() =>
                                setCutFormState({
                                  open: true,
                                  mode: product.categoria === "Lamina" ? "sheet" : "tube",
                                  sku: product.sku,
                                })
                              }
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
                            >
                              <Ruler className="h-3 w-3" aria-hidden /> Cotizar corte
                            </button>
                          )}
                          <a
                            href={whatsappLink(
                              `Hola, quiero consultar por ${product.nombre} (${priceLabel}). ¿Tienen disponibilidad?`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-brand/30 bg-white px-3 py-1.5 text-[11px] font-bold text-brand transition hover:bg-brand-soft active:scale-[0.98] dark:border-white/20 dark:bg-navy-3 dark:text-blue-200 dark:hover:bg-white/10"
                          >
                            <WhatsAppIcon className="h-3 w-3" /> WhatsApp
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Botón de respaldo directo a WhatsApp */}
                {msg.whatsappFallback && (
                  <a
                    href={whatsappLink(msg.whatsappFallback.message)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0" /> {msg.whatsappFallback.label}
                  </a>
                )}
              </div>

              {/* Chips de respuestas rápidas contextuales */}
              {!isUser && msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="mt-2 flex max-w-[95%] flex-wrap gap-1.5">
                  {msg.quickReplies.map((qr) => (
                    <button
                      key={`${msg.id}-${qr.label}`}
                      type="button"
                      onClick={() => handleQuickReply(qr)}
                      className="min-h-9 rounded-full border border-brand/25 bg-white px-3 py-1.5 text-xs font-semibold text-brand-deep shadow-2xs transition hover:border-brand hover:bg-brand-soft active:scale-[0.98] dark:border-white/20 dark:bg-navy dark:text-blue-200 dark:hover:bg-white/10"
                    >
                      {qr.label}
                    </button>
                  ))}
                </div>
              )}

              <span className="mt-1 px-1 text-[10px] text-slate-400 dark:text-slate-500">{msg.timestamp}</span>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start" aria-label="El asistente está respondiendo">
            <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-brand/15 bg-white px-3.5 py-3 shadow-xs dark:border-white/10 dark:bg-navy-3">
              <span className="typing-dot h-2 w-2 rounded-full bg-brand dark:bg-brand-bright" />
              <span className="typing-dot typing-dot-2 h-2 w-2 rounded-full bg-brand dark:bg-brand-bright" />
              <span className="typing-dot typing-dot-3 h-2 w-2 rounded-full bg-brand dark:bg-brand-bright" />
            </div>
          </div>
        )}
      </div>

      {/* Barra fija de accesos rápidos siempre a un toque */}
      {!cutFormState.open && (
        <div
          aria-label="Accesos rápidos"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-brand/10 bg-white px-2.5 pt-2 pb-1 dark:border-white/10 dark:bg-navy-3"
        >
          {PERSISTENT_SHORTCUTS.map((qr) => (
            <button
              key={`bar-${qr.label}`}
              type="button"
              onClick={() => handleQuickReply(qr)}
              className="shrink-0 rounded-full border border-brand/20 bg-brand-soft/60 px-2.5 py-1 text-[11px] font-semibold text-brand-deep transition hover:border-brand hover:bg-brand-soft active:scale-95 dark:border-white/15 dark:bg-navy dark:text-blue-200 dark:hover:bg-white/10"
            >
              {qr.label}
            </button>
          ))}
        </div>
      )}

      {/* Campo de entrada (text-base en móvil evita auto-zoom en Safari iOS) */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 bg-white px-2.5 pt-1.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] dark:bg-navy-3"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ej: Lámina 3/16" de 24x36" o tubo 2"...'
          aria-label="Escribe tu consulta de producto o corte a medida"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-brand/20 bg-slate-50 px-3.5 py-2 text-base text-navy placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white dark:placeholder:text-slate-400 sm:text-sm"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Enviar mensaje"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-95 disabled:opacity-40 dark:bg-brand-bright dark:hover:bg-brand"
        >
          <Send className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}
