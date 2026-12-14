// A still frame from a video, made in the browser before upload. It stands in
// for the video until it loads, where autoplay is blocked (Low Power Mode),
// and in link previews.

const MAX_WIDTH = 1280;
const JPEG_QUALITY = 0.8;
// Past the first second, a frame is rarely a black fade-in.
const FRAME_AT_S = 1;
const GIVE_UP_MS = 8000;

// Scales to fit `maxWidth`, never up.
export function posterSize(
  width: number,
  height: number,
  maxWidth = MAX_WIDTH,
): { width: number; height: number } {
  if (!width || !height) return { width: 0, height: 0 };
  const scale = Math.min(1, maxWidth / width);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

// Where to look: a second in, or the middle of a shorter clip.
export function posterTime(duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(FRAME_AT_S, duration / 2);
}

/**
 * Returns a JPEG of one frame, or null if the browser can't make one. Never
 * throws: a missing poster must not fail the upload.
 */
export function captureVideoPoster(file: File): Promise<Blob | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;

    const finish = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(blob);
    };
    const timer = window.setTimeout(() => finish(null), GIVE_UP_MS);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onerror = () => finish(null);
    video.onloadeddata = () => {
      video.currentTime = posterTime(video.duration);
    };
    video.onseeked = () => {
      const { width, height } = posterSize(video.videoWidth, video.videoHeight);
      if (!width || !height) return finish(null);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return finish(null);
      context.drawImage(video, 0, 0, width, height);
      canvas.toBlob((blob) => finish(blob), 'image/jpeg', JPEG_QUALITY);
    };
    video.src = url;
  });
}
