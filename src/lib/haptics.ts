import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNativeApp } from '@/lib/capacitor';

export async function triggerLightHaptic(enabled: boolean): Promise<void> {
  if (!enabled || !isNativeApp()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore on unsupported devices
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shouldHandleSwipeStart(startX: number, edgeGuardPx = 20): boolean {
  return startX > edgeGuardPx;
}
