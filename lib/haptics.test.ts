import { afterEach, describe, expect, it, vi } from 'vitest';
import { tap } from './haptics';

type FakeEl = Record<string, any>;

function setup({
  vibrate,
  touchPoints = 0,
  reducedMotion = false,
}: {
  vibrate?: ReturnType<typeof vi.fn>;
  touchPoints?: number;
  reducedMotion?: boolean;
}) {
  const created: FakeEl[] = [];
  const makeEl = (tag: string): FakeEl => {
    const el: FakeEl = {
      tag,
      style: {},
      isConnected: false,
      attrs: {} as Record<string, string>,
      setAttribute(k: string, v: string) {
        this.attrs[k] = v;
      },
      append(child: FakeEl) {
        this.child = child;
      },
      click: vi.fn(),
    };
    created.push(el);
    return el;
  };
  const body = {
    append: (el: FakeEl) => {
      el.isConnected = true;
    },
  };
  vi.stubGlobal('document', { createElement: makeEl, body });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: reducedMotion }),
  });
  vi.stubGlobal('navigator', {
    maxTouchPoints: touchPoints,
    ...(vibrate && { vibrate }),
  });
  return { created };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('tap', () => {
  it('vibrates briefly where the Vibration API exists', () => {
    const vibrate = vi.fn();
    setup({ vibrate, touchPoints: 5 });
    tap();
    expect(vibrate).toHaveBeenCalledWith(10);
  });

  it('clicks a hidden switch on a touch device without the Vibration API', async () => {
    const { created } = setup({ touchPoints: 5 });
    const { tap: freshTap } = await import('./haptics');
    freshTap();
    const label = created.find((el) => el.tag === 'label');
    expect(label?.click).toHaveBeenCalledTimes(1);
    expect(label?.style.display).toBe('none');
    expect(label?.child.attrs.switch).toBe('');
  });

  it('reuses the one hidden switch', async () => {
    const { created } = setup({ touchPoints: 5 });
    const { tap: freshTap } = await import('./haptics');
    freshTap();
    freshTap();
    expect(created.filter((el) => el.tag === 'label')).toHaveLength(1);
  });

  it('does nothing without touch, or when reduced motion is on', () => {
    const vibrate = vi.fn();
    const desktop = setup({});
    tap();
    expect(desktop.created).toHaveLength(0);

    setup({ vibrate, touchPoints: 5, reducedMotion: true });
    tap();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('is safe on the server', () => {
    vi.stubGlobal('document', undefined);
    expect(() => tap()).not.toThrow();
  });
});
