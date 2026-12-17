// Two sample slots (tracks s1 and s2). The visitor drops in their own sound files; the files are kept in
// IndexedDB — the browser's built-in database, which unlike localStorage can hold large binary data —
// so they are still there on the next visit. Nothing is uploaded anywhere.

const DB = 'nc-samples', STORE = 'slots';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export interface StoredSample { name: string; data: ArrayBuffer }

export async function saveSample(slot: number, s: StoredSample | null): Promise<void> {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    if (s) tx.objectStore(STORE).put(s, slot); else tx.objectStore(STORE).delete(slot);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  db.close();
}

export async function loadSamples(): Promise<(StoredSample | null)[]> {
  try {
    const db = await open();
    const out = await Promise.all([0, 1].map((slot) => new Promise<StoredSample | null>((res) => {
      const r = db.transaction(STORE).objectStore(STORE).get(slot);
      r.onsuccess = () => res((r.result as StoredSample) ?? null);
      r.onerror = () => res(null);
    })));
    db.close();
    return out;
  } catch { return [null, null]; }
}

/** decode a sound file without needing the live audio engine (an AudioBuffer can be played in any context) */
export async function decode(data: ArrayBuffer): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, 1, 44100);
  return ctx.decodeAudioData(data.slice(0));
}
