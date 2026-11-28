import { useRef, useState } from 'react';

interface Props {
  onFile: (file: File) => void;
  onCamera?: () => void;
  busy?: boolean;
  compact?: boolean;
  title?: string;
  hint?: string;
  /** `poster` renders the rotated paper sticker used on the Analyze hero. */
  variant?: 'default' | 'poster';
}

export function UploadPanel({
  onFile,
  onCamera,
  busy,
  compact,
  title,
  hint,
  variant = 'default',
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const pick = (file: File | undefined | null) => {
    if (!file) return;
    onFile(file);
  };

  const dragHandlers = {
    onDragOver: (event: React.DragEvent) => {
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      setOver(false);
      pick(event.dataTransfer.files?.[0]);
    },
  };

  if (variant === 'poster') {
    return (
      <div
        {...dragHandlers}
        onClick={() => inputRef.current?.click()}
        className={[
          'pst-sticker relative cursor-pointer border-2 border-coal bg-paper px-6 pb-[22px] pt-[26px] text-coal shadow-[10px_10px_0_#FF5A1F]',
          over ? 'outline outline-2 outline-coal' : '',
        ].join(' ')}
      >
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

        <div className="mb-3.5 flex h-12 w-12 items-center justify-center bg-coal text-lime">
          <svg viewBox="0 0 24 24" fill="none" className="h-[22px] w-[22px]">
            <path
              d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p className="pst-cond mb-2 text-[34px] leading-none">
          {busy ? 'Working…' : (title ?? 'Add a front-facing photo')}
        </p>
        <p className="micro mb-4 leading-[1.6] tracking-[0.1em] text-[#444]">
          {hint ?? 'JPG, PNG or WEBP — stays on this device'}
        </p>

        <div className="flex gap-2" onClick={(event) => event.stopPropagation()}>
          {onCamera && (
            <button
              type="button"
              onClick={onCamera}
              disabled={busy}
              className="pst-btn pst-btn-dark pst-btn-ac micro flex flex-1 items-center justify-center gap-1.5 px-2 py-3"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                  d="M4 8.5A2.5 2.5 0 016.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0119 8.5v8A2.5 2.5 0 0116.5 19h-9A2.5 2.5 0 015 16.5v-8z"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="2" />
              </svg>
              Take photo
            </button>
          )}
          <button
            type="button"
            className="pst-btn pst-btn-dark micro flex flex-1 items-center justify-center px-2 py-3"
          >
            Upload
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {['Front-facing', 'Even light', 'No filter'].map((tag, index) => (
            <span
              key={tag}
              className={[
                'border-[1.5px] border-coal px-2 py-[5px] text-[9.5px] uppercase tracking-[0.12em]',
                index === 0 ? 'bg-lime' : '',
              ].join(' ')}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      {...dragHandlers}
      onClick={() => inputRef.current?.click()}
      className={[
        'group relative cursor-pointer overflow-hidden border transition-colors duration-200',
        compact ? 'rounded-2xl px-4 py-6' : 'rounded-[20px] px-6 py-8 sm:px-8 sm:py-10',
        over
          ? 'border-white/30 bg-white/[0.07]'
          : 'border-white/[0.08] bg-panel hover:border-white/[0.16]',
      ].join(' ')}
    >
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

      <div className="relative flex flex-col items-center text-center">
        <div
          className={[
            'flex items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-inset ring-white/10 transition-colors group-hover:bg-white/[0.1]',
            compact ? 'h-10 w-10' : 'h-12 w-12',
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

        <p
          className={[
            'font-semibold tracking-[-0.01em] text-white',
            compact ? 'mt-3 text-[15px]' : 'mt-4 text-[17px]',
          ].join(' ')}
        >
          {busy ? 'Working…' : (title ?? 'Add a front-facing photo')}
        </p>
        <p className={compact ? 'mt-1 text-[12px] text-[#86868B]' : 'mt-1.5 text-[13px] text-[#86868B]'}>
          {hint ?? 'JPG, PNG or WEBP — stays on this device'}
        </p>

        <div
          className={compact ? 'mt-4 flex w-full flex-col gap-2' : 'mt-5 flex w-full gap-2.5'}
          onClick={(event) => event.stopPropagation()}
        >
          {onCamera && (
            <button
              type="button"
              onClick={onCamera}
              disabled={busy}
              className={[
                'btn btn-accent',
                compact ? 'w-full py-2.5' : 'flex-1 py-3',
              ].join(' ')}
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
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
            className={[
              'btn',
              compact ? 'w-full py-2.5' : onCamera ? 'flex-1 py-3' : 'w-full py-3',
            ].join(' ')}
          >
            Upload
          </button>
        </div>

        {!compact && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-white/[0.07] pt-5 text-[12px] text-[#6E6E73]">
            <span>Front-facing</span>
            <span className="h-1 w-1 rounded-full bg-white/20" />
            <span>Even light</span>
            <span className="h-1 w-1 rounded-full bg-white/20" />
            <span>No filter</span>
          </div>
        )}
      </div>
    </div>
  );
}
