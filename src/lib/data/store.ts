import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { VendorFlowDataStore } from "../types/domain";
import { buildDemoSeed } from "./demo-seed";

const STORE_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "vendorflow-demo.json");

let memoryCache: VendorFlowDataStore | null = null;

function ensureStoreFile(): VendorFlowDataStore {
  if (memoryCache) return memoryCache;

  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as VendorFlowDataStore;
      if (parsed && Array.isArray(parsed.organizations) && Array.isArray(parsed.suppliers)) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to in-memory seed if filesystem is read-only (e.g. serverless runtime)
  }

  const seed = buildDemoSeed();
  memoryCache = seed;
  persistStore(seed);
  return seed;
}

function persistStore(store: VendorFlowDataStore): void {
  memoryCache = store;
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf-8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Silently keep memoryCache updated on read-only environments
  }
}

export function readStore(): VendorFlowDataStore {
  return ensureStoreFile();
}

export function mutateStore<T>(updater: (store: VendorFlowDataStore) => T): T {
  const store = ensureStoreFile();
  const result = updater(store);
  persistStore(store);
  return result;
}

export function resetDemoStore(): VendorFlowDataStore {
  const seed = buildDemoSeed();
  persistStore(seed);
  return seed;
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
