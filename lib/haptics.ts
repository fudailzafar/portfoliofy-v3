// A short tap for a tap-sized interaction, such as switching a profile tab.
//
// Android browsers expose the Vibration API. iOS Safari doesn't, but from
// iOS 17.4 it gives the system's haptic tick when a switch (an
// <input type="checkbox" switch>) is toggled, so a hidden one is clicked
// instead. Anywhere else (desktops, iPads, older iOS) nothing happens.
//
// Browsers only allow this from a real tap or click, so call it from the
// event handler. It stays quiet for visitors who ask for reduced motion.

const TAP_MS = 10;

let tapSwitch: HTMLLabelElement | null = null;

const isTouchDevice = () =>
  typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

// One hidden switch for the page, created on first use.
function getTapSwitch(): HTMLLabelElement {
  if (tapSwitch?.isConnected) return tapSwitch;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  input.id = 'haptic-tap';
  const label = document.createElement('label');
  label.htmlFor = input.id;
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  label.append(input);
  document.body.append(label);
  tapSwitch = label;
  return label;
}

export function tap(): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;

  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(TAP_MS);
    return;
  }
  if (isTouchDevice()) getTapSwitch().click();
}
