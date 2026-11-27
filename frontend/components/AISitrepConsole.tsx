// ──────────────────────────────────────────────────
// components/AISitrepConsole.tsx — GenAI Sitrep Advisor & Operator QA
// ──────────────────────────────────────────────────
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Send,
  BrainCircuit,
  MessageSquareText,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { generateSitrep, askFloodChat } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ForecastResponse, SensorReading, SitrepResponse } from '@/types';

interface AISitrepConsoleProps {
  reading: SensorReading | null;
  forecast: ForecastResponse | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  latencyMs?: number;
}

const QUICK_PROMPTS = [
  'Seberapa cepat luapan datar & sejauh apa jaraknya?',
  'Kapan perkiraan air meluap (ETTF)?',
  'Berapa sisa kapasitas reservoir?',
  'Apa rekomendasi SOP saat ini?',
  'Bagaimana akurasi model LSTM?',
];

export default function AISitrepConsole({ reading, forecast }: AISitrepConsoleProps) {
  const [sitrep, setSitrep] = useState<SitrepResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Halo Operator! Saya Asisten Cerdas SmartFlood. Tanyakan tentang estimasi waktu luapan (ETTF), sisa kapasitas tangki, akurasi LSTM, atau tindakan SOP mitigasi.',
    },
  ]);

  const lastStatusRef = useRef<string | null>(null);

  const handleGenerateSitrep = useCallback(async () => {
    setIsGenerating(true);
    try {
      const res = await generateSitrep();
      if (res) setSitrep(res);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // Auto-generate initial sitrep & refresh smoothly whenever alert state changes (SAFE/WARNING/DANGER)
  useEffect(() => {
    if (!reading || isGenerating) return;
    const statusNow = reading.calculatedStatus;
    if (!sitrep || (lastStatusRef.current !== null && lastStatusRef.current !== statusNow)) {
      lastStatusRef.current = statusNow;
      handleGenerateSitrep();
    } else if (lastStatusRef.current === null) {
      lastStatusRef.current = statusNow;
    }
  }, [reading, sitrep, isGenerating, handleGenerateSitrep]);

  const handleCopyBroadcast = async () => {
    if (!sitrep?.whatsappBroadcast) return;
    try {
      await navigator.clipboard.writeText(sitrep.whatsappBroadcast);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored in headless environments
    }
  };

  const handleSendQuestion = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || isAsking) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setQuestion('');
    setIsAsking(true);

    try {
      const res = await askFloodChat(q);
      const reply: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res?.answer ?? 'Gagal memperoleh respons dari layanan AI backend.',
        latencyMs: res?.generationTimeMs,
      };
      setMessages((prev) => [...prev, reply]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left 7 cols: GenAI Situational Report (Sitrep) Advisor */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-soft flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-200/80 flex items-center justify-center text-violet-600">
                <Sparkles size={16} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                    GenAI Situational Report (Sitrep) Advisor
                  </h3>
                  {sitrep && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-violet-50 text-violet-700 border border-violet-200">
                      {sitrep.engineMode === 'llm-api' ? sitrep.modelName : 'BNPB Sitrep NLG'} · {sitrep.generationTimeMs.toFixed(1)} ms
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Sintesis laporan darurat berstandar BNPB/BPBD otomatis berbasis telemetri & proyeksi LSTM
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleGenerateSitrep}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw size={12} className={isGenerating ? 'animate-spin' : ''} />
                <span>{isGenerating ? 'Menyusun…' : 'Perbarui Sitrep'}</span>
              </button>
              <button
                onClick={handleCopyBroadcast}
                disabled={!sitrep}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Tersalin!' : 'Salin Broadcast Warga'}</span>
              </button>
            </div>
          </div>

          {sitrep ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                  <ShieldAlert size={13} className="text-sky-600" />
                  {sitrep.alertLevel}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Diperbarui: {new Date(sitrep.generatedAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Ringkasan Situasi Aktual
                  </p>
                  <p className="text-slate-700 leading-relaxed">{sitrep.summary}</p>
                </div>
                <div className="p-3 rounded-xl bg-violet-50/50 border border-violet-200/60">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-violet-500 mb-1">
                    Analisis Prediktif LSTM & ETTF
                  </p>
                  <p className="text-slate-700 leading-relaxed">{sitrep.predictiveAnalysis}</p>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Rekomendasi Tindakan Lapangan (SOP)
                </p>
                <ul className="space-y-1 text-xs text-slate-700">
                  {sitrep.sopActions.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-4 h-4 rounded-full bg-sky-100 text-sky-700 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                  Draf Pesan Siaran Cepat Warga (WhatsApp / SMS)
                </p>
                <pre className="text-[11px] font-sans whitespace-pre-wrap text-slate-700 leading-relaxed">
                  {sitrep.whatsappBroadcast}
                </pre>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              Menunggu data sensor untuk menyusun laporan situasi otomatis…
            </div>
          )}
        </div>
      </div>

      {/* Right 5 cols: LSTM Analytics Summary & Tactical AI Assistant Chat */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-soft flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-600">
                <BrainCircuit size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Asisten Dialog Taktis & Metrik LSTM
                </h3>
                <p className="text-[11px] text-slate-500">
                  {forecast?.modelArchitecture ?? 'LSTM(hidden=32, window=30, horizon=30)'}
                </p>
              </div>
            </div>
          </div>

          {/* Real-Time Model Inference Telemetry */}
          {forecast && (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-400 block">+8 Step</span>
                <span className="font-mono text-xs font-bold text-slate-800">
                  {forecast.horizon8StepCm.toFixed(1)} cm
                </span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-400 block">+15 Step</span>
                <span className="font-mono text-xs font-bold text-violet-700">
                  {forecast.horizon15StepCm.toFixed(1)} cm
                </span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-400 block">Inferensi Go</span>
                <span className="font-mono text-xs font-bold text-emerald-700">
                  {forecast.inferenceTimeMs.toFixed(2)} ms
                </span>
              </div>
            </div>
          )}

          {/* Chat Feed */}
          <div className="mt-3 h-52 overflow-y-auto space-y-2.5 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'p-2.5 rounded-xl text-xs leading-relaxed',
                  m.role === 'user'
                    ? 'bg-sky-600 text-white ml-8'
                    : 'bg-slate-100 text-slate-700 mr-4 border border-slate-200/60',
                )}
              >
                <div className="flex items-center gap-1.5 mb-0.5 opacity-75 text-[10px] font-semibold">
                  {m.role === 'assistant' && <MessageSquareText size={10} />}
                  <span>{m.role === 'user' ? 'Operator' : 'SmartFlood AI'}</span>
                  {m.latencyMs !== undefined && (
                    <span className="ml-auto font-mono flex items-center gap-0.5">
                      <Clock size={9} />
                      {m.latencyMs.toFixed(1)}ms
                    </span>
                  )}
                </div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Prompts + Input */}
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                onClick={() => handleSendQuestion(qp)}
                disabled={isAsking}
                className="px-2 py-1 rounded-md bg-slate-50 hover:bg-sky-50 text-[10px] font-medium text-slate-600 hover:text-sky-700 border border-slate-200 transition-colors cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuestion();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Tanyakan status ETTF, kapasitas, atau SOP…"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="inline-flex items-center justify-center p-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 cursor-pointer"
              aria-label="Kirim pertanyaan"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
