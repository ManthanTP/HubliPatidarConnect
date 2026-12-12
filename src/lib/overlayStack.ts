export interface OverlayEntry {
  id: string;
  close: () => void;
}

const stack: OverlayEntry[] = [];

export function pushOverlay(id: string, close: () => void): void {
  const existingIndex = stack.findIndex((entry) => entry.id === id);
  if (existingIndex !== -1) {
    stack.splice(existingIndex, 1);
  }
  stack.push({ id, close });
}

export function removeOverlay(id: string): void {
  const index = stack.findIndex((entry) => entry.id === id);
  if (index !== -1) {
    stack.splice(index, 1);
  }
}

export function closeTopOverlay(): boolean {
  const top = stack.pop();
  if (!top) {
    return false;
  }
  top.close();
  return true;
}

export function getOverlayCount(): number {
  return stack.length;
}

export function clearOverlays(): void {
  stack.length = 0;
}
