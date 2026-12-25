"use client";

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowRight,
  Calculator,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  PackageSearch,
  RefreshCw,
  RotateCcw,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import FormattedMessage from "./FormattedMessage";
import ProductCard from "./ProductCard";
import { QUICK_PROMPTS } from "@/data/catalog";
import {
  askGentsConcierge,
  BackendConnectionError,
  checkBackendHealth,
  getActiveApiBaseUrl,
  getDefaultApiBaseUrl,
  setActiveApiBaseUrl,
} from "@/lib/concierge-api";
import type {
  BackendHealthStatus,
  ChatMessage,
  GentsProduct,
} from "@/types/concierge";

const WELCOME_MESSAGE: ChatMessage = {
  id: "gents-welcome",
  role: "assistant",
  content:
    "Hi, I'm Zento, GENTS' virtual grooming and wholesale concierge. \n\n Ask me to find razors or gift sets within your budget, calculate automatic US order rewards, walk through the 5-step traditional shave, or start a wholesale barbershop inquiry.",
};

interface ConciergeWidgetProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
  onAddToBag?: (product: GentsProduct) => void;
}

export default function ConciergeWidget({
  isOpen,
  onOpen,
  onClose,
  pendingPrompt,
  onClearPendingPrompt,
  onAddToBag,
}: ConciergeWidgetProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pollStatus, setPollStatus] = useState("Processing");
  const [isWide, setIsWide] = useState(false);
  const [showQuickBar, setShowQuickBar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [endpointDraft, setEndpointDraft] = useState("");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [health, setHealth] = useState<BackendHealthStatus>({
    state: "checking",
    url: getDefaultApiBaseUrl(),
  });

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runHealthCheck = useCallback(async (overrideUrl?: string) => {
    const targetUrl = overrideUrl || getActiveApiBaseUrl();
    setHealth({ state: "checking", url: targetUrl });
    const result = await checkBackendHealth(targetUrl);
    setHealth(result);
  }, []);

  useEffect(() => {
    const savedThread = window.sessionStorage.getItem("gents-concierge-thread");
    if (savedThread) setThreadId(savedThread);
    const activeUrl = getActiveApiBaseUrl();
    setEndpointDraft(activeUrl);
    void runHealthCheck(activeUrl);
  }, [runHealthCheck]);

  useEffect(() => {
    if (!isOpen) return;
    void runHealthCheck();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showSettings) {
          setShowSettings(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 180);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, showSettings, onClose, runHealthCheck]);

  useEffect(() => {
    if (!loading) {
      setElapsedSeconds(0);
      return;
    }
    const started = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - started) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (value: string) => {
      const query = value.trim();
      if (!query || loading) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setInput("");
      setShowQuickBar(false);
      setPollStatus("Sending to GENTS API");
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "user",
          content: query,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      setLoading(true);

      try {
        const result = await askGentsConcierge(query, threadId, {
          baseUrl: getActiveApiBaseUrl(),
          signal: controller.signal,
          onProgress: (status) => setPollStatus(status),
        });

        setHealth((prev) => ({
          ...prev,
          state: "online",
          url: getActiveApiBaseUrl(),
        }));

        if (result.threadId) {
          setThreadId(result.threadId);
          window.sessionStorage.setItem(
            "gents-concierge-thread",
            result.threadId
          );
        }

        setMessages((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: result.answer,
            products: result.products || [],
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          setMessages((current) => [
            ...current,
            {
              id: crypto.randomUUID(),
              role: "assistant",
              content: "Request cancelled. Feel free to ask another question.",
            },
          ]);
          return;
        }

        const detail =
          error instanceof Error
            ? error.message
            : "The request could not be completed.";
        const connectionFailed = error instanceof BackendConnectionError;

        // A 4xx/5xx response means the API was reached; it is not an offline server.
        setHealth((prev) => ({
          ...prev,
          state: connectionFailed ? "offline" : "online",
          url: getActiveApiBaseUrl(),
          message: detail,
        }));

        setMessages((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            isError: true,
            content: connectionFailed
              ? `Could not connect to the GENTS backend at **${getActiveApiBaseUrl()}**.\n\nDetails: ${detail}\n\nPlease check the backend URL or Railway service status, then try again.`
              : `The GENTS backend received the request but could not generate an answer.\n\nDetails: ${detail}\n\nPlease try again shortly.`,
          },
        ]);
      } finally {
        setLoading(false);
        abortRef.current = null;
      }
    },
    [loading, threadId]
  );

  useEffect(() => {
    if (!isOpen || !pendingPrompt) return;
    const promptToSend = pendingPrompt;
    onClearPendingPrompt();
    void sendMessage(promptToSend);
  }, [isOpen, pendingPrompt, onClearPendingPrompt, sendMessage]);

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  function handleReset() {
    abortRef.current?.abort();
    setLoading(false);
    setMessages([WELCOME_MESSAGE]);
    setThreadId(null);
    setInput("");
    window.sessionStorage.removeItem("gents-concierge-thread");
    inputRef.current?.focus();
  }

  function handleSaveEndpoint(event: FormEvent) {
    event.preventDefault();
    try {
      const updated = setActiveApiBaseUrl(endpointDraft);
      setEndpointDraft(updated);
      void runHealthCheck(updated);
      setShowSettings(false);
    } catch (error) {
      setHealth({
        state: "offline",
        url: endpointDraft,
        message: error instanceof Error ? error.message : "Invalid backend URL.",
      });
    }
  }

  function handleResetEndpoint() {
    const def = getDefaultApiBaseUrl();
    setActiveApiBaseUrl(def);
    setEndpointDraft(def);
    void runHealthCheck(def);
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted frames.
    }
  }

  const isFreshConversation = messages.length === 1;

  return (
    <>
      {/* Highly visible, unmistakably premium AI launcher in bottom-right corner */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-40 flex items-end gap-3 sm:bottom-6 sm:right-6">
          <button
            type="button"
            onClick={onOpen}
            aria-label="Open GENTS AI Concierge"
            className="group relative flex items-center gap-3.5 border border-neutral-800 bg-black px-4 py-3 text-left text-white shadow-[0_14px_40px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center border border-neutral-700 bg-neutral-900">
              <Sparkles
                size={20}
                className="text-amber-200 transition-transform duration-300 group-hover:scale-110"
              />
            </div>

            <div className="pr-1">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
                <span>New</span>
                <span aria-hidden="true">·</span>
                <span>AI Concierge</span>
              </div>
              <div className="mt-0.5 text-[14px] font-semibold leading-tight tracking-tight text-white">
                Ask GENTS AI
              </div>
              <div className="mt-0.5 hidden text-[11px] text-neutral-400 sm:block">
                Find razors, kits &amp; rewards
              </div>
            </div>

            <div className="ml-1 hidden h-8 w-8 items-center justify-center border border-neutral-700 text-neutral-300 transition-colors group-hover:border-white group-hover:text-white sm:flex">
              <ArrowRight size={14} />
            </div>
          </button>
        </div>
      )}

      {/* Right-side half-screen AI Concierge drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="GENTS AI Concierge"
        >
          {/* Dimmed backdrop keeping the storefront visible on the left */}
          <button
            type="button"
            aria-label="Close concierge drawer"
            onClick={onClose}
            className="h-full flex-1 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200"
          />

          <aside
            className={`relative flex h-full w-full flex-col border-l border-neutral-200 bg-white shadow-2xl transition-all duration-300 ${
              isWide
                ? "lg:w-[76vw] lg:max-w-[1080px]"
                : "sm:w-[500px] lg:w-[50vw] lg:max-w-[740px]"
            }`}
          >
            {/* Header */}
            <header className="relative flex h-[70px] shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-black px-4 text-white sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-neutral-700 bg-neutral-900">
                  <Sparkles size={18} className="text-amber-200" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-serif text-[18px] font-medium tracking-wide text-white">
                      GENTS AI Concierge
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        health.state === "online"
                          ? "bg-emerald-400"
                          : health.state === "checking"
                          ? "bg-amber-300"
                          : "bg-neutral-500"
                      }`}
                    />
                    <span className="truncate">
                      {health.state === "online"
                        ? "Live backend connected"
                        : health.state === "checking"
                        ? "Checking backend..."
                        : "Backend offline (set URL)"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowSettings((prev) => !prev)}
                  title="Backend connection settings"
                  aria-label="Backend connection settings"
                  className={`flex h-9 w-9 items-center justify-center border transition-colors ${
                    showSettings
                      ? "border-amber-200 text-amber-200"
                      : "border-neutral-800 text-neutral-300 hover:border-neutral-600 hover:text-white"
                  }`}
                >
                  <Settings2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="New conversation"
                  aria-label="New conversation"
                  className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-neutral-600 hover:text-white"
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsWide((prev) => !prev)}
                  title={isWide ? "Switch to half screen" : "Expand drawer"}
                  aria-label={isWide ? "Switch to half screen" : "Expand drawer"}
                  className="hidden h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-neutral-600 hover:text-white lg:flex"
                >
                  {isWide ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Close"
                  aria-label="Close AI concierge"
                  className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-white hover:text-white"
                >
                  <X size={17} />
                </button>
              </div>

              {/* Endpoint configuration panel (NO API keys — only backend URL) */}
              {showSettings && (
                <div className="absolute left-0 right-0 top-[70px] z-20 border-b border-neutral-200 bg-neutral-50 p-4 text-neutral-900 shadow-lg sm:px-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-900">
                        Live Backend Endpoint
                      </h3>
                      <p className="mt-0.5 text-[12px] text-neutral-600">
                        Point this frontend to your deployed GENTS FastAPI service.
                        API keys stay on the backend and are never entered here.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runHealthCheck(endpointDraft)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 border border-neutral-300 bg-white px-3 text-[11px] font-medium text-neutral-900 hover:border-black"
                    >
                      <RefreshCw
                        size={12}
                        className={health.state === "checking" ? "animate-spin" : ""}
                      />
                      Test
                    </button>
                  </div>

                  <form
                    onSubmit={handleSaveEndpoint}
                    className="mt-3 flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="url"
                      value={endpointDraft}
                      onChange={(e) => setEndpointDraft(e.target.value)}
                      placeholder="http://127.0.0.1:8800"
                      className="h-9 flex-1 border border-neutral-300 bg-white px-3 text-[12.5px] text-neutral-900 outline-none focus:border-black"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="h-9 bg-black px-4 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-neutral-800 whitespace-nowrap"
                      >
                        Save URL
                      </button>
                      <button
                        type="button"
                        onClick={handleResetEndpoint}
                        className="h-9 border border-neutral-300 bg-white px-3 text-[11px] font-medium text-neutral-700 hover:border-black whitespace-nowrap"
                      >
                        Reset
                      </button>
                    </div>
                  </form>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-neutral-500">
                    <span>
                      Status:{" "}
                      <strong className="font-medium text-neutral-800">
                        {health.state === "online"
                          ? "Connected"
                          : health.state === "checking"
                          ? "Checking..."
                          : "Unreachable"}
                      </strong>
                      {health.message ? ` — ${health.message}` : ""}
                    </span>
                    <span className="hidden sm:inline">
                      Route: POST /chat
                    </span>
                  </div>
                </div>
              )}
            </header>

            {/* Demo context bar */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-[11px] text-neutral-600 sm:px-6">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={13} className="shrink-0 text-neutral-900" />
                <span>
                  <strong className="font-medium text-neutral-900">
                    Interactive Demo
                  </strong>{" "}
                  — Ready for live Shopify &amp; CRM integration
                </span>
              </div>
              {threadId ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[11px] font-medium text-neutral-900 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                >
                  Clear thread
                </button>
              ) : null}
            </div>

            {/* Scrollable conversation stream */}
            <div
              className="flex-1 overflow-y-auto px-4 py-5 sm:px-6"
              aria-live="polite"
            >
              {/* Welcome capability cards + quick-start prompts */}
              {isFreshConversation && (
                <div className="mb-6 space-y-5">
                  <div className="border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                      What GENTS AI Can Do
                    </div>
                    <h3 className="mt-1 font-serif text-[22px] font-medium leading-snug text-neutral-950">
                      Instant barbershop guidance &amp; smart shopping
                    </h3>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="border-t border-neutral-300 pt-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-neutral-950">
                          <PackageSearch size={14} />
                          Product Finder
                        </div>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-neutral-600">
                          Matches razors, DOVO blades &amp; kits by budget.
                        </p>
                      </div>
                      <div className="border-t border-neutral-300 pt-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-neutral-950">
                          <Calculator size={14} />
                          Rewards Math
                        </div>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-neutral-600">
                          Exact $20, $25, $60 &amp; $100 US tier totals.
                        </p>
                      </div>
                      <div className="border-t border-neutral-300 pt-2.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-neutral-950">
                          <Sparkles size={14} />
                          Care &amp; Wholesale
                        </div>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-neutral-600">
                          5-step shave guide, returns &amp; trade leads.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                      Quick-Start Questions
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {QUICK_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          disabled={loading}
                          onClick={() => void sendMessage(item.prompt)}
                          className="group flex items-center justify-between gap-2 border border-neutral-200 bg-white px-3.5 py-2.5 text-left text-[12.5px] font-medium text-neutral-800 transition-colors hover:border-black hover:bg-neutral-50 disabled:opacity-50"
                        >
                          <span className="truncate">{item.label}</span>
                          <ArrowRight
                            size={13}
                            className="shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-black"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className="space-y-4">
                {messages.map((message) => {
                  const isUser = message.role === "user";
                  return (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-black text-white">
                          <Sparkles size={14} className="text-amber-200" />
                        </div>
                      )}

                      <div
                        className={`min-w-0 max-w-[88%] ${
                          isUser ? "items-end" : "flex-1 items-start"
                        } flex flex-col gap-2.5`}
                      >
                        <div
                          className={`px-4 py-3 ${
                            isUser
                              ? "bg-black text-[13.5px] leading-relaxed text-white"
                              : message.isError
                              ? "border border-neutral-300 bg-neutral-50 text-neutral-900"
                              : "border border-neutral-200 bg-white text-neutral-900"
                          }`}
                        >
                          {isUser ? (
                            <p className="whitespace-pre-wrap">{message.content}</p>
                          ) : (
                            <FormattedMessage content={message.content} />
                          )}
                        </div>

                        {/* Actions row under assistant reply */}
                        {!isUser && message.id !== WELCOME_MESSAGE.id && (
                          <div className="flex items-center gap-3 px-0.5 text-[11px] text-neutral-400">
                            {message.timestamp ? (
                              <span>{message.timestamp}</span>
                            ) : null}
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(message.id, message.content)
                              }
                              className="inline-flex items-center gap-1 hover:text-neutral-800"
                            >
                              {copiedId === message.id ? (
                                <>
                                  <Check size={11} /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy size={11} /> Copy
                                </>
                              )}
                            </button>
                            {message.isError ? (
                              <button
                                type="button"
                                onClick={() => setShowSettings(true)}
                                className="font-medium text-neutral-800 underline underline-offset-2"
                              >
                                Configure endpoint
                              </button>
                            ) : null}
                          </div>
                        )}

                        {/* Product cards returned from backend */}
                        {message.products && message.products.length > 0 && (
                          <div className="w-full pt-1">
                            <div className="mb-2 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                              <span>Recommended Products</span>
                              <span>
                                {message.products.length}{" "}
                                {message.products.length === 1 ? "item" : "items"}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {message.products.map((product) => (
                                <ProductCard
                                  key={product.id}
                                  product={product}
                                  onAddToBag={onAddToBag}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-black text-white">
                      <Sparkles size={14} className="text-amber-200" />
                    </div>
                    <div className="flex flex-1 items-center justify-between gap-3 border border-neutral-200 bg-neutral-50 px-4 py-3 text-[12.5px] text-neutral-700">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-700 [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-700 [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-700 [animation-delay:300ms]" />
                        </span>
                        <span>
                          {pollStatus === "Processing" ||
                          pollStatus === "PENDING"
                            ? "Checking catalogue, rewards & guide..."
                            : pollStatus}
                          {elapsedSeconds > 0 ? ` (${elapsedSeconds}s)` : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleStop}
                        className="inline-flex items-center gap-1 border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-800 hover:border-black"
                      >
                        <Square size={10} fill="currentColor" /> Stop
                      </button>
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>
            </div>

            {/* Bottom Composer */}
            <div className="shrink-0 border-t border-neutral-200 bg-white px-4 pb-4 pt-3 sm:px-6">
              {!isFreshConversation && showQuickBar && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(item.prompt)}
                      className="border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-black hover:text-black"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 border border-neutral-300 bg-white p-2 transition-colors focus-within:border-black"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about razors under $50, rewards math, wholesale..."
                  rows={1}
                  maxLength={2000}
                  disabled={loading}
                  aria-label="Message GENTS AI Concierge"
                  className="max-h-28 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-[13.5px] leading-snug text-neutral-950 outline-none placeholder:text-neutral-400"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center bg-black text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
                >
                  <Send size={16} />
                </button>
              </form>

              <div className="mt-2 flex items-center justify-between gap-2 text-[10.5px] text-neutral-500">
                <div className="flex items-center gap-3">
                  <span>Enter to send · Shift+Enter newline</span>
                  {!isFreshConversation && (
                    <button
                      type="button"
                      onClick={() => setShowQuickBar((prev) => !prev)}
                      className="font-medium text-neutral-800 underline underline-offset-2 hover:text-black"
                    >
                      {showQuickBar ? "Hide prompts" : "Quick prompts"}
                    </button>
                  )}
                </div>
                <span className="hidden sm:inline">GENTS AI Demo</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
