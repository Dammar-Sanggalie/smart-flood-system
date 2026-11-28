// ──────────────────────────────────────────────────
// components/TankConfigForm.tsx — Kalibrasi Geometri & Hidraulika 3-Sensor
// ──────────────────────────────────────────────────
'use client';

import { useState, useEffect } from 'react';
import { Save, AlertCircle, CheckCircle, Sliders } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calculateCapacityLiters } from '@/lib/calculations';
import type { TankConfig } from '@/types';

interface TankConfigFormProps {
  config: TankConfig | null;
  onSave: (config: TankConfig) => Promise<void>;
  isLoading?: boolean;
}

interface FormErrors {
  lengthCm?: string;
  widthCm?: string;
  depthCm?: string;
  sensorHeightCm?: string;
  warnThresholdPercent?: string;
  dangerThresholdPercent?: string;
  staleTimeoutSeconds?: string;
}

function FieldInput({
  label,
  name,
  value,
  unit,
  error,
  onChange,
  min,
  max,
  step = 1,
  hint,
}: {
  label: string;
  name: keyof TankConfig;
  value: number;
  unit: string;
  error?: string;
  onChange: (name: keyof TankConfig, value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-1">
        <label className="text-xs font-semibold text-slate-700 truncate">{label}</label>
        {hint && <span className="text-[10px] text-slate-400 font-medium shrink-0">({hint})</span>}
      </div>
      <div className="relative flex items-center">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(name, parseFloat(e.target.value) || 0)}
          className={cn(
            'w-full bg-white border rounded-lg pl-3 pr-12 py-2 text-xs font-mono font-medium text-slate-900',
            'transition-colors shadow-xs',
            error
              ? 'border-rose-300 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
              : 'border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500',
          )}
        />
        <span className="absolute right-3 text-[11px] text-slate-400 font-medium pointer-events-none">
          {unit}
        </span>
      </div>
      {error && (
        <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium mt-0.5">
          <AlertCircle size={11} />
          {error}
        </p>
      )}
    </div>
  );
}

