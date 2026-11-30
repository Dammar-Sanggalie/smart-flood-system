// ──────────────────────────────────────────────────
// components/AISitrepConsole.tsx — GenAI Sitrep Advisor & Operator QA (Shadcn UI)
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
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  'Kapan perkiraan air meluap di Desa A, B, atau C?',
  'Berapa waktu tempuh aliran dari Desa A ke Desa B?',
  'Berapa sisa jarak air ke daratan di masing-masing desa?',
  'Apa rekomendasi SOP evakuasi warga saat ini?',
  'Bagaimana tren kenaikan air sungai di tiap pos?',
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
      text: 'Halo Operator! Saya Asisten Cerdas SmartFlood. Tanyakan tentang estimasi waktu luapan (ETTF) per desa, waktu tempuh rambat air sungai (Desa A → B → C), sisa jarak ke daratan, atau tindakan SOP mitigasi.',
    },
  ]);

  const lastStatusRef = useRef<string | null>(null);

  const handleGenerateSitrep = useCallback(async () => {
    setIsGenerating(true);
    try {
      const res = await generateSitrep();
      setSitrep(res);
    } catch (err) {
      console.error('[AISitrepConsole] generateSitrep error:', err);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  useEffect(() => {
    handleGenerateSitrep();
  }, [handleGenerateSitrep]);

  useEffect(() => {
    if (!reading) return;
    const currentStatus = reading.calculatedStatus;
    if (lastStatusRef.current && lastStatusRef.current !== currentStatus) {
      handleGenerateSitrep();
    }
    lastStatusRef.current = currentStatus;
  }, [reading, handleGenerateSitrep]);

  const handleCopySitrep = async () => {
    if (!sitrep) return;
    try {
      const text = sitrep.fullMarkdown || sitrep.reportText || sitrep.summary || '';
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback
    }
  };

  const handleAsk = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q || isAsking) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsAsking(true);

    try {
      const res = await askFloodChat(q);
      const assistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        text: res?.answer || 'Tidak ada respons dari asisten hidrologi.',
        latencyMs: res?.generationTimeMs,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          text: 'Maaf, terjadi kesalahan saat menghubungi model AI.',
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const threatLevel =
    sitrep?.threatLevel ||
    (sitrep?.alertLevel?.includes('BAHAYA') || sitrep?.alertLevel?.includes('AWAS')
      ? 'TINGGI'
      : sitrep?.alertLevel?.includes('WASPADA') || sitrep?.alertLevel?.includes('SIAGA')
      ? 'SEDANG'
      : 'RENDAH');

  const statusVariant =
    threatLevel === 'TINGGI'
      ? 'danger'
      : threatLevel === 'SEDANG'
      ? 'warning'
      : 'success';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Laporan Situasi (Sitrep) BNPB */}
      <Card className="lg:col-span-7 shadow-soft space-y-4">
        <CardHeader className="p-5 sm:p-6 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 shadow-2xs">
                <BrainCircuit size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-sm font-bold text-slate-900">
                    Laporan Situasi Resmi BNPB / BPBD
                  </CardTitle>
                  {sitrep && (
                    <Badge variant={statusVariant} className="text-[11px] font-bold">
                      ANCAMAN {threatLevel}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Dihasilkan otomatis berdasarkan estimasi hidrologis 3 pos sungai desa (Desa A → B → C)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerateSitrep}
                disabled={isGenerating}
                className="gap-1.5"
              >
                <RefreshCw size={13} className={cn(isGenerating && 'animate-spin text-sky-600')} />
                <span>Perbarui</span>
              </Button>

              {sitrep && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopySitrep}
                  className="gap-1.5"
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copied ? 'Tersalin' : 'Salin'}</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 pt-0 space-y-4">
          {sitrep ? (
            <div className="bg-slate-50/80 rounded-xl border border-slate-200/70 p-4 sm:p-5 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap select-text max-h-[460px] overflow-y-auto">
              {sitrep.fullMarkdown || sitrep.reportText || sitrep.summary}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              Menyiapkan laporan situasi hidrologis…
            </div>
          )}

          {sitrep && (
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Waktu Pembuatan: {new Date(sitrep.generatedAt).toLocaleTimeString('id-ID')} WIB</span>
              <span className="font-semibold text-slate-600">Model: LSTM + Hidrologi Spasial</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Kolom Kanan: Tanya Jawab Interaktif AI Operator */}
      <Card className="lg:col-span-5 shadow-soft space-y-4">
        <CardHeader className="p-5 sm:p-6 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-600">
              <MessageSquareText size={16} />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Tanya Jawab AI Operator
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                Tanyakan skenario luapan, ETTF, atau verifikasi metrik
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 pt-0 space-y-4">
          {/* Quick Prompts Chips */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp, i) => (
              <Button
                key={i}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAsk(qp)}
                disabled={isAsking}
                className="text-[11px] h-7 px-2.5 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
              >
                {qp}
              </Button>
            ))}
          </div>

          {/* Chat Messages Log */}
          <div className="bg-slate-50/70 rounded-xl border border-slate-200/70 p-3.5 space-y-3 h-[290px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'flex flex-col text-xs leading-relaxed max-w-[88%] rounded-xl px-3.5 py-2.5',
                  m.role === 'user'
                    ? 'ml-auto bg-sky-600 text-white font-medium shadow-xs'
                    : 'mr-auto bg-white border border-slate-200/80 text-slate-800 shadow-2xs'
                )}
              >
                <span>{m.text}</span>
                {m.latencyMs && (
                  <span className="text-[9px] text-slate-400 mt-1 self-end font-mono">
                    {m.latencyMs}ms
                  </span>
                )}
              </div>
            ))}
            {isAsking && (
              <div className="mr-auto bg-white border border-slate-200 text-slate-500 rounded-xl px-3.5 py-2 text-xs flex items-center gap-1.5">
                <Sparkles size={13} className="animate-spin text-sky-500" />
                <span>AI sedang menganalisis hidrologi…</span>
              </div>
            )}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex items-center gap-2"
          >
            <Input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ketik pertanyaan untuk asisten hidrologis…"
              disabled={isAsking}
              className="h-10 text-xs"
            />
            <Button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="h-10 px-4 gap-1.5 shrink-0"
            >
              <Send size={13} />
              <span>Kirim</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
