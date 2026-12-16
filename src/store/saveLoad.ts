export const SAVE_STORAGE_KEY = 'capy_phieu_luu_save_v1';
export const SAVE_SCHEMA_VERSION = 1;

export interface SaveEnvelope<T> {
  version: number;
  savedAt: number;
  data: T;
}

export function serializeSave<T>(data: T): string {
  const envelope: SaveEnvelope<T> = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: Date.now(),
    data,
  };
  return JSON.stringify(envelope, null, 2);
}

export function deserializeSave<T>(raw: string): { ok: true; data: T; savedAt: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<SaveEnvelope<T>>;
    if (!parsed || typeof parsed !== 'object' || !parsed.data) {
      return { ok: false, error: 'File save không đúng định dạng.' };
    }
    if (typeof parsed.version !== 'number' || parsed.version > SAVE_SCHEMA_VERSION) {
      return { ok: false, error: 'Phiên bản file save không tương thích.' };
    }
    return {
      ok: true,
      data: parsed.data,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch {
    return { ok: false, error: 'Không thể đọc JSON từ file save.' };
  }
}

export function saveToLocalStorage<T>(data: T): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(data));
  } catch {
    // ignore quota errors gracefully
  }
}

export function loadFromLocalStorage<T>(): T | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const res = deserializeSave<T>(raw);
    return res.ok ? res.data : null;
  } catch {
    return null;
  }
}

export function clearLocalStorageSave(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.removeItem(SAVE_STORAGE_KEY);
}
