import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clamp } from '../lib/random';

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; hint?: string }[];
  label: string;
}) {
  return (
    <div className="field">
      <div className="field-label">{label}</div>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={value === o.id}
            className={`segment ${value === o.id ? 'is-on' : ''}`}
            onClick={() => onChange(o.id)}
            type="button"
            title={o.hint}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="field slider-field">
      <span className="field-label">
        {label}
        <span className="field-value">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--pct' as string]: `${pct}%` }}
      />
    </label>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button type="button" className={`toggle ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="toggle-copy">
        <span className="toggle-label">{label}</span>
        {hint ? <span className="toggle-hint">{hint}</span> : null}
      </span>
      <span className="toggle-track" aria-hidden>
        <span className="toggle-thumb" />
      </span>
    </button>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  maxLength,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {maxLength ? <span className="field-value">{value.length}/{maxLength}</span> : null}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={3}
        />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} />
      )}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function DropZone({
  onFiles,
  compact,
}: {
  onFiles: (files: FileList | File[]) => void;
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handle = useCallback(
    (files: FileList | null) => {
      if (files && files.length) onFiles(files);
    },
    [onFiles],
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.files;
      if (items && items.length) handle(items);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handle]);

  return (
    <div
      className={`dropzone ${over ? 'is-over' : ''} ${compact ? 'is-compact' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          handle(e.target.files);
          e.currentTarget.value = '';
        }}
      />
      <div className="dropzone-art" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <strong>{compact ? 'افزودن عکس دیگر' : 'عکس محصول را اینجا رها کن'}</strong>
      <span className="muted small">
        {compact ? 'JPG / PNG' : 'یا کلیک کن، یا Ctrl+V کن. عکس‌های گوشی هم قبول است.'}
      </span>
    </div>
  );
}

export function useDebounced<T>(value: T, delay = 220) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function useClampedNumber(initial: number, min: number, max: number) {
  const [v, setV] = useState(initial);
  const set = useCallback((n: number) => setV(clamp(n, min, max)), [min, max]);
  return useMemo(() => [v, set] as const, [v, set]);
}
