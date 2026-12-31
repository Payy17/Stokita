"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, CheckCircle2, Loader2, MessageSquare, X } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  appliedCount?: number;
}

const QUICK_PROMPTS = [
  "Produk mana yang di bawah HPP?",
  "Bantu revisi sesuai catatan bos",
  "Setuju, terapkan revisi tersebut",
];

export function AgentChatPanel() {
  const router = useRouter();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ceritakan revisi atau catatan dari bos. Saya akan tanya konfirmasi dulu sebelum mengubah draf di database.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 180);
    return () => clearTimeout(focusTimer);
  }, [open]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;
    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setSending(true);

    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        appliedChanges?: Array<unknown>;
      };
      if (!response.ok || !payload.reply) {
        setError(payload.error || "Gagal mendapat balasan dari Stokita AI.");
        return;
      }
      const appliedCount = payload.appliedChanges?.length || 0;
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: payload.reply!, appliedCount },
      ]);
      if (appliedCount > 0) router.refresh();
    } catch {
      setError("Koneksi ke Stokita AI gagal.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.92 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka chat Stokita AI"
            className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-[#162e22] hover:bg-[#0a1a13] text-white shadow-[0_12px_28px_-8px_rgba(8,81,77,0.45)] inline-flex items-center gap-2 text-sm font-semibold cursor-pointer transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#dfb15b]" />
            <span>Tanya AI</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              aria-label="Tutup panel chat"
              className="fixed inset-0 bg-[#11221a]/25 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 w-full max-w-[400px] bg-white h-full sm:rounded-l-2xl shadow-[-16px_0_48px_-16px_rgba(23,32,31,0.22)] flex flex-col overflow-hidden"
            >
              <header className="px-5 py-4 border-b border-[#e8ede9] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#e6f2ec] text-[#066839] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-[#11221a] leading-tight">Stokita AI</h2>
                    <p className="text-[11px] text-[#55665e] truncate">Asisten revisi · Gemini 3.5 Flash-Lite</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup"
                  className="w-8 h-8 rounded-full hover:bg-[#f5f3ee] text-[#55665e] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={`${msg.role}-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[86%] text-[13px] leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-[#162e22] text-white px-4 py-2.5 rounded-2xl rounded-br-sm"
                          : "bg-[#eef2ef] text-[#11221a] px-4 py-2.5 rounded-2xl rounded-bl-sm"
                      }`}
                    >
                      {msg.appliedCount ? (
                        <p className="text-[11px] font-bold text-[#066839] mb-1.5 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {msg.appliedCount} perubahan diterapkan ke DB
                        </p>
                      ) : null}
                      <p>{msg.text}</p>
                    </div>
                  </motion.div>
                ))}

                {messages.length === 1 && !sending && (
                  <div className="pt-2 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#55665e] px-1">
                      Mulai cepat
                    </p>
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-[#dde4df] hover:border-[#066839] hover:bg-[#f6faf9] text-xs font-medium text-[#11221a] cursor-pointer transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {sending && (
                  <div className="flex justify-start">
                    <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[#eef2ef] text-xs text-[#55665e] inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#066839]" />
                      Menganalisis draf...
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {error && (
                <p className="mx-5 mb-2 text-xs font-semibold text-[#b3261e] bg-[#fce8e6] px-3 py-2 rounded-xl">
                  {error}
                </p>
              )}

              <footer className="p-4 border-t border-[#e8ede9] bg-white">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendMessage(input);
                  }}
                  className="flex items-center gap-2 rounded-full bg-[#eef2ef] pl-4 pr-1.5 py-1.5 border border-[#dde4df] focus-within:border-[#066839] focus-within:bg-white transition-colors"
                >
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Tulis revisi atau ketik setuju..."
                    className="flex-1 bg-transparent text-sm text-[#11221a] placeholder:text-[#76857d] focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Kirim pesan"
                    className="w-8 h-8 rounded-full bg-[#162e22] hover:bg-[#0a1a13] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 transition-colors"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </form>
              </footer>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
