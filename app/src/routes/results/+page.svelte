<script>
  // Daily results table ("таблица дня") for ru-catfishing. Port of the template's
  // routes/results/+page.svelte (daily_github_game) in this game's look: places
  // by points only (no timer), column "Улов" = the share emoji row.
  // Plan: daily_github_game/docs/_work/leaderboard.md, section 1. Data: lib/results.js.
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { replaceState } from '$app/navigation';
  import { availableDays, fmtDate, todayIndex } from '$lib/days';
  import { isUnlocked } from '$lib/unlock';
  import {
    resultsEnabled, fetchResults, submitResult, rowName, loadRecord, recordFinished, fmtPoints
  } from '$lib/results.js';
  import { cachedUser, onUserChange } from '$lib/platform/account.js';

  // «Друзья» (friends + me, TODO B5) only for a signed-in player: the API answers 401 otherwise.
  let signedIn = $state(!!cachedUser());
  const FILTERS = $derived([
    ['all', 'Все'],
    ...(signedIn ? [['friends', 'Друзья']] : []),
    ['users', 'Вошедшие'],
    ['anon', 'Анонимы']
  ]);
  // Public profile page on the hub (imangulov.uk/u/); only rows with a pid have one.
  const profileUrl = (pid) => `https://imangulov.uk/u/?id=${encodeURIComponent(pid)}`;

  let days = $state([]);
  let day = $state(null);
  let filter = $state('all');
  let data = $state(null); // last server answer (total, players, me, next)
  let rows = $state([]);
  let status = $state('loading'); // loading | locked | ready | error | off
  let more = $state(false);
  let theme = $state('light');

  const colKeys = $derived.by(() => {
    const keys = [];
    for (const r of [...rows, data?.me].filter(Boolean)) {
      for (const k of Object.keys(r.cols || {})) if (!keys.includes(k)) keys.push(k);
    }
    return keys;
  });
  const meOffPage = $derived(!!data?.me && !rows.some((r) => r.me));
  const idx = $derived(days.indexOf(day));
  const prevDay = $derived(idx > 0 ? days[idx - 1] : null);
  const nextDay = $derived(idx >= 0 && idx < days.length - 1 ? days[idx + 1] : null);

  function applyTheme(t) {
    theme = t;
    document.documentElement.dataset.theme = t;
    localStorage.setItem('rucatfish_theme', t);
  }

  onMount(() => {
    theme = localStorage.getItem('rucatfish_theme') || 'light';
    // The server keeps days >= 0 (day -1 is the old demo day).
    days = availableDays(new Date(), isUnlocked()).filter((d) => d >= 0).sort((a, b) => a - b);
    const raw = new URLSearchParams(location.search).get('day');
    const q = raw !== null && /^-?\d+$/.test(raw) ? Number(raw) : null;
    const today = todayIndex();
    day = q !== null && days.includes(q) ? q : days.includes(today) ? today : days.at(-1) ?? null;
    load();
    return onUserChange((u) => {
      signedIn = !!u;
      if (!u && filter === 'friends') setFilter('all');
    });
  });

  async function load() {
    rows = [];
    data = null;
    if (!resultsEnabled()) return (status = 'off');
    if (day === null) return (status = 'error');
    const record = loadRecord(day);
    const finished = recordFinished(record);
    // Today's table opens only after you finished it (no spoilers).
    if (day >= todayIndex() && !finished) return (status = 'locked');
    status = 'loading';
    if (finished) await submitResult(day, record); // backfill, no-op when already sent
    const d = await fetchResults(day, { filter });
    if (!d) return (status = 'error');
    data = d;
    rows = d.rows;
    status = 'ready';
  }

  async function loadMore() {
    if (!data?.next || more) return;
    more = true;
    const d = await fetchResults(day, { offset: data.next, filter });
    more = false;
    if (!d) return;
    rows = [...rows, ...d.rows];
    data = { ...d, me: d.me ?? data.me };
  }

  function go(d) {
    if (d === null) return;
    day = d;
    replaceState(`${base}/results/?day=${d}`, {});
    load();
  }

  function setFilter(f) {
    if (f === filter) return;
    filter = f;
    load();
  }
</script>

<svelte:head><title>Таблица дня · Русский Catfishing</title></svelte:head>

