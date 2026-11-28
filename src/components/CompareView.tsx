import { useMemo, useState } from 'react';
import { useFaceImage } from '../hooks/useFaceImage';
import { computeAnalysis, type Analysis } from '../utils/pslMath';
import { CameraCapture } from './CameraCapture';
import { LandmarkCanvas, DEFAULT_OVERLAYS } from './LandmarkCanvas';
import { UploadPanel } from './UploadPanel';

const MESH_ONLY = {
  ...DEFAULT_OVERLAYS,
  thirds: true,
  widths: false,
  canthal: false,
  handles: false,
};

const signed = (value: number, decimals: number, unit = '') => {
  const text = Math.abs(value).toFixed(decimals);
  if (Math.abs(value) < 10 ** -decimals / 2) return `0${unit}`;
  return `${value > 0 ? '+' : '−'}${text}${unit}`;
};

function Slot({
  label,
  controller,
  onCamera,
}: {
  label: string;
  controller: ReturnType<typeof useFaceImage>;
  onCamera?: () => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium uppercase tracking-label text-zinc-500">{label}</p>
        {controller.status === 'ready' && (
          <span className="text-[9.5px] font-medium uppercase tracking-label text-accent">ready</span>
        )}
      </div>

      {controller.image ? (
        <div className="space-y-2">
          <LandmarkCanvas
            image={controller.image.bitmap}
            imageWidth={controller.image.width}
            imageHeight={controller.image.height}
            landmarks={controller.landmarks}
            overlays={MESH_ONLY}
          />
          <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500">
            <span className="max-w-[65%] truncate">{controller.image.name}</span>
            <button
              type="button"
              className="rounded-full border border-white/10 px-2.5 py-1 text-[9.5px] uppercase tracking-[0.1em] text-zinc-400 transition-colors hover:text-accent"
              onClick={controller.reset}
            >
              clear
            </button>
          </div>
        </div>
      ) : (
        <UploadPanel
          compact
          busy={controller.status === 'loading'}
          onFile={controller.load}
          onCamera={onCamera}
          title={controller.status === 'loading' ? (controller.stage || 'Working…') : 'Add photo'}
          hint={controller.error ?? 'Drop or browse'}
        />
      )}
      {controller.error && controller.image && (
        <p className="text-[11px] text-rose-300">{controller.error}</p>
      )}
    </div>
  );
}

export function CompareView() {
  const a = useFaceImage();
  const b = useFaceImage();
  const [cameraFor, setCameraFor] = useState<'a' | 'b' | null>(null);

  const analysisA = useMemo<Analysis | null>(
    () =>
      a.landmarks && a.image
        ? computeAnalysis({ landmarks: a.landmarks, width: a.image.width, height: a.image.height })
        : null,
    [a.landmarks, a.image],
  );
  const analysisB = useMemo<Analysis | null>(
    () =>
      b.landmarks && b.image
        ? computeAnalysis({ landmarks: b.landmarks, width: b.image.width, height: b.image.height })
        : null,
    [b.landmarks, b.image],
  );

  const pslDelta = analysisA && analysisB ? analysisB.psl - analysisA.psl : 0;

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-semibold text-white">Compare</p>
          <span className="text-[10px] text-zinc-500">A / B delta</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Slot label="Photo A" controller={a} onCamera={() => setCameraFor('a')} />
          <Slot label="Photo B" controller={b} onCamera={() => setCameraFor('b')} />
        </div>

        {(analysisA || analysisB) && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/[0.06] pt-3">
            <div>
              <p className="text-[9.5px] uppercase tracking-label text-zinc-500">A · PSL</p>
              <p className="num mt-1 text-[22px] font-semibold text-white">
                {analysisA ? analysisA.psl.toFixed(1) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[9.5px] uppercase tracking-label text-zinc-500">B · PSL</p>
              <p className="num mt-1 text-[22px] font-semibold text-accent">
                {analysisB ? analysisB.psl.toFixed(1) : '—'}
              </p>
            </div>
          </div>
        )}
      </div>

      {analysisA && analysisB && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
            <div>
              <p className="text-[12px] font-semibold text-white">Delta · B vs A</p>
              <p className="mt-0.5 text-[10px] text-zinc-500">Hold everything else constant</p>
            </div>
            <span
              className={`num rounded-full px-2.5 py-1 text-[11px] ${
                pslDelta > 0
                  ? 'bg-accent/15 text-accent'
                  : pslDelta < 0
                    ? 'bg-rose-500/15 text-rose-300'
                    : 'bg-white/[0.06] text-zinc-400'
              }`}
            >
              {signed(pslDelta, 1)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[430px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Metric', 'A', 'B', 'Δ', 'Δ score'].map((head, i) => (
                    <th
                      key={head}
                      className={`px-3 py-2 text-[9px] font-medium uppercase tracking-label text-zinc-500 ${
                        i > 0 ? 'text-right' : ''
                      }`}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analysisA.metrics.map((metricA, index) => {
                  const metricB = analysisB.metrics[index];
                  const deltaValue = metricB.value - metricA.value;
                  const deltaScore = metricB.subScore - metricA.subScore;
                  return (
                    <tr key={metricA.spec.id} className="border-b border-white/[0.04] last:border-b-0">
                      <td className="px-3 py-2.5">
                        <p className="text-[11.5px] text-zinc-200">{metricA.spec.shortLabel}</p>
                        <p className="mt-0.5 text-[9px] text-zinc-600">ideal {metricA.idealLabel}</p>
                      </td>
                      <td className="num px-3 py-2.5 text-right text-[11.5px] text-zinc-400">
                        {metricA.formatted}
                      </td>
                      <td className="num px-3 py-2.5 text-right text-[11.5px] text-white">
                        {metricB.formatted}
                      </td>
                      <td
                        className={`num px-3 py-2.5 text-right text-[11.5px] ${
                          Math.abs(deltaValue) < 10 ** -metricA.spec.decimals / 2
                            ? 'text-zinc-600'
                            : 'text-zinc-200'
                        }`}
                      >
                        {signed(deltaValue, metricA.spec.decimals, metricA.spec.unit)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`num text-[11px] ${
                            deltaScore > 0.05
                              ? 'text-accent'
                              : deltaScore < -0.05
                                ? 'text-rose-300'
                                : 'text-zinc-500'
                          }`}
                        >
                          {signed(deltaScore, 1)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
            <span className="text-[9.5px] uppercase tracking-label text-zinc-500">Overall</span>
            <span className="num text-[11px] text-zinc-300">
              {analysisA.overallSubScore.toFixed(1)} → {analysisB.overallSubScore.toFixed(1)}
              <span className="ml-2 text-zinc-500">
                {signed(analysisB.overallSubScore - analysisA.overallSubScore, 1)}
              </span>
            </span>
          </div>
        </div>
      )}

      {!analysisA && !analysisB && (
        <p className="text-center text-[10px] uppercase tracking-label text-zinc-600">
          Load both photos to unlock the delta table
        </p>
      )}

      {cameraFor && (
        <CameraCapture
          onClose={() => setCameraFor(null)}
          onCapture={(file) => {
            const target = cameraFor;
            setCameraFor(null);
            void (target === 'a' ? a : b).load(file);
          }}
        />
      )}
    </div>
  );
}
