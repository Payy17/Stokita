"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, MessageSquare, Send, Sparkles, X } from "lucide-react";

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
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Halo, saya Stokita AI. Ceritakan revisi atau catatan dari bos. Saya akan tanya konfirmasi dulu sebelum mengubah draf di database.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;
    setError(null);
    setInput("");
    const nextHistory = [...messages, { role: "user" as const, text }];
    setMessages(nextHistory);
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
      if (appliedCount > 0) {
        router.refresh();
      }
    } catch {
      setError("Koneksi ke Stokita AI gagal.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 pos-btn-teal px-4 py-3 rounded-full shadow-lg inline-flex items-center gap-2 text-sm cursor-pointer"
        aria-label="Buka panel chat Stokita AI"
      >
        <MessageSquare className="w-4 h-4 text-[#ffc94a]" />
        <span className="font-bold">Stokita AI</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Tutup panel chat"
            className="fixed inset-0 bg-[#17201f]/35"
            onClick={() => setOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-white h-full border-l border-[#dcdcd6] shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-[#dcdcd6] bg-[#0b6b66] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#ffc94a]" />
                </span>
                <div>
                  <h2 className="font-extrabold text-sm leading-tight">Stokita AI</h2>
                  <p className="text-[11px] text-white/80">Gemini 3.5 Flash-Lite · Tool Calling</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-[#ecece8] bg-[#fafaf8] flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#dcdcd6] bg-white hover:border-[#0b6b66] text-[11px] font-semibold text-[#17201f] cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f1f1ed]/60">
              {messages.map((msg, idx) => (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-[#0b6b66] text-white font-medium"
                        : "bg-white border border-[#dcdcd6] text-[#17201f]"
                    }`}
                  >
                    {msg.appliedCount ? (
                      <p className="text-[11px] font-bold text-[#0b6b66] mb-1.5 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {msg.appliedCount} perubahan diterapkan ke DB
                      </p>
                    ) : null}
                    <p>{msg.text}</p>
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[#dcdcd6] text-xs text-[#566260] inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0b6b66]" />
                    Stokita AI sedang berpikir...
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p className="mx-4 mt-2 text-xs font-semibold text-[#b3261e] bg-[#fce8e6] p-2.5 rounded-lg">
                {error}
              </p>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage(input);
              }}
              className="p-4 border-t border-[#dcdcd6] bg-white flex gap-2"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Tulis revisi atau ketik 'setuju'..."
                className="pos-input flex-1 px-3.5 text-sm"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="pos-btn-primary px-4 inline-flex items-center gap-1.5 text-sm cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
