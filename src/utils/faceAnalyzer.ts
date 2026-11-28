// MediaPipe Face Landmarker bootstrap + single-image inference.
// The wasm runtime is served from /wasm and the model from /models, both from
// this origin: no image data is ever sent anywhere.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import type { HeadPose, Landmark3 } from '../types';

export const MODEL_PATH = `${import.meta.env.BASE_URL}models/face_landmarker.task`;
export const WASM_PATH = `${import.meta.env.BASE_URL}wasm`;

const MAX_INFERENCE_DIMENSION = 1024;

export class NoFaceError extends Error {
  constructor() {
    super('No face detected in this image.');
    this.name = 'NoFaceError';
  }
}

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

async function createLandmarker(): Promise<FaceLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: {
      modelAssetPath: MODEL_PATH,
      delegate,
    },
    runningMode: 'IMAGE' as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  });

  try {
    return await FaceLandmarker.createFromOptions(fileset, options('GPU'));
  } catch {
    // Headless / software-rendered browsers have no usable WebGL context.
    return FaceLandmarker.createFromOptions(fileset, options('CPU'));
  }
}

export function loadFaceLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = createLandmarker();
  }
  return landmarkerPromise;
}

/**
 * Reads absolute rotation out of the 4×4 facial transformation matrix
 * (column-major, canonical face → camera). A frontal face maps to identity, so
 * the angle between the face basis vectors and the camera axes is the deviation
 * we care about. Signs are irrelevant for the 15° gate, so magnitudes are used.
 */
export function headPoseFromMatrix(data: ArrayLike<number> | undefined): HeadPose | null {
  if (!data || data.length < 16) return null;
  const at = (row: number, col: number) => Number(data[col * 4 + row]);
  const zx = at(0, 2);
  const zy = at(1, 2);
  const zz = at(2, 2);
  const xx = at(0, 0);
  const xy = at(1, 0);

  const deg = (rad: number) => Math.abs((rad * 180) / Math.PI);
  const yaw = deg(Math.atan2(Math.abs(zx), Math.abs(zz)));
  const pitch = deg(Math.atan2(Math.abs(zy), Math.abs(zz)));
  const roll = deg(Math.atan2(Math.abs(xy), Math.abs(xx)));

  if (![yaw, pitch, roll].every(Number.isFinite)) return null;
  return {
    yaw: Math.min(yaw, 90),
    pitch: Math.min(pitch, 90),
    roll: Math.min(roll, 90),
    fromMatrix: true,
  };
}

/** Landmark-only fallback used when the model returns no transformation matrix. */
export function headPoseFromLandmarks(landmarks: Landmark3[], width: number, height: number): HeadPose {
  const irisR = landmarks[468] ?? landmarks[133];
  const irisL = landmarks[473] ?? landmarks[362];
  const roll = Math.abs(
    Math.atan2((irisL.y - irisR.y) * height, (irisL.x - irisR.x) * width) * (180 / Math.PI),
  );
  const cheekR = landmarks[234];
  const cheekL = landmarks[454];
  const nose = landmarks[1];
  const mid = (cheekR.x + cheekL.x) / 2;
  const half = Math.max(Math.abs(cheekL.x - cheekR.x) / 2, 1e-6);
  const yaw = Math.min(Math.abs(Math.atan2((nose.x - mid) / half, 1)) * (180 / Math.PI) * 1.4, 90);
  return { yaw, pitch: 0, roll, fromMatrix: false };
}

export interface BlendshapeFlags {
  smiling: boolean;
  jawOpen: boolean;
  browRaised: boolean;
}

export interface FaceDetection {
  landmarks: Landmark3[];
  pose: HeadPose;
  flags: BlendshapeFlags;
}

function readFlags(categories: { categoryName: string; score: number }[] | undefined): BlendshapeFlags {
  const score = (name: string) => categories?.find((c) => c.categoryName === name)?.score ?? 0;
  return {
    smiling: Math.max(score('mouthSmileLeft'), score('mouthSmileRight')) > 0.28,
    jawOpen: score('jawOpen') > 0.22,
    browRaised: Math.max(score('browInnerUp'), score('browOuterUpLeft')) > 0.55,
  };
}

/** Downscales to a working canvas so inference stays fast on large camera files. */
function toInferenceCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const scale = Math.min(1, MAX_INFERENCE_DIMENSION / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function detectFace(
  source: CanvasImageSource,
  width: number,
  height: number,
): Promise<FaceDetection> {
  const landmarker = await loadFaceLandmarker();
  const canvas = toInferenceCanvas(source, width, height);
  const result = landmarker.detect(canvas);

  const landmarks = result.faceLandmarks?.[0];
  if (!landmarks || landmarks.length === 0) {
    throw new NoFaceError();
  }

  const matrix = result.facialTransformationMatrixes?.[0]?.data;
  const pose =
    headPoseFromMatrix(matrix) ?? headPoseFromLandmarks(landmarks as Landmark3[], width, height);

  return {
    landmarks: landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z })),
    pose,
    flags: readFlags(result.faceBlendshapes?.[0]?.categories as never),
  };
}

// ---------------------------------------------------------------------------
// image loading
// ---------------------------------------------------------------------------

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image. Use a JPG, PNG or WEBP portrait.');
  }

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { bitmap, width: bitmap.width, height: bitmap.height, name: file.name };
  } catch {
    // Safari < 15 and some HEIC decoders need the <img> path.
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not decode this image.'));
        img.src = url;
      });
      const bitmap = await createImageBitmap(image);
      return { bitmap, width: bitmap.width, height: bitmap.height, name: file.name };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
