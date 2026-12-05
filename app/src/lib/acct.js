// ---------------------------------------------------------------------------
// Accounts glue for ru-catfishing (accounts plan, step 8). The platform sync
// (platform/account.js, byte-identical to the template) reads three meta fields
// from each day blob: finished, finishedAt, updatedAt. Day blobs here are
//   { i, results, guesses, done, live }
// so writeDay() adds those fields on every save, and normalizeLocal() adds
// `finished` (+ finishedAt: null) to records saved before step 8, so they sync
// as finished. Key: rucatfish_day<N>, game id `rucatfish` (hub registry).
// ---------------------------------------------------------------------------
import { accountsEnabled, queuePush } from './platform/account.js';

export const GAME_ID = 'rucatfish';
const key = (d) => `${GAME_ID}_day${d}`;
const RE = /^rucatfish_day(-?\d+)$/;

// Same rule as stats.js / archive / hub: done flag, or every puzzle answered.
export function isFinished(o) {
  if (!o || !Array.isArray(o.results)) return false;
  return !!o.done || o.results.every((r) => r !== null);
}

function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
}

export function writeDay(day, o) {
  if (typeof localStorage === 'undefined') return;
  const prev = read(key(day));
  const wasFinished = isFinished(prev);
  const finished = isFinished(o);
  const now = Date.now();
  const finishedAt = typeof prev?.finishedAt === 'number' ? prev.finishedAt : finished ? now : null;
  try {
    localStorage.setItem(key(day), JSON.stringify({ ...o, finished, finishedAt, updatedAt: now }));
  } catch (e) {
    return; // quota / private mode
  }
  if (accountsEnabled()) queuePush(GAME_ID, Number(day), { immediate: finished && !wasFinished });
}

// Pre-step-8 records lack `finished`: add it without touching updatedAt.
export function normalizeLocal() {
  if (typeof localStorage === 'undefined') return 0;
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
  let n = 0;
  for (const k of keys) {
    if (!k || !RE.test(k)) continue;
    const o = read(k);
    if (!o || typeof o !== 'object' || typeof o.finished === 'boolean') continue;
    const fin = isFinished(o);
    try {
      localStorage.setItem(k, JSON.stringify({ ...o, finished: fin, finishedAt: o.finishedAt ?? null }));
      n += 1;
    } catch (e) {
      /* ignore */
    }
  }
  return n;
}
