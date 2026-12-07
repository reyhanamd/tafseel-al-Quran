import { NavTab } from '@/stores/useAppStore';

export interface NavHistoryState {
  tab: NavTab;
  surahNumber: number | null;
  collectionId: string | null;
  overlayDepth: number;
}

interface OverlayEntry {
  id: string;
  close: () => void;
}

const overlayStack: OverlayEntry[] = [];
let ignoreNextPopCount = 0;

export function getCurrentSnapshot(
  tab: NavTab,
  surahNumber: number | null,
  collectionId: string | null
): NavHistoryState {
  return {
    tab,
    surahNumber,
    collectionId,
    overlayDepth: overlayStack.length,
  };
}

export function pushBackOverlay(id: string, close: () => void, currentNav: Omit<NavHistoryState, 'overlayDepth'>) {
  if (typeof window === 'undefined') return;
  const existingIdx = overlayStack.findIndex((entry) => entry.id === id);
  if (existingIdx !== -1) {
    overlayStack[existingIdx].close = close;
    return;
  }
  overlayStack.push({ id, close });
  try {
    window.history.pushState(
      {
        tab: currentNav.tab,
        surahNumber: currentNav.surahNumber,
        collectionId: currentNav.collectionId,
        overlayDepth: overlayStack.length,
      } satisfies NavHistoryState,
      ''
    );
  } catch {
    // ignore history push errors in restricted contexts
  }
}

export function dismissBackOverlay(id: string) {
  if (typeof window === 'undefined') return;
  const idx = overlayStack.findIndex((entry) => entry.id === id);
  if (idx === -1) return;
  overlayStack.splice(idx, 1);
  ignoreNextPopCount += 1;
  try {
    window.history.back();
  } catch {
    ignoreNextPopCount = Math.max(0, ignoreNextPopCount - 1);
  }
}

export function clearOverlayEntryWithoutBack(id: string) {
  const idx = overlayStack.findIndex((entry) => entry.id === id);
  if (idx !== -1) {
    overlayStack.splice(idx, 1);
  }
}

export function consumePopStateForOverlay(): 'ignored' | 'closed-overlay' | 'route' {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return 'ignored';
  }
  if (overlayStack.length > 0) {
    const top = overlayStack.pop();
    if (top) {
      top.close();
    }
    return 'closed-overlay';
  }
  return 'route';
}
