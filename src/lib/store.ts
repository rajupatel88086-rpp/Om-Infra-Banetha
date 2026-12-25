import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeState } from "./normalize";
import { buildDemoState } from "./seed";
import type { AppState } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "mess-hisab.json");

let writeQueue: Promise<void> = Promise.resolve();

export async function saveState(input: AppState): Promise<AppState> {
  const state = normalizeState(input);
  const payload = JSON.stringify(state, null, 2);
  const task = writeQueue.then(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, payload, "utf8");
    await rename(tmp, DATA_FILE);
  });
  writeQueue = task.catch(() => undefined);
  await task;
  return state;
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return normalizeState(parsed);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || error instanceof SyntaxError) {
      const demo = buildDemoState();
      await saveState(demo);
      return demo;
    }
    throw error;
  }
}
