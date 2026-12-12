import { beforeEach, describe, expect, it } from 'vitest';
import { wipeClientCaches } from '@/features/auth/authHooks';
import { shouldHandleSwipeStart } from '@/lib/haptics';
import { readUserOfflineSlice, writeUserOfflineSlice } from '@/lib/offlineCache';

describe('Phase 6 Offline Cache, Logout Wipe & Gesture Edge Guard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores user-scoped offline cache and wipes it cleanly on logout while preserving theme/lang/font', () => {
    localStorage.setItem('hpc-theme', 'dark');
    localStorage.setItem('hpc-lang', 'gu');
    localStorage.setItem('hpc-font-scale', 'lg');

    writeUserOfflineSlice('user-1', 'emergency', [{ phone: '112' }]);
    writeUserOfflineSlice('user-1', 'events', [{ id: 'ev-1' }]);

    expect(readUserOfflineSlice('user-1', 'emergency')).toEqual([{ phone: '112' }]);
    expect(readUserOfflineSlice('user-2', 'emergency')).toBeNull();

    wipeClientCaches();

    expect(readUserOfflineSlice('user-1', 'emergency')).toBeNull();
    expect(readUserOfflineSlice('user-1', 'events')).toBeNull();
    expect(localStorage.getItem('hpc-theme')).toBe('dark');
    expect(localStorage.getItem('hpc-lang')).toBe('gu');
    expect(localStorage.getItem('hpc-font-scale')).toBe('lg');
  });

  it('ignores swipe/pull gestures starting within 20px of screen edge', () => {
    expect(shouldHandleSwipeStart(0)).toBe(false);
    expect(shouldHandleSwipeStart(15)).toBe(false);
    expect(shouldHandleSwipeStart(20)).toBe(false);
    expect(shouldHandleSwipeStart(21)).toBe(true);
    expect(shouldHandleSwipeStart(120)).toBe(true);
  });
});
