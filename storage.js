/* ============================================
   Little Moments – IndexedDB Storage Layer
   Keeps memories & photos saved permanently
   ============================================ */

const LittleMomentsStorage = (() => {
  const DB_NAME = "LittleMomentsDB";
  const DB_VERSION = 1;
  const STORE_NAME = "memories";
  const FALLBACK_KEY = "little_moments_memories_v1";

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
          store.createIndex("date", "date", { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return dbPromise;
  }

  function readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function writeFallback(memories) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(memories));
    } catch {
      // Ignore quota errors in fallback mode
    }
  }

  async function getAllMemories() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();

        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return readFallback();
    }
  }

  async function saveMemory(memory) {
    const record = {
      id: memory.id || `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: (memory.title || "").trim(),
      date: memory.date || "",
      story: (memory.story || "").trim(),
      photos: Array.isArray(memory.photos) ? memory.photos : [],
      createdAt: memory.createdAt || Date.now()
    };

    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      const current = readFallback();
      const idx = current.findIndex((m) => m.id === record.id);
      if (idx >= 0) current[idx] = record;
      else current.unshift(record);
      writeFallback(current);
    }

    return record;
  }

  async function deleteMemory(id) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      const filtered = readFallback().filter((m) => m.id !== id);
      writeFallback(filtered);
    }
  }

  return {
    getAllMemories,
    saveMemory,
    deleteMemory
  };
})();
