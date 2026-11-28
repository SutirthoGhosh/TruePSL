import { useCallback, useEffect, useRef, useState } from 'react';

type Status = 'starting' | 'live' | 'blocked';

interface Props {
  onCapture: (file: File) => void;
  onClose: () => void;
}

/**
 * In-app camera. The stream is decoded locally into a canvas frame and handed
 * back as the same File the upload path expects — so the camera adds no new
 * upload surface, and requires no server.
 */
export function CameraCapture({ onCapture, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<Status>('starting');
  const [message, setMessage] = useState('');
  const [mirrored, setMirrored] = useState(true);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [cameraCount, setCameraCount] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [flash, setFlash] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setStatus('starting');
      setMessage('');
      stopStream();

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('blocked');
        setMessage(
          'This browser exposes no camera API. Camera capture needs HTTPS (or localhost) — the deployed site has it.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: facing,
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          void video.play().catch(() => undefined);
        }
        setStatus('live');

        navigator.mediaDevices
          .enumerateDevices?.()
          .then((list) => {
            const count = list.filter((device) => device.kind === 'videoinput').length;
            if (!cancelled && count > 0) setCameraCount(count);
          })
          .catch(() => undefined);
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : '';
        setStatus('blocked');
        setMessage(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Camera access was blocked. Allow the camera from your browser’s address-bar permissions, then retry. If this is an embedded preview, open the site in its own tab first.'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'No camera was found on this device. Upload a photo instead.'
              : 'The camera could not start. Check that no other app is using it, then retry.',
        );
      }
    };

    void run();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facing, attempt, stopStream]);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || capturing) return;

    setCapturing(true);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setCapturing(false);
      return;
    }

    if (mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setFlash(true);
    canvas.toBlob(
      (blob) => {
        setFlash(false);
        setCapturing(false);
        if (!blob) return;
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        onCapture(new File([blob], `camera-${stamp}.jpg`, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.94,
    );
  }, [capturing, mirrored, onCapture]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.code === 'Space' && status === 'live') {
        event.preventDefault();
        capture();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capture, onClose, status]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Camera capture"
    >
      <div className="w-full max-w-3xl animate-rise overflow-hidden rounded-[24px] border border-hairline bg-panel shadow-[0_50px_140px_-50px_rgba(0,0,0,1)]">
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <div className="min-w-0">
            <p className="label">Camera</p>
            <p className="mt-0.5 truncate text-[11px] text-zinc-500">
              Frames are decoded in this tab — nothing leaves the device
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={[
                'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-label',
                status === 'live'
                  ? 'border-accent/40 bg-accent/10 text-accent'
                  : 'border-hairline text-zinc-600',
              ].join(' ')}
            >
              <span
                className={[
                  'h-1.5 w-1.5',
                  status === 'live' ? 'animate-pulse bg-accent' : 'bg-zinc-600',
                ].join(' ')}
              />
              {status === 'live' ? 'live' : status === 'starting' ? 'starting' : 'blocked'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-colors hover:text-white"
              aria-label="Close camera"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-black sm:aspect-video">
          <video
            ref={videoRef}
            className={[
              'h-full w-full object-cover transition-opacity duration-500',
              mirrored ? '-scale-x-100' : '',
              status === 'live' ? 'opacity-100' : 'opacity-0',
            ].join(' ')}
            autoPlay
            playsInline
            muted
          />

          {/* framing guides */}
          {status === 'live' && (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-x-[18%] inset-y-[8%] rounded-[50%] border border-dashed border-white/25" />
              <div className="absolute inset-x-[18%] top-1/3 h-px bg-white/15" />
              <div className="absolute inset-x-[18%] top-2/3 h-px bg-white/15" />
              <div className="absolute inset-y-[8%] left-1/2 w-px bg-white/[0.08]" />
              {[
                'left-3 top-3 border-l border-t',
                'right-3 top-3 border-r border-t',
                'left-3 bottom-3 border-b border-l',
                'right-3 bottom-3 border-b border-r',
              ].map((position) => (
                <span
                  key={position}
                  className={`absolute h-5 w-5 border-accent/50 ${position}`}
                />
              ))}
              <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-8">
                <p className="text-center font-mono text-[9.5px] uppercase tracking-label text-zinc-300">
                  Center your face · eyes level · neutral expression
                </p>
              </div>
            </div>
          )}

          {status === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="h-7 w-7 animate-spin border border-hairline border-t-accent" />
              <p className="font-mono text-[10px] uppercase tracking-label text-zinc-500">
                Requesting camera
              </p>
            </div>
          )}

          {status === 'blocked' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/40 bg-amber-400/[0.07]">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-amber-300" fill="none">
                  <path
                    d="M4 8.5A2.5 2.5 0 016.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0119 8.5v8A2.5 2.5 0 0116.5 19h-9A2.5 2.5 0 015 16.5v-8z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </div>
              <p className="max-w-sm text-[12.5px] leading-relaxed text-zinc-300">{message}</p>
              <button type="button" className="btn py-2" onClick={() => setAttempt((n) => n + 1)}>
                Retry camera
              </button>
            </div>
          )}

          <div
            className={[
              'pointer-events-none absolute inset-0 bg-white transition-opacity',
              flash ? 'opacity-70 duration-0' : 'opacity-0 duration-500',
            ].join(' ')}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMirrored((prev) => !prev)}
              className={[
                'rounded-full border px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.1em] transition-colors',
                mirrored
                  ? 'border-accent/60 bg-accent/10 text-accent'
                  : 'border-hairline text-zinc-500 hover:text-zinc-300',
              ].join(' ')}
            >
              Mirror
            </button>
            {cameraCount > 1 && (
              <button
                type="button"
                onClick={() => setFacing((prev) => (prev === 'user' ? 'environment' : 'user'))}
                className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-500 transition-colors hover:text-zinc-300"
              >
                Switch lens
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[9.5px] uppercase tracking-label text-zinc-600 sm:block">
              space to shoot
            </span>
            <button
              type="button"
              onClick={capture}
              disabled={status !== 'live' || capturing}
              className="group relative flex h-12 w-12 items-center justify-center rounded-full border border-accent/60 bg-accent/10 transition-all hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Take photo"
            >
              <span className="h-8 w-8 rounded-full border border-accent/70 bg-accent/25 transition-transform group-hover:scale-95 group-active:scale-90" />
            </button>
            <button type="button" className="btn py-2" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
