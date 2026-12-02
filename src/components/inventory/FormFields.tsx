'use client';
// Shared form controls for the inventory modals: warranty picker and the
// image URL / local upload field (uploads are downscaled to a compact JPEG
// data URL so they stay well under the ~300KB realtime-database budget).
import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2 } from 'lucide-react';
import { Field, Input, Select, WatchImage } from '@/components/ui/primitives';
import { cn } from '@/lib/format';

export const MAX_IMAGE_BYTES = 300 * 1024;
const PRESET_WARRANTIES = [6, 12, 24] as const;

/** Approximate decoded byte size of a data URL. */
export const dataUrlBytes = (url: string) => {
  if (!url.startsWith('data:')) return 0;
  const base64 = url.slice(url.indexOf(',') + 1);
  return Math.floor((base64.length * 3) / 4);
};

const formatKB = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The selected file could not be read as an image.'));
    img.src = src;
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

/** Downscale + JPEG-compress until the data URL fits within MAX_IMAGE_BYTES. */
async function compressImage(file: File): Promise<string> {
  const original = await readAsDataUrl(file);
  if (file.size <= MAX_IMAGE_BYTES && file.type !== 'image/bmp') return original;
  const img = await loadImage(original);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image compression is not supported in this browser.');
  for (const maxDim of [900, 720, 560, 420]) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (dataUrlBytes(url) <= MAX_IMAGE_BYTES) return url;
    }
  }
  throw new Error(`Image is too large even after compression (limit ${formatKB(MAX_IMAGE_BYTES)}). Please choose a smaller photo.`);
}

export function WarrantyField({ value, onChange, error }: { value: number; onChange: (v: number) => void; error?: string | null }) {
  const isPreset = (PRESET_WARRANTIES as readonly number[]).includes(value);
  const [custom, setCustom] = useState(!isPreset);
  return (
    <Field label="Warranty (Months)" error={error} hint={custom ? '0–60 months' : undefined}>
      <div className={custom ? 'grid grid-cols-2 gap-2' : undefined}>
        <Select
          aria-label="Warranty preset"
          value={custom ? 'custom' : String(value)}
          onChange={(e) => {
            if (e.target.value === 'custom') {
              setCustom(true);
            } else {
              setCustom(false);
              onChange(Number(e.target.value));
            }
          }}
        >
          {PRESET_WARRANTIES.map((m) => (
            <option key={m} value={m}>
              {m} Months
            </option>
          ))}
          <option value="custom">Custom…</option>
        </Select>
        {custom && (
          <Input
            aria-label="Custom warranty months"
            type="number"
            min={0}
            max={60}
            step={1}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          />
        )}
      </div>
    </Field>
  );
}

export function ImageField({
  value,
  onChange,
  onError,
  alt
}: {
  value: string;
  onChange: (v: string) => void;
  onError: (message: string) => void;
  alt: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const isData = value.startsWith('data:');
  const bytes = dataUrlBytes(value);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError('Please choose an image file (JPG, PNG or WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      onError('Image files larger than 12 MB are not supported.');
      return;
    }
    setBusy(true);
    try {
      onChange(await compressImage(file));
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="grid grid-cols-[88px_1fr] gap-3 items-start">
      <div className="w-[88px] h-[88px] rounded-xl overflow-hidden border border-slate-200 bg-amber-50 relative">
        <WatchImage src={value || undefined} alt={alt || 'Watch preview'} className="w-full h-full object-cover" />
        {busy && <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-[10px] font-bold text-amber-700">Compressing…</div>}
      </div>
      <div className="space-y-2 min-w-0">
        <Field label="Watch Image URL" hint={isData ? `Uploaded photo • ${formatKB(bytes)} (max ${formatKB(MAX_IMAGE_BYTES)})` : 'Paste an https:// image link or upload a photo'}>
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <Input
              type="url"
              placeholder="https://images.example.com/watch.jpg"
              value={isData ? '' : value}
              disabled={isData}
              onChange={(e) => onChange(e.target.value)}
              className="pl-8"
            />
          </div>
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            id="watch-image-upload"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <label
            htmlFor="watch-image-upload"
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition',
              'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900',
              busy && 'opacity-50 pointer-events-none'
            )}
          >
            <ImagePlus className="w-3 h-3" /> Upload Photo
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 hover:bg-slate-100"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
