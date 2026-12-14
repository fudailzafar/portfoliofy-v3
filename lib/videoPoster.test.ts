import { describe, expect, it } from 'vitest';
import { captureVideoPoster, posterSize, posterTime } from './videoPoster';

describe('posterSize', () => {
  it('scales a wide video down to 1280, keeping its proportions', () => {
    expect(posterSize(3840, 2160)).toEqual({ width: 1280, height: 720 });
  });

  it('scales a portrait phone video by its width', () => {
    expect(posterSize(1080, 1920)).toEqual({ width: 1080, height: 1920 });
    expect(posterSize(2160, 3840)).toEqual({ width: 1280, height: 2276 });
  });

  it('never scales up', () => {
    expect(posterSize(320, 400)).toEqual({ width: 320, height: 400 });
  });

  it('gives zero for a video with no size', () => {
    expect(posterSize(0, 0)).toEqual({ width: 0, height: 0 });
  });
});

describe('posterTime', () => {
  it('takes a second in, or the middle of a short clip', () => {
    expect(posterTime(10)).toBe(1);
    expect(posterTime(1.5)).toBe(0.75);
  });

  it('falls back to the start when the length is unknown', () => {
    expect(posterTime(NaN)).toBe(0);
    expect(posterTime(Infinity)).toBe(0);
    expect(posterTime(0)).toBe(0);
  });
});

describe('captureVideoPoster', () => {
  it('returns null without a browser instead of throwing', async () => {
    await expect(
      captureVideoPoster(new File(['x'], 'a.mp4', { type: 'video/mp4' })),
    ).resolves.toBeNull();
  });
});
