import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileSpreadsheet, Ruler, Send, Upload, X } from "lucide-react";
import { business, whatsappLink } from "../../config/business";
import { createChatProvider, INITIAL_QUICK_REPLIES } from "../../chatbot/engine";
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
  onClose: () => void;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ChatPanel({ onClose }: Props) {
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

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "bot",
      timestamp: nowTimeLabel(),
      text: `¡Hola! Soy el asistente cotizador de ${business.shortName}. Pregúntame por tubería en pulgadas, láminas 4×8 pies, cortes personalizados a medida, compra de metales o horarios.`,
      quickReplies: INITIAL_QUICK_REPLIES,
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);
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
        setLoadError(err instanceof Error ? err.message : "No se pudo cargar el inventario Excel.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, cutFormState.open]);

  const sendUserText = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || sending) return;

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
            ? `No pude leer el archivo de inventario en este momento (${loadError}). Puedes escribirnos directo por WhatsApp para cotizar de inmediato.`
            : "Estoy terminando de cargar el inventario desde Excel, intenta en un segundo.",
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
      const { response, nextContext } = await provider.sendMessage(clean, inventory, context);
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
          text: `Listo, aquí tienes la cotización estimada para tu corte personalizado:`,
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
          text: `Se cargó el archivo "${parsed.sourceLabel}" en modo prueba con ${parsed.products.length} productos y ${parsed.cuttingRates.length} tarifas de corte. Ya puedes cotizar con estos datos.`,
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

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-navy-3">
      {/* Encabezado */}
      <div className="flex items-center justify-between gap-2 bg-brand-deep px-3.5 py-3 text-white dark:bg-night">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold leading-tight">Asistente {business.shortName}</h2>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-blue-200/90">
            <FileSpreadsheet className="h-3 w-3 shrink-0" aria-hidden />
            {inventory
              ? `${inventory.products.length} ref. · ${inventory.sourceLabel}`
              : loadError
                ? "Catálogo sin conexión"
                : "Cargando catálogo Excel..."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setCutFormState((s) => ({ ...s, open: !s.open }))}
            title="Cotizador de cortes a medida"
            aria-label="Abrir cotizador de cortes a medida"
            aria-expanded={cutFormState.open}
            className={`inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition ${
              cutFormState.open
                ? "bg-white text-brand-deep"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden />
            <span>Corte</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Probar otro archivo Excel (.xlsx)"
            aria-label="Cargar otro archivo Excel de inventario"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-100 transition hover:bg-white/15"
          >
            <Upload className="h-4 w-4" aria-hidden />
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-100 transition hover:bg-white/15"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Mini-asistente colapsable de corte a medida */}
      {cutFormState.open && inventory && (
        <CustomCutForm
          products={inventory.products}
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
        className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3 dark:bg-navy-2/70"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                  isUser
                    ? "rounded-br-sm bg-brand text-white dark:bg-brand-bright"
                    : "rounded-bl-sm border border-brand/15 bg-white text-navy dark:border-white/10 dark:bg-navy-3 dark:text-slate-100"
                }`}
              >
                <p className="whitespace-pre-line">{msg.text.replace(/\*\*/g, "")}</p>

                {/* Tarjeta de cotización de corte personalizado */}
                {msg.quote && <QuoteCard quote={msg.quote} />}

                {/* Tarjetas de productos encontrados en Excel */}
                {msg.products && msg.products.length > 0 && (
                  <ul className="mt-2.5 space-y-2">
                    {msg.products.map(({ product, priceLabel }) => (
                      <li
                        key={product.sku}
                        className="rounded-xl border border-brand/15 bg-brand-soft/60 p-2.5 text-xs dark:border-white/10 dark:bg-navy"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-navy dark:text-white">{product.nombre}</span>
                          <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-bold text-brand-deep dark:bg-brand-bright/25 dark:text-blue-200">
                            {product.stockEstado}
                          </span>
                        </div>
                        <p className="mt-1 font-extrabold text-brand dark:text-brand-bright">{priceLabel}</p>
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
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-brand-deep dark:bg-brand-bright dark:hover:bg-brand"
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
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-brand/30 bg-white px-2.5 py-1 text-[11px] font-bold text-brand transition hover:bg-brand-soft dark:border-white/20 dark:bg-navy-3 dark:text-blue-200 dark:hover:bg-white/10"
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
                    className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-deep dark:bg-brand-bright dark:hover:bg-brand"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0" /> {msg.whatsappFallback.label}
                  </a>
                )}
              </div>

              {/* Chips de respuestas rápidas */}
              {!isUser && msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="mt-2 flex max-w-[95%] flex-wrap gap-1.5">
                  {msg.quickReplies.map((qr) => (
                    <button
                      key={`${msg.id}-${qr.label}`}
                      type="button"
                      onClick={() => handleQuickReply(qr)}
                      className="min-h-8 rounded-full border border-brand/25 bg-white px-3 py-1 text-xs font-semibold text-brand-deep shadow-2xs transition hover:border-brand hover:bg-brand-soft active:scale-[0.98] dark:border-white/20 dark:bg-navy dark:text-blue-200 dark:hover:bg-white/10"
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
      </div>

      {/* Campo de entrada */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-brand/15 bg-white p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] dark:border-white/10 dark:bg-navy-3"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ej: Lámina 3/16" de 24x36" o tubo 2"...'
          aria-label="Escribe tu consulta de producto o corte a medida"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-brand/20 bg-slate-50 px-3.5 py-2 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white dark:placeholder:text-slate-400"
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
