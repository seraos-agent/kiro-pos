import { beforeEach } from "vitest"

type StorageLike = Pick<Storage, "length" | "clear" | "getItem" | "key" | "removeItem" | "setItem">

/** Minimal in-memory localStorage so zustand `persist` finds a storage in the Node test environment. */
class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>()

  get length(): number {
    return this.data.size
  }

  clear(): void {
    this.data.clear()
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value))
  }
}

const storage = new MemoryStorage()

Object.defineProperty(globalThis, "localStorage", {
  value: storage,
  configurable: true,
  writable: true,
})

// zustand persist reads `window.localStorage`. Node has no `window`, so expose a minimal one
// that only carries the storage. It is not `globalThis`, so nothing else starts to look like a browser.
Object.defineProperty(globalThis, "window", {
  value: { localStorage: storage },
  configurable: true,
  writable: true,
})

beforeEach(() => {
  storage.clear()
})
