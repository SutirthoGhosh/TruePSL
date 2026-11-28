import { useRef, useState } from 'react';

interface Props {
  onFile: (file: File) => void;
  onCamera?: () => void;
  busy?: boolean;
  compact?: boolean;
  title?: string;
  hint?: string;
}

export function UploadPanel({ onFile, onCamera, busy, compact, title, hint }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const pick = (file: File | undefined | null) => {
    if (!file) return;
    onFile(file);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        pick(event.dataTransfer.files?.[0]);
      }}
      onClick={() => inputRef.current?.click()}
      className={[
        'group relative cursor-pointer overflow-hidden rounded-[24px] border border-dashed text-center transition-colors duration-200',
        compact ? 'px-4 py-6' : 'px-5 py-8',
        over
          ? 'border-accent/60 bg-accent/[0.07]'
          : 'border-white/10 bg-panel hover:border-white/20',
      ].join(' ')}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(34,197,94,0.10),transparent_72%)]" />

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="hidden"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      <div className="relative flex flex-col items-center">
        <div
          className={[
            'flex items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-accent',
            compact ? 'h-10 w-10' : 'h-14 w-14',
          ].join(' ')}
        >
          <svg viewBox="0 0 24 24" fill="none" className={compact ? 'h-4 w-4' : 'h-5 w-5'}>
            <path
              d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className={compact ? 'mt-3 space-y-1' : 'mt-4 space-y-1'}>
          <p className={compact ? 'text-[12px] font-medium text-zinc-200' : 'text-[14px] font-medium text-white'}>
            {busy ? 'Working…' : (title ?? 'Add a front-facing photo')}
          </p>
          <p className="text-[10px] text-zinc-500">{hint ?? 'JPG · PNG · WEBP — stays on this device'}</p>
        </div>

        <div
          className="mt-4 flex w-full flex-wrap items-center justify-center gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          {onCamera && (
            <button type="button" onClick={onCamera} disabled={busy} className="btn btn-accent flex-1 py-3">
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                  d="M4 8.5A2.5 2.5 0 016.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0119 8.5v8A2.5 2.5 0 0116.5 19h-9A2.5 2.5 0 015 16.5v-8z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              Take photo
            </button>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={`btn py-3 ${onCamera ? 'flex-1' : 'w-full'}`}
          >
            Upload
          </button>
        </div>

        {!compact && (
          <div className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-white/[0.06] pt-4 text-left">
            {[
              ['01', 'Straight-on'],
              ['02', 'Even light'],
              ['03', 'No filter'],
            ].map(([n, head]) => (
              <div key={n} className="space-y-0.5">
                <p className="num text-[9.5px] text-accent">{n}</p>
                <p className="text-[10px] font-medium text-zinc-400">{head}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