<div class="wrap">
  <header>
    <a class="brand" href="{base}/"><span class="fish">🐟</span> Русский Catfishing</a>
    <div class="hgroup">
      <a class="todaybtn" href="{base}/">К сегодняшней игре</a>
      <a class="iconbtn active" href="{base}/results/" title="Таблица дня">🏆</a>
      <a class="iconbtn" href="{base}/stats" title="Статистика">📊</a>
      <a class="iconbtn" href="{base}/archive" title="Архив">🗓️</a>
      <button class="iconbtn" onclick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')} title="Тема">
        {theme === 'dark' ? '🌙' : '☀️'}
      </button>
    </div>
  </header>

  <div class="card">
    <div class="head">
      <button class="nav" disabled={prevDay === null} onclick={() => go(prevDay)} aria-label="Предыдущий день">←</button>
      <div class="title">
        <div class="round">Таблица дня</div>
        {#if day !== null}<div class="sub">День {day} · {fmtDate(day)}</div>{/if}
      </div>
      <button class="nav" disabled={nextDay === null} onclick={() => go(nextDay)} aria-label="Следующий день">→</button>
    </div>

    {#if day !== null && status !== 'locked'}
      <p class="play"><a href="{base}/?day={day}">Играть этот день →</a></p>
    {/if}

    {#if status === 'off'}
      <p class="muted center">Таблица результатов пока не подключена.</p>
    {:else if status === 'locked'}
      <div class="center locked">
        <p>Таблица сегодняшнего выпуска откроется, когда вы его доиграете.</p>
        <a class="todaybtn" href="{base}/?day={day}">Играть</a>
      </div>
    {:else if status === 'error'}
      <p class="muted center">Не удалось загрузить таблицу. Попробуйте позже.</p>
    {:else}
      <div class="chips" role="group" aria-label="Кого показывать">
        {#each FILTERS as [f, label]}
          <button class="chip" class:on={filter === f} onclick={() => setFilter(f)}>{label}</button>
        {/each}
      </div>

      {#if status === 'loading'}
        <p class="muted center">Загрузка…</p>
      {:else if rows.length === 0}
        <p class="muted center">{filter === 'all' ? 'В этот день ещё никто не играл.' : 'Здесь пока пусто.'}</p>
      {:else}
        <p class="count muted">
          Игроков: {data.players}{#if filter !== 'all'}{' · '}показано {data.total}{/if}
        </p>
        <div class="tablewrap">
          <table>
            <thead>
              <tr>
                <th class="num">#</th>
                <th>Игрок</th>
                <th class="num">Баллы</th>
                {#each colKeys as k}<th class="emo">{k}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each rows as r}
                {@render row(r)}
              {/each}
              {#if meOffPage}
                <tr class="gap"><td colspan={3 + colKeys.length}>⋯</td></tr>
                {@render row(data.me)}
              {/if}
            </tbody>
          </table>
        </div>
        {#if data.next}
          <p class="center"><button class="ghost-btn" onclick={loadMore} disabled={more}>{more ? 'Загрузка…' : 'Показать ещё'}</button></p>
        {/if}
      {/if}
    {/if}
  </div>

  <div class="foot">
    <a href="{base}/">← к сегодняшней игре</a> · <a href="{base}/archive">архив</a>
  </div>
</div>

{#snippet row(r)}
  <tr class:me={r.me}>
    <td class="num">{r.place ?? '—'}</td>
    <td class="name">
      {#if r.pid}<a class="who" href={profileUrl(r.pid)}>{rowName(r)}</a>{:else}<span class:anon={r.anon}>{rowName(r)}</span>{/if}
      {#if r.me}<span class="badge">Вы</span>{/if}
      {#if r.archive}<span class="tag">из архива</span>{/if}
    </td>
    <td class="num">{fmtPoints(r.score)}</td>
    {#each colKeys as k}<td class="emo">{r.cols?.[k] ?? ''}</td>{/each}
  </tr>
{/snippet}

<style>
  .who {
    color: inherit;
    text-decoration: none;
    border-bottom: 2px solid var(--accent-2, var(--accent));
  }
  .who:hover {
    border-bottom-color: var(--ink);
  }
  .wrap { max-width: 680px; margin: 0 auto; padding: 22px 16px 72px; position: relative; }
  .wrap > * { position: relative; z-index: 1; }

  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; gap: 8px; flex-wrap: wrap; }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 900; font-size: 21px; letter-spacing: -0.4px; color: var(--text); text-decoration: none; }
  .fish { font-size: 24px; }
  .hgroup { display: flex; gap: 8px; align-items: center; margin-left: auto; flex-wrap: wrap; justify-content: flex-end; }
  .todaybtn { display: inline-flex; align-items: center; background: var(--accent); color: var(--accent-ink); border: 2px solid var(--ink); border-radius: var(--radius-sm); padding: 7px 12px; font-size: 13px; font-weight: 800; text-decoration: none; box-shadow: var(--shadow-sm); transition: transform 0.06s ease, box-shadow 0.06s ease; white-space: nowrap; }
  .todaybtn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
  .todaybtn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
  .iconbtn { display: inline-flex; align-items: center; justify-content: center; background: var(--card); border: 2px solid var(--ink); color: var(--text); border-radius: var(--radius-sm); padding: 7px 10px; cursor: pointer; font-size: 16px; box-shadow: var(--shadow-sm); transition: transform 0.06s ease, box-shadow 0.06s ease; text-decoration: none; }
  .iconbtn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
  .iconbtn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
  .iconbtn.active { background: var(--accent); color: var(--accent-ink); }

  .card { background: var(--card); border: 2px solid var(--ink); border-radius: var(--radius); padding: 22px; box-shadow: var(--shadow); }
  .round { font-family: var(--mono); color: var(--muted); font-size: 12px; font-weight: 700; text-align: center; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 1px; }

  .head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .title { text-align: center; }
  .sub { font-weight: 800; font-size: 17px; color: var(--text); }
  .nav { background: var(--card2); border: 2px solid var(--ink); color: var(--text); border-radius: var(--radius-sm); width: 40px; height: 40px; font-size: 18px; font-weight: 800; cursor: pointer; box-shadow: var(--shadow-sm); }
  .nav:disabled { opacity: 0.35; cursor: default; box-shadow: none; }

  .play { text-align: center; margin: 12px 0 14px; }
  .play a, .foot a { color: var(--secondary); font-weight: 700; text-decoration: underline; }
  .muted { color: var(--muted); }
  .center { text-align: center; }
  .locked { margin-top: 18px; }
  .locked p { margin: 0 0 14px; font-weight: 500; }

  .chips { display: flex; justify-content: center; gap: 8px; margin: 6px 0 12px; flex-wrap: wrap; }
  .chip { border: 2px solid var(--ink); background: var(--card2); color: var(--text); border-radius: 999px; padding: 4px 14px; font-size: 14px; font-weight: 600; cursor: pointer; }
  .chip.on { background: var(--accent); color: var(--accent-ink); font-weight: 800; }
  .count { font-size: 13px; margin: 0 0 6px; text-align: center; }

  .tablewrap { overflow-x: auto; background: var(--card2); border: 2px solid var(--ink); border-radius: var(--radius-sm); box-shadow: var(--shadow-sm); }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  th, td { padding: 8px 10px; text-align: left; white-space: nowrap; }
  th { font-size: 11px; color: var(--muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid var(--ink); }
  td.num, th.num { text-align: right; font-family: var(--mono); font-weight: 700; }
  td.emo { font-size: 13px; letter-spacing: -1px; }
  td.name { white-space: normal; width: 100%; }
  tbody tr + tr td { border-top: 1px solid color-mix(in srgb, var(--muted) 25%, transparent); }
  tr.me td { background: color-mix(in srgb, var(--accent) 35%, transparent); font-weight: 800; }
  tr.gap td { text-align: center; color: var(--muted); padding: 2px; }
  .anon { color: var(--muted); }
  .badge { margin-left: 6px; font-size: 11px; border: 2px solid var(--ink); border-radius: 999px; padding: 0 6px; background: var(--accent); color: var(--accent-ink); }
  .tag { margin-left: 6px; font-size: 11px; color: var(--muted); font-weight: 400; }
  .ghost-btn { margin-top: 12px; border: 2px solid var(--ink); background: var(--card2); color: var(--text); border-radius: var(--radius-sm); padding: 7px 16px; font-weight: 700; cursor: pointer; box-shadow: var(--shadow-sm); }

  .foot { color: var(--muted); font-size: 13px; text-align: center; margin-top: 20px; }

  @media (max-width: 600px) {
    .wrap { padding: 14px 10px 56px; }
    .brand { font-size: 16px; }
    .fish { font-size: 18px; }
    .card { padding: 14px; }
    .todaybtn { display: none; } /* the footer links back; keeps the header on one line */
    th, td { padding: 7px 6px; }
    table { font-size: 14px; }
    td.emo { font-size: 10px; }
  }
</style>
