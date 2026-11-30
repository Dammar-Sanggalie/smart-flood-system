// ──────────────────────────────────────────────────
// components/TankConfigForm.tsx — Kalibrasi Geometri & Hidraulika 3-Sensor (Shadcn UI)
// ──────────────────────────────────────────────────
'use client';

import { useState, useEffect } from 'react';
import { Save, AlertCircle, CheckCircle, Sliders, RotateCcw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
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
        <Label className="text-xs font-semibold text-slate-700 truncate">{label}</Label>
        {hint && <span className="text-[10px] text-slate-400 font-medium shrink-0">({hint})</span>}
      </div>
      <div className="relative flex items-center">
        <Input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(name, parseFloat(e.target.value) || 0)}
          className={cn(error && 'border-destructive focus-visible:ring-destructive')}
        />
        <span className="absolute right-3 text-[11px] text-slate-400 font-medium pointer-events-none">
          {unit}
        </span>
      </div>
      {error && (
        <p className="text-[11px] text-destructive flex items-center gap-1 font-medium mt-0.5">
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

  const presetMaketDaratan20cm: TankConfig = {
    lengthCm: 35,
    widthCm: 25,
    depthCm: 30,
    sensorHeightCm: 30,
    sensorHeightS2Cm: 30,
    sensorHeightS3Cm: 30,
    distanceS1ToS2Cm: 20,
    distanceS2ToS3Cm: 30,
    spillwayCrestPercent: 33.3, // 10 cm dari dasar = 20 cm dari sensor (Bahaya)
    floodplainWidthCm: 25,
    channelSlope: 0.008,
    manningN: 0.025,
    warnThresholdPercent: 16.7, // 5 cm dari dasar = 25 cm dari sensor (Siaga)
    dangerThresholdPercent: 33.3, // 10 cm dari dasar = 20 cm dari sensor (Bahaya / Sejajar Daratan)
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

  const currentDangerDistCm = Math.max(
    0,
    parseFloat((formValues.sensorHeightCm - (formValues.depthCm * formValues.dangerThresholdPercent / 100)).toFixed(1))
  );
  const currentWarnDistCm = Math.max(
    0,
    parseFloat((formValues.sensorHeightCm - (formValues.depthCm * formValues.warnThresholdPercent / 100)).toFixed(1))
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1-Click Calibration Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-slate-700">Preset Kalibrasi 1-Klik</Label>
          <Badge variant="outline" className="text-[10px] font-mono text-slate-500">
            Kapasitas: {capacity.toFixed(0)} Liter
          </Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => applyPreset(presetMaketDaratan20cm)}
            disabled={disabled}
            className="justify-start h-auto py-2.5 px-3 border-sky-200 bg-sky-50/50 hover:bg-sky-50 hover:border-sky-300 text-left"
          >
            <div>
              <p className="font-bold text-xs text-sky-900">Preset Maket Daratan Desa (&le; 20 cm)</p>
              <p className="text-[11px] text-sky-700 mt-0.5">
                Kedalaman 30cm · Tanggul 20cm · Siaga 25cm · Sungai ke Desa 1km
              </p>
            </div>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => applyPreset(presetLabRig)}
            disabled={disabled}
            className="justify-start h-auto py-2.5 px-3 border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 text-left"
          >
            <div>
              <p className="font-bold text-xs text-slate-800">Preset Lab Rig (100 cm)</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dimensi uji 1m × 0.5m · Tanggul 70cm · 500L
              </p>
            </div>
          </Button>
        </div>
      </div>

      <Separator />

      {/* Geometri Fisik Tangki */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Sliders size={13} className="text-sky-500" />
          Dimensi Penampang &amp; Ketinggian Sensor
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <FieldInput
            label="Panjang"
            name="lengthCm"
            value={formValues.lengthCm}
            unit="cm"
            error={errors.lengthCm}
            onChange={handleChange}
            min={1}
            max={1000}
          />
          <FieldInput
            label="Lebar"
            name="widthCm"
            value={formValues.widthCm}
            unit="cm"
            error={errors.widthCm}
            onChange={handleChange}
            min={1}
            max={1000}
          />
          <FieldInput
            label="Kedalaman"
            name="depthCm"
            value={formValues.depthCm}
            unit="cm"
            error={errors.depthCm}
            onChange={handleChange}
            min={1}
            max={1000}
          />
          <FieldInput
            label="Tinggi Sensor"
            name="sensorHeightCm"
            value={formValues.sensorHeightCm}
            unit="cm"
            error={errors.sensorHeightCm}
            onChange={handleChange}
            min={1}
            max={1000}
            hint="Ke dasar"
          />
        </div>
      </div>

      <Separator />

      {/* Ambang Batas Siaga & Bahaya */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Ambang Batas Status Air (Hybrid)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-amber-900">Batas Siaga (Kuning)</Label>
              <Badge variant="warning" className="text-[11px] font-mono">
                Jarak: {currentWarnDistCm} cm
              </Badge>
            </div>
            <Slider
              value={[formValues.warnThresholdPercent]}
              min={1}
              max={95}
              step={0.5}
              onValueChange={([val]) => handleChange('warnThresholdPercent', val)}
              className="py-1"
            />
            <div className="flex justify-between text-[11px] text-amber-700 font-mono">
              <span>{formValues.warnThresholdPercent.toFixed(1)}% isi</span>
              <span>Air: {((formValues.depthCm * formValues.warnThresholdPercent) / 100).toFixed(1)} cm</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-rose-900">Batas Bahaya (Merah)</Label>
              <Badge variant="danger" className="text-[11px] font-mono">
                Jarak: {currentDangerDistCm} cm
              </Badge>
            </div>
            <Slider
              value={[formValues.dangerThresholdPercent]}
              min={5}
              max={99}
              step={0.5}
              onValueChange={([val]) => handleChange('dangerThresholdPercent', val)}
              className="py-1"
            />
            <div className="flex justify-between text-[11px] text-rose-700 font-mono">
              <span>{formValues.dangerThresholdPercent.toFixed(1)}% isi</span>
              <span>Air: {((formValues.depthCm * formValues.dangerThresholdPercent) / 100).toFixed(1)} cm</span>
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Jarak Antar Sensor & Parameter Manning */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Jarak Antar-Pos Sungai Desa &amp; Parameter Aliran
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <FieldInput
            label="Jarak Desa A ke B"
            name="distanceS1ToS2Cm"
            value={formValues.distanceS1ToS2Cm ?? 40}
            unit="cm"
            hint="S1 → S2"
            onChange={handleChange}
            min={5}
            max={500}
          />
          <FieldInput
            label="Jarak Desa B ke C"
            name="distanceS2ToS3Cm"
            value={formValues.distanceS2ToS3Cm ?? 50}
            unit="cm"
            hint="S2 → S3"
            onChange={handleChange}
            min={5}
            max={500}
          />
          <FieldInput
            label="Lebar Dataran"
            name="floodplainWidthCm"
            value={formValues.floodplainWidthCm ?? 50}
            unit="cm"
            onChange={handleChange}
            min={5}
            max={500}
          />
          <FieldInput
            label="Manning n"
            name="manningN"
            value={formValues.manningN ?? 0.025}
            unit="n"
            step={0.001}
            onChange={handleChange}
            min={0.01}
            max={0.1}
          />
        </div>
      </div>

      {saveStatus === 'success' && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle size={15} className="text-emerald-600 shrink-0" />
          <span>Pengaturan kalibrasi berhasil disimpan ke database!</span>
        </div>
      )}

      {saveStatus === 'error' && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle size={15} className="text-rose-600 shrink-0" />
          <span>{saveError || 'Gagal menyimpan pengaturan.'}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="submit"
          disabled={disabled}
          className="gap-2 px-5 py-2 font-bold"
        >
          <Save size={14} />
          <span>{isSaving ? 'Menyimpan…' : 'Simpan Pengaturan Kalibrasi'}</span>
        </Button>
      </div>
    </form>
  );
}
