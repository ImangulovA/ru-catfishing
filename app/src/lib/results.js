// ---------------------------------------------------------------------------
// Daily results table ("таблица дня") for ru-catfishing: client for
// /api/results on the games-accounts Worker. Port of the template's
// platform/results.js (daily_github_game), adapted to this game:
//
//  * Day blobs are { i, results, guesses, done, live, finished, ... } (acct.js),
//    not the platform record; the result is computed from `results` here.
//  * No timer in this game: ms is sent as 0 and the server (RANK.rucatfish has
//    time: false) stores 0 for everyone, so equal points share a place.
//  * Score = points (win 1, half 0.5), same as the end screen and stats.js.
//  * Column "Улов": the share emoji row (🐈 win, 🐠 half, 🐟 miss).
//  * The anonymous id is the stats client id `rucatfish_cid` (api.js clientId()).
//  * `<id>_sent_result_day<N>` is set only when the server answered, so a
//    network failure retries on the next visit of that day.
// Plan: daily_github_game/docs/_work/leaderboard.md.
// ---------------------------------------------------------------------------
import { ACCOUNTS_API } from './config.js';
import { clientId } from './api.js';
import { GAME_ID, isFinished } from './acct.js';

export const resultsEnabled = () => !!ACCOUNTS_API;

const sentKey = (day) => `${GAME_ID}_sent_result_day${day}`;
const placeKey = (day) => `${GAME_ID}_place_day${day}`;

function lsGet(k) {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch (e) {
    /* private mode */
  }
}

// Saved day blob (or null).
export function loadRecord(day) {
  try {
    return JSON.parse(lsGet(`${GAME_ID}_day${day}`) || 'null');
  } catch (e) {
    return null;
  }
}

export const recordFinished = (o) => isFinished(o);

export const pointsOf = (results) =>
  results.filter((r) => r === 'win').length + results.filter((r) => r === 'half').length * 0.5;

export const fmtPoints = (p) =>
  p === null || p === undefined ? '—' : Number.isInteger(p) ? String(p) : p.toFixed(1); // as the end screen

const EMOJI = { win: '🐈', half: '🐠' };
const catchRow = (results) => results.map((r) => EMOJI[r] || '🐟').join('');

// Last known {place, players} for a day on this device (end screen line).
export function cachedPlace(day) {
  try {
    const v = JSON.parse(lsGet(placeKey(day)) || 'null');
    return v && typeof v.players === 'number' ? v : null;
  } catch (e) {
    return null;
  }
}

// Send the first finish of a day (once). Returns {place, players} or null.
export async function submitResult(day, record) {
  if (!resultsEnabled() || typeof fetch === 'undefined') return null;
  if (!isFinished(record)) return null;
  if (lsGet(sentKey(day))) return cachedPlace(day);
  const body = {
    game: GAME_ID,
    day,
    anonId: clientId(),
    score: pointsOf(record.results),
    ms: 0,
    outcome: 'solved',
    cols: { 'Улов': catchRow(record.results) },
    archive: record.live === false
  };
  try {
    const r = await fetch(`${ACCOUNTS_API}/results`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-acct': '1' },
      body: JSON.stringify(body),
      keepalive: true
    });
    if (r.status === 200) {
      const data = await r.json();
      lsSet(sentKey(day), '1');
      const place = { place: data.place ?? null, players: data.players ?? 0 };
      lsSet(placeKey(day), JSON.stringify(place));
      return place;
    }
    // 400 = the server will never take this result: stop trying.
    if (r.status === 400) lsSet(sentKey(day), 'rejected');
    return null;
  } catch (e) {
    return null;
  }
}

// GET one page of the table. opts: {offset, filter: 'all'|'users'|'anon'}.
// Returns the server JSON ({total, players, next, rows, me}) or null.
export async function fetchResults(day, { offset = 0, filter = 'all' } = {}) {
  if (!resultsEnabled() || typeof fetch === 'undefined') return null;
  const q = new URLSearchParams({ game: GAME_ID, day: String(day), offset: String(offset), filter });
  const anon = clientId();
  if (anon) q.set('anonId', anon);
  try {
    const r = await fetch(`${ACCOUNTS_API}/results?${q}`, { credentials: 'same-origin' });
    if (!r.ok) return null;
    const data = await r.json();
    if (data.me && offset === 0 && filter === 'all') {
      lsSet(placeKey(day), JSON.stringify({ place: data.me.place, players: data.players }));
    }
    return data;
  } catch (e) {
    return null;
  }
}

// "Аноним ··54ab" for rows without a public name.
export const rowName = (row) => (row.name ? row.name : `Аноним ··${row.tag}`);
