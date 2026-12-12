import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveBackButtonAction } from '@/lib/capacitor';
import {
  clearOverlays,
  closeTopOverlay,
  getOverlayCount,
  pushOverlay,
  removeOverlay,
} from '@/lib/overlayStack';

describe('Overlay stack and Android back button order (PRD N1)', () => {
  beforeEach(() => {
    clearOverlays();
  });

  it('closes overlays in LIFO order before navigating', () => {
    const closeFirst = vi.fn();
    const closeSecond = vi.fn();

    pushOverlay('sheet-1', closeFirst);
    pushOverlay('dialog-2', closeSecond);
    expect(getOverlayCount()).toBe(2);

    expect(closeTopOverlay()).toBe(true);
    expect(closeSecond).toHaveBeenCalledTimes(1);
    expect(closeFirst).not.toHaveBeenCalled();

    removeOverlay('sheet-1');
    expect(getOverlayCount()).toBe(0);
    expect(closeTopOverlay()).toBe(false);
  });

  it('prioritizes closing overlay over router back', () => {
    expect(
      resolveBackButtonAction({
        pathname: '/app/members',
        canGoBack: true,
        nowMs: 5000,
        lastBackPressMs: 0,
        overlayClosed: true,
      }),
    ).toEqual({ type: 'closed-overlay' });
  });

  it('exits app directly from login, signup, and pending routes', () => {
    for (const pathname of ['/login', '/signup', '/pending']) {
      expect(
        resolveBackButtonAction({
          pathname,
          canGoBack: true,
          nowMs: 5000,
          lastBackPressMs: 0,
          overlayClosed: false,
        }),
      ).toEqual({ type: 'exit-app' });
    }
  });

  it('returns non-home root tabs to /app and double-presses /app to exit', () => {
    expect(
      resolveBackButtonAction({
        pathname: '/app/members',
        canGoBack: true,
        nowMs: 5000,
        lastBackPressMs: 0,
        overlayClosed: false,
      }),
    ).toEqual({ type: 'go-home' });

    expect(
      resolveBackButtonAction({
        pathname: '/app',
        canGoBack: false,
        nowMs: 5000,
        lastBackPressMs: 0,
        overlayClosed: false,
      }),
    ).toEqual({ type: 'prompt-exit' });

    expect(
      resolveBackButtonAction({
        pathname: '/app',
        canGoBack: false,
        nowMs: 6000,
        lastBackPressMs: 5000,
        overlayClosed: false,
      }),
    ).toEqual({ type: 'exit-app' });
  });
});
