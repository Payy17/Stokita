"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

export function LoginForm({ defaultEmail }: { defaultEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Login gagal. Periksa koneksi database.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Koneksi ke server gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-xs font-bold text-[#374151] mb-1.5">
          Email Karyawan
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-[#059669] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="staf@stokita.demo"
            className="clay-input w-full pl-10 pr-3.5 py-3 rounded-2xl text-[#064e3b] text-sm font-medium focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-xs font-bold text-[#374151] mb-1.5">
          Kata Sandi
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#059669] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan kata sandi"
            className="clay-input w-full pl-10 pr-10 py-3 rounded-2xl text-[#064e3b] text-sm font-medium focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label="Tampilkan kata sandi"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#064e3b] cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[#ffedd5] text-xs font-semibold text-[#9a3412]">
          {error}
        </div>
      )}

      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-full clay-btn-primary font-bold text-sm disabled:opacity-60 cursor-pointer"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        Masuk Stokita Gudang
      </motion.button>
    </form>
  );
}