export default function TankConfigForm({
  config,
  onSave,
  isLoading = false,
}: TankConfigFormProps) {
  const [formValues, setFormValues] = useState<TankConfig>({
    lengthCm: 100,
    widthCm: 50,
    depthCm: 100,
    sensorHeightCm: 100,
    distanceS1ToS2Cm: 40,
    distanceS2ToS3Cm: 50,
    spillwayCrestPercent: 70,
    floodplainWidthCm: 50,
    channelSlope: 0.008,
    manningN: 0.025,
    warnThresholdPercent: 60,
    dangerThresholdPercent: 80,
    staleTimeoutSeconds: 30,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (config) setFormValues(config);
  }, [config]);

  const handleChange = (name: keyof TankConfig, value: number) => {
    setFormValues((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'sensorHeightCm'
        ? { sensorHeightS2Cm: value, sensorHeightS3Cm: value }
        : {}),
    }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setSaveStatus('idle');
  };

  const applyPreset = async (preset: TankConfig) => {
    setFormValues(preset);
    setErrors({});
    setIsSaving(true);
    setSaveStatus('idle');
    setSaveError('');
    try {
      await onSave(preset);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Gagal menerapkan preset');
    } finally {
      setIsSaving(false);
    }
  };

  const presetMaketDaratan15cm: TankConfig = {
    lengthCm: 35,
    widthCm: 25,
    depthCm: 30,
    sensorHeightCm: 30,
    sensorHeightS2Cm: 30,
    sensorHeightS3Cm: 30,
    distanceS1ToS2Cm: 20,
    distanceS2ToS3Cm: 30,
    spillwayCrestPercent: 50, // 50% dari 30cm = 15cm (daratan sejajar 15cm dari sensor)
    floodplainWidthCm: 25,
    channelSlope: 0.008,
    manningN: 0.025,
    warnThresholdPercent: 33.3, // Jarak air 20 cm ke sensor (air 10cm)
    dangerThresholdPercent: 50.0, // Jarak air 15 cm ke sensor (air 15cm = daratan)
    staleTimeoutSeconds: 30,
  };

  const presetLabRig: TankConfig = {
    lengthCm: 100,
    widthCm: 50,
    depthCm: 100,
    sensorHeightCm: 100,
    sensorHeightS2Cm: 100,
    sensorHeightS3Cm: 100,
    distanceS1ToS2Cm: 40,
    distanceS2ToS3Cm: 50,
    spillwayCrestPercent: 70,
    floodplainWidthCm: 50,
    channelSlope: 0.008,
    manningN: 0.025,
    warnThresholdPercent: 60,
    dangerThresholdPercent: 80,
    staleTimeoutSeconds: 30,
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    const v = formValues;

    if (v.lengthCm <= 0) newErrors.lengthCm = 'Panjang harus > 0';
    if (v.widthCm <= 0) newErrors.widthCm = 'Lebar harus > 0';
    if (v.depthCm <= 0) newErrors.depthCm = 'Kedalaman harus > 0';
    if (v.sensorHeightCm <= 0) newErrors.sensorHeightCm = 'Tinggi sensor harus > 0';
    if (v.sensorHeightCm < v.depthCm) {
      newErrors.sensorHeightCm = `Tinggi sensor (${v.sensorHeightCm}cm) harus >= kedalaman (${v.depthCm}cm)`;
    }
    if (v.warnThresholdPercent <= 0 || v.warnThresholdPercent >= 100) {
      newErrors.warnThresholdPercent = 'Batas siaga harus 1–99%';
    }
    if (v.dangerThresholdPercent <= 0 || v.dangerThresholdPercent >= 100) {
      newErrors.dangerThresholdPercent = 'Batas bahaya harus 1–99%';
    }
    if (v.warnThresholdPercent >= v.dangerThresholdPercent) {
      newErrors.dangerThresholdPercent = 'Batas bahaya harus lebih besar dari siaga';
    }
    if (v.staleTimeoutSeconds <= 0) {
      newErrors.staleTimeoutSeconds = 'Timeout harus > 0 detik';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    setSaveStatus('idle');
    setSaveError('');

    try {
      await onSave(formValues);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setIsSaving(false);
    }
  };

  const capacity = calculateCapacityLiters(
    formValues.lengthCm,
    formValues.widthCm,
    formValues.depthCm,
  );
  const disabled = isSaving || isLoading;

  // Jarak fisik sensor ke permukaan air (cm) yang bersesuaian dengan ambang persentase
  const currentDangerDistCm = Math.max(
    0,
    parseFloat((formValues.sensorHeightCm - (formValues.depthCm * formValues.dangerThresholdPercent / 100)).toFixed(1))
  );
  const currentWarnDistCm = Math.max(
    0,
    parseFloat((formValues.sensorHeightCm - (formValues.depthCm * formValues.warnThresholdPercent / 100)).toFixed(1))
  );

  const handleDistanceDirectChange = (type: 'danger' | 'warn', distCm: number) => {
    if (formValues.depthCm <= 0) return;
    const targetLevel = formValues.sensorHeightCm - distCm;
    const newPct = parseFloat(((targetLevel / formValues.depthCm) * 100).toFixed(1));
    if (type === 'danger') {
      const clampedPct = Math.max(1, Math.min(100, newPct));
      setFormValues((prev) => ({
        ...prev,
        dangerThresholdPercent: clampedPct,
        spillwayCrestPercent: clampedPct,
      }));
    } else {
      const clampedPct = Math.max(1, Math.min(99, newPct));
      setFormValues((prev) => ({
        ...prev,
        warnThresholdPercent: clampedPct,
      }));
    }
    setSaveStatus('idle');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-2.5 rounded-xl bg-sky-50/80 border border-sky-200/80 space-y-2">
        <div className="text-[11px] font-semibold text-sky-900">
          Preset Cepat Kalibrasi Perangkat
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => applyPreset(presetMaketDaratan15cm)}
            className="text-left px-2.5 py-2 rounded-lg bg-white hover:bg-sky-50 border border-sky-300 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <div className="text-[11px] font-bold text-sky-950 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Maket Demo (Daratan 15 cm · Siaga 20 cm)
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Sesuai setup hardware kamu: Daratan 15cm · Siaga 20cm</div>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => applyPreset(presetLabRig)}
            className="text-left px-2.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <div className="text-[11px] font-bold text-slate-900">Rig Akrilik Lab (100 cm)</div>
            <div className="text-[10px] text-slate-500">Skala penuh: Siaga 60% · Bahaya 80%</div>
          </button>
        </div>
      </div>

      {/* KALIBRASI CEPAT JARAK SENSOR KE DARATAN */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-50/90 to-sky-50/80 border border-amber-200/90 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Sliders size={13} className="text-amber-600" />
            <span>Kalibrasi Jarak Sensor ke Daratan (Dinamis)</span>
          </div>
          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
            Auto-Sync
          </span>
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed">
          Ukur langsung dengan penggaris jarak sensor ke bibir wadah (daratan). Sistem otomatis menyesuaikan ambang batas peringatan dan perhitungan luapan!
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-xs">
            <label className="text-[11px] font-bold text-rose-800 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Jarak Sensor ke Daratan (Bahaya/Banjir)
            </label>
            <div className="relative flex items-center">
              <input
                type="number"
                step={0.5}
                min={2}
                max={formValues.sensorHeightCm - 1}
                value={currentDangerDistCm}
                onChange={(e) => handleDistanceDirectChange('danger', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-12 py-1.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
              />
              <span className="absolute right-3 text-[11px] font-mono text-slate-400">cm</span>
            </div>
            <span className="text-[10px] text-slate-500">Air sejajar daratan jika jarak sensor &le; {currentDangerDistCm} cm (Buzzer ON)</span>
          </div>

          <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-xs">
            <label className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Jarak Sensor Ambang Siaga (Kuning)
            </label>
            <div className="relative flex items-center">
              <input
                type="number"
                step={0.5}
                min={currentDangerDistCm + 0.5}
                max={formValues.sensorHeightCm - 1}
                value={currentWarnDistCm}
                onChange={(e) => handleDistanceDirectChange('warn', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-12 py-1.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
              />
              <span className="absolute right-3 text-[11px] font-mono text-slate-400">cm</span>
            </div>
            <span className="text-[10px] text-slate-500">Status siaga jika jarak sensor {currentDangerDistCm} &ndash; {currentWarnDistCm} cm</span>
          </div>
        </div>

        <div className="p-2 rounded-lg bg-white/90 border border-slate-200/80 text-[11px] font-medium text-slate-700 flex items-center gap-2">
          <span className="text-emerald-700 font-bold">&gt; {currentWarnDistCm} cm: AMAN</span>
          <span className="text-slate-300">|</span>
          <span className="text-amber-700 font-bold">{currentDangerDistCm}&ndash;{currentWarnDistCm} cm: SIAGA</span>
          <span className="text-slate-300">|</span>
          <span className="text-rose-700 font-bold">&le; {currentDangerDistCm} cm: BAHAYA</span>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
          <Sliders size={13} className="text-slate-400" />
          <span>Dimensi Fisik Tangki Hulu (S1)</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Panjang" name="lengthCm" value={formValues.lengthCm} unit="cm" error={errors.lengthCm} onChange={handleChange} min={1} />
          <FieldInput label="Lebar" name="widthCm" value={formValues.widthCm} unit="cm" error={errors.widthCm} onChange={handleChange} min={1} />
          <FieldInput label="Kedalaman" name="depthCm" value={formValues.depthCm} unit="cm" error={errors.depthCm} onChange={handleChange} min={1} />
          <FieldInput label="Tinggi Pasang Sensor" name="sensorHeightCm" value={formValues.sensorHeightCm} unit="cm" hint=">= dalam" error={errors.sensorHeightCm} onChange={handleChange} min={1} />
        </div>
        <div className="mt-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Total Kapasitas Tangki:</span>
          <span className="font-mono font-bold text-slate-900">{capacity.toFixed(1)} Liter</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2.5">
          Ambang Batas Peringatan Dini
        </span>
        <div className="grid grid-cols-2 gap-3 mb-2.5">
          <FieldInput label="Siaga (Warning)" name="warnThresholdPercent" value={formValues.warnThresholdPercent} unit="%" error={errors.warnThresholdPercent} onChange={handleChange} min={1} max={99} />
          <FieldInput label="Bahaya (Danger)" name="dangerThresholdPercent" value={formValues.dangerThresholdPercent} unit="%" error={errors.dangerThresholdPercent} onChange={handleChange} min={1} max={100} />
        </div>

        <div className="relative h-2 bg-slate-100 rounded-full border border-slate-200 overflow-hidden my-2">
          <div className="absolute left-0 top-0 bottom-0 bg-emerald-500" style={{ width: `${formValues.warnThresholdPercent}%` }} />
          <div
            className="absolute top-0 bottom-0 bg-amber-500"
            style={{
              left: `${formValues.warnThresholdPercent}%`,
              width: `${Math.max(formValues.dangerThresholdPercent - formValues.warnThresholdPercent, 0)}%`,
            }}
          />
          <div className="absolute top-0 right-0 bottom-0 bg-rose-500" style={{ left: `${formValues.dangerThresholdPercent}%` }} />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-400">
          <span>0%</span>
          <span className="text-amber-700 font-semibold">{formValues.warnThresholdPercent}% Siaga</span>
          <span className="text-rose-700 font-semibold">{formValues.dangerThresholdPercent}% Bahaya</span>
          <span>100%</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2.5">
          Parameter Jarak 3-Sensor &amp; Hidraulika Datar
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          <FieldInput label="Jarak S1 → S2" name="distanceS1ToS2Cm" value={formValues.distanceS1ToS2Cm ?? 40} unit="cm" onChange={handleChange} min={5} />
          <FieldInput label="Jarak S2 → S3" name="distanceS2ToS3Cm" value={formValues.distanceS2ToS3Cm ?? 50} unit="cm" onChange={handleChange} min={5} />
          <FieldInput label="Bibir Tanggul" name="spillwayCrestPercent" value={formValues.spillwayCrestPercent ?? 70} unit="%" onChange={handleChange} min={20} max={99} />
          <FieldInput label="Lebar Dataran" name="floodplainWidthCm" value={formValues.floodplainWidthCm ?? 50} unit="cm" onChange={handleChange} min={10} />
          <FieldInput label="Kemiringan S0" name="channelSlope" value={formValues.channelSlope ?? 0.008} unit="m/m" step={0.001} onChange={handleChange} min={0.001} />
          <FieldInput label="Kekasaran n" name="manningN" value={formValues.manningN ?? 0.025} unit="n" step={0.005} onChange={handleChange} min={0.005} />
        </div>

        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2.5">
          Watchdog Sinyal Perangkat
        </span>
        <FieldInput label="Batas Waktu Terputus (Stale Timeout)" name="staleTimeoutSeconds" value={formValues.staleTimeoutSeconds} unit="dtk" error={errors.staleTimeoutSeconds} onChange={handleChange} min={5} />
      </div>

      {saveStatus === 'success' && (
        <div className="flex items-center gap-2 text-emerald-800 text-xs font-medium bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          <CheckCircle size={14} className="text-emerald-600 shrink-0" />
          <span>Pengaturan berhasil disimpan &amp; dikalibrasi ulang.</span>
        </div>
      )}
      {saveStatus === 'error' && (
        <div className="flex items-center gap-2 text-rose-800 text-xs font-medium bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          <AlertCircle size={14} className="text-rose-600 shrink-0" />
          <span>{saveError || 'Gagal menyimpan pengaturan.'}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={disabled}
        className={cn(
          'w-full flex items-center justify-center gap-2',
          'bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200',
          'text-white disabled:text-slate-400',
          'text-xs font-semibold rounded-lg px-4 py-2.5',
          'transition-all duration-150 shadow-xs cursor-pointer',
        )}
      >
        {disabled ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Menyimpan Pengaturan…</span>
          </>
        ) : (
          <>
            <Save size={14} />
            <span>Simpan &amp; Terapkan Kalibrasi</span>
          </>
        )}
      </button>
    </form>
  );
}
