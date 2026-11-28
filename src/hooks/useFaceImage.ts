import { useCallback, useRef, useState } from 'react';
import type { HeadPose, Landmark3 } from '../types';
import {
  detectFace,
  loadImageFile,
  type BlendshapeFlags,
  type LoadedImage,
} from '../utils/faceAnalyzer';

export type AnalysisStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface FaceImageController {
  status: AnalysisStatus;
  stage: string;
  error: string | null;
  image: LoadedImage | null;
  landmarks: Landmark3[] | null;
  pose: HeadPose | null;
  flags: BlendshapeFlags | null;
  load: (file: File) => Promise<void>;
  reset: () => void;
  updateLandmark: (index: number, x: number, y: number) => void;
  resetLandmarks: () => void;
  isAdjusted: boolean;
}

/**
 * Owns one photo end-to-end: decode → landmark inference → editable landmark state.
 * Nothing is uploaded; the file is read with createImageBitmap and analysed in-tab.
 */
export function useFaceImage(): FaceImageController {
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [landmarks, setLandmarks] = useState<Landmark3[] | null>(null);
  const [pose, setPose] = useState<HeadPose | null>(null);
  const [flags, setFlags] = useState<BlendshapeFlags | null>(null);
  const [isAdjusted, setIsAdjusted] = useState(false);

  const runId = useRef(0);
  const original = useRef<Landmark3[] | null>(null);
  const currentImage = useRef<LoadedImage | null>(null);

  const reset = useCallback(() => {
    runId.current += 1;
    currentImage.current?.bitmap.close();
    currentImage.current = null;
    original.current = null;
    setStatus('idle');
    setStage('');
    setError(null);
    setImage(null);
    setLandmarks(null);
    setPose(null);
    setFlags(null);
    setIsAdjusted(false);
  }, []);

  const load = useCallback(async (file: File) => {
    const id = runId.current + 1;
    runId.current = id;
    const isStale = () => runId.current !== id;

    setStatus('loading');
    setError(null);
    setStage('Decoding image');
    setLandmarks(null);
    setPose(null);
    setFlags(null);
    setIsAdjusted(false);

    try {
      const loaded = await loadImageFile(file);
      if (isStale()) {
        loaded.bitmap.close();
        return;
      }
      currentImage.current?.bitmap.close();
      currentImage.current = loaded;
      setImage(loaded);
      setStage('Loading face model (local wasm)');

      const detection = await detectFace(loaded.bitmap, loaded.width, loaded.height);
      if (isStale()) return;

      original.current = detection.landmarks;
      setLandmarks(detection.landmarks);
      setPose(detection.pose);
      setFlags(detection.flags);
      setStage('');
      setStatus('ready');
    } catch (err) {
      if (isStale()) return;
      setStatus('error');
      setStage('');
      setError(
        err instanceof Error
          ? err.message
          : 'Face analysis failed. Try a different, well-lit portrait.',
      );
    }
  }, []);

  const updateLandmark = useCallback((index: number, x: number, y: number) => {
    setLandmarks((prev) => {
      if (!prev) return prev;
      const next = prev.slice();
      const point = next[index];
      if (!point) return prev;
      next[index] = { ...point, x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
      return next;
    });
    setIsAdjusted(true);
  }, []);

  const resetLandmarks = useCallback(() => {
    if (!original.current) return;
    setLandmarks(original.current);
    setIsAdjusted(false);
  }, []);

  return {
    status,
    stage,
    error,
    image,
    landmarks,
    pose,
    flags,
    load,
    reset,
    updateLandmark,
    resetLandmarks,
    isAdjusted,
  };
}
