"use client";

import { useState } from "react";
import { Loader2, MessageSquare, Send, Sparkles } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const QUICK_PROMPTS = [
  "Produk mana yang di bawah HPP?",
  "Bantu revisi sesuai catatan bos",
  "Rekomendasi diskon paling aman hari ini",
];

export function AgentChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Halo, saya Stokita AI. Ceritakan bagian draf yang perlu direvisi atau catatan dari bos, nanti saya bantu analisis harga & HPP-nya.",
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
          history: messages.slice(-8),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) {
        setError(payload.error || "Gagal mendapat balasan dari Stokita AI.");
        return;
      }
      setMessages((prev) => [...prev, { role: "assistant", text: payload.reply! }]);
    } catch {
      setError("Koneksi ke Stokita AI gagal.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="pos-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ecece8]">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-[#e3f1ef] text-[#0b6b66] flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-bold text-[#17201f] text-sm">Diskusi Revisi dengan Stokita AI</h2>
            <p className="text-[11px] text-[#566260]">Terhubung ke draf aktif &amp; catatan revisi bos</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded bg-[#e3f1ef] text-[#0b6b66] text-[11px] font-bold inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          Gemini 3.5 Flash-Lite
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="px-3 py-1.5 rounded-lg border border-[#dcdcd6] bg-[#fafaf8] hover:border-[#0b6b66] text-xs font-semibold text-[#17201f] cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="max-h-72 overflow-y-auto space-y-3 p-3 rounded-xl bg-[#f1f1ed]/70 border border-[#ecece8]">
        {messages.map((msg, idx) => (
          <div
            key={`${msg.role}-${idx}`}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-[#0b6b66] text-white font-medium"
                  : "bg-white border border-[#dcdcd6] text-[#17201f]"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[#dcdcd6] text-xs text-[#566260] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0b6b66]" />
              Stokita AI sedang menganalisis...
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] p-2.5 rounded-lg">{error}</p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Contoh: Bos minta diskon Susu Segar diturunkan jadi 30%..."
          className="pos-input flex-1 px-3.5 text-sm"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="pos-btn-primary px-4 inline-flex items-center gap-1.5 text-sm cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          Kirim
        </button>
      </form>
    </section>
  );
}
