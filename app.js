/* Football Lab: renders predictions, ledger, model charts from data/*.json. No libraries. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let L = 'id'; try { const sv = localStorage.getItem('ss_lang'); L = sv === 'en' || sv === 'id' ? sv : (/^id|^ms/i.test(navigator.language || '') ? 'id' : 'en'); } catch (e) {}
  const T = (id, en) => (L === 'en' ? en : id);
  const LOC = () => (L === 'en' ? 'en-GB' : 'id-ID');
  const f1 = (n) => Number(n).toLocaleString(LOC(), { maximumFractionDigits: 1 });
  const f3 = (n) => Number(n).toLocaleString(LOC(), { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const pct = (n) => Math.round(n * 100);
  const MONTHS = { id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const fdate = (iso) => { const d = new Date(iso + 'T00:00:00'); return d.getDate() + ' ' + MONTHS[L][d.getMonth()]; };
  const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const slug = (s) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const CREST = new Set(['arema','arsenal','aston-villa','bali-united','borneo-samarinda','bournemouth','brentford','brighton','chelsea','coventry','crystal-palace','dewa-united-banten','everton','fulham','garudayaksa','hull','ipswich','isenmulang-kalteng','java-united','leeds','liverpool','madura-united','man-city','man-united','newcastle','nottm-forest','persebaya','persib','persija','persik','persita','psim','psm','pss','sunderland','tottenham']);
  const CREST_EXT = { garudayaksa: 'png', 'java-united': 'png', 'madura-united': 'png', psim: 'png', persija: 'png' };
  const initials = (name) => esc(name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || name.slice(0, 2).toUpperCase());
  const badge = (name) => {
    const s = slug(name);
    const fb = `<span class="badge" style="background:linear-gradient(135deg,hsl(${hue(name)} 62% 46%),hsl(${(hue(name) + 40) % 360} 62% 34%))">${initials(name)}</span>`;
    if (!CREST.has(s)) return fb;
    return `<img class="crest" src="img/crest/${s}.${CREST_EXT[s] || 'svg'}" alt="${esc(name)}" width="46" height="46" loading="lazy" onerror="this.outerHTML=decodeURIComponent('${encodeURIComponent(fb)}')">`;
  };

  // theme + nav
  const root = document.documentElement; const themeBtn = $('#theme');
  const isDark = () => root.getAttribute('data-theme') === 'dark' || (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
  const paintTheme = () => { themeBtn.textContent = isDark() ? '☀' : '☾'; };
  themeBtn.onclick = () => { const n = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', n); try { localStorage.setItem('ss_theme', n); } catch (e) {} paintTheme(); };
  paintTheme(); $('#yr').textContent = new Date().getFullYear();
  $('#menu').onclick = () => $('#links').classList.toggle('open'); $('#links').onclick = () => $('#links').classList.remove('open');

  // ledger: prediksi PSMS & laga pilihan, dipublikasikan sebelum laga
  const LEDGER = [
    { date: '2026-10-21', comp: 'Liga Champions · Matchday 3', compEn: 'Champions League · Matchday 3', home: 'Como', away: 'Manchester United', p: [49, 23, 28], pred: '1-1', score: [4, 1], img: 'story-como-hasil.png', note: 'Arah benar, skor meleset: gol menit ke-2 mengubah laga total.', noteEn: 'Right direction, scoreline missed: a 2nd-minute goal changed the whole match.' },
    { date: '2026-10-31', comp: 'Liga 2 · Grup Barat', compEn: 'Liga 2 · West Group', home: 'PSGC Ciamis', away: 'PSMS Medan', p: [14, 19, 67], pred: '0-2', score: [1, 2], img: 'feed-psms-evaluasi8.png', note: 'Pemenang benar, skor meleset satu gol.', noteEn: 'Right winner, scoreline off by one goal.' },
    { date: '2026-11-03', comp: 'League Cup · Grup A Barat 1', compEn: 'League Cup · Group A West 1', home: 'PSMS Medan', away: 'Persija', p: [32, 25, 43], pred: '1-1', score: [1, 1], img: 'feed-psms-persija-hasil.png', note: 'Skor tepat, tetapi model condong ke Persija, jadi arahnya meleset.', noteEn: 'Exact score, but the model leaned to Persija, so the direction missed.' },
    { date: '2026-11-07', comp: 'Championship · Grup Barat', compEn: 'Championship · West Group', home: 'PSMS Medan', away: 'Persiraja', p: [67, 19, 14], pred: '2-0', score: [5, 0], img: 'feed-psms-persiraja-hasil.png', note: 'Arah benar; kenyataan lebih manis dari prediksi.', noteEn: 'Right direction; reality was sweeter than the prediction.' },
    { date: '2026-11-20', comp: 'Championship · Grup Barat', compEn: 'Championship · West Group', home: 'PSMS Medan', away: 'Sumsel United', p: [76, 14, 10], pred: '2-0', score: [1, 1], img: 'feed-psms-sumsel-review.png', note: 'Meleset: seri hanya diberi peluang 14%.', noteEn: 'Missed: a draw was given only a 14% chance.' },
  ];
  // prediksi yang belum dimainkan (pindahkan ke LEDGER setelah ada hasil)
  const NEXT = { date: '2026-12-03', time: '16.00 WIB', comp: 'I.League Cup', home: 'Sumsel United', away: 'PSMS Medan', p: [22, 22, 56], pred: '1-2', img: 'feed-psms-sumsel-cup-pred.png' };
  const outcome = (s) => (s[0] > s[1] ? 0 : s[0] === s[1] ? 1 : 2);
  const brier = (p, y) => p.reduce((a, v, i) => a + Math.pow(v / 100 - (i === y ? 1 : 0), 2), 0);
  const ring = (frac, label, sub) => { const r = 34, c = 2 * Math.PI * r;
    return `<div class="ring"><svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--bg2)" stroke-width="10"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--a)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 42 42)"/></svg><div><b>${label}</b><span>${sub}</span></div></div>`; };
  function renderLedger() {
    const dir = LEDGER.filter((l) => outcome(l.score) === l.p.indexOf(Math.max(...l.p))).length;
    const exact = LEDGER.filter((l) => l.pred === l.score.join('-')).length;
    const bs = LEDGER.reduce((a, l) => a + brier(l.p, outcome(l.score)), 0) / LEDGER.length;
    $('#scoreRow').innerHTML = ring(dir / LEDGER.length, T(`${dir} dari ${LEDGER.length}`, `${dir} of ${LEDGER.length}`), T('arah hasil benar', 'correct outcome')) + ring(exact / LEDGER.length, T(`${exact} dari ${LEDGER.length}`, `${exact} of ${LEDGER.length}`), T('skor tepat', 'exact score')) + ring(Math.max(0, 1 - bs / 0.67), f3(bs), T('skor Brier rata-rata (acak = 0,670)', 'avg Brier score (random = 0.670)'));
    const next = NEXT ? `<article class="led reveal"><img src="img/${NEXT.img}" alt="${T('Kartu prediksi', 'Prediction card')} ${esc(NEXT.home)} vs ${esc(NEXT.away)}" loading="lazy" data-zoom><div><h3>${esc(NEXT.home)} vs ${esc(NEXT.away)}</h3><p class="sub">${esc(NEXT.comp)} · ${fdate(NEXT.date)} · ${NEXT.time}</p>
<div class="pills"><span class="pill">⏳ ${T('prediksi, belum dimainkan', 'prediction, not played yet')}</span></div>
<p class="line">Model: ${NEXT.p[0]}% / ${NEXT.p[1]}% / ${NEXT.p[2]}% · ${T('tebakan skor', 'score guess')} ${NEXT.pred}</p><p class="line muted">${T('Dihitung dari data liga; laga cup bisa berbeda. Bukan ajakan taruhan.', 'Computed from league data; cup matches can differ. Not betting advice.')}</p></div></article>` : '';
    $('#ledger').innerHTML = next + LEDGER.slice().reverse().map((l) => {
      const y = outcome(l.score), okDir = y === l.p.indexOf(Math.max(...l.p)), okScore = l.pred === l.score.join('-');
      return `<article class="led reveal"><img src="img/${l.img}" alt="${T('Kartu evaluasi', 'Review card')} ${esc(l.home)} vs ${esc(l.away)}" loading="lazy" data-zoom><div><h3>${esc(l.home)} ${l.score[0]}–${l.score[1]} ${esc(l.away)}</h3><p class="sub">${esc(T(l.comp, l.compEn))} · ${fdate(l.date)}</p>
<div class="pills"><span class="pill ${okDir ? 'ok' : 'no'}">${okDir ? '✓' : '✗'} ${T('arah', 'outcome')}</span><span class="pill ${okScore ? 'ok' : 'no'}">${okScore ? '✓' : '✗'} ${T('skor', 'score')}</span><span class="pill">Brier ${f3(brier(l.p, y))}</span></div>
<p class="line">Model: ${l.p[0]}% / ${l.p[1]}% / ${l.p[2]}% · ${T('tebakan skor', 'score guess')} ${esc(l.pred)}</p><p class="line muted">${esc(T(l.note, l.noteEn))}</p></div></article>`; }).join('');
  }


  // results + standings (results.json, refreshed daily by update.py)
  let RES = null, resKey = 'epl';
  const RTABS = () => [['epl', 'Premier League'], ['west', T('Liga 2 · Grup Barat', 'Liga 2 · West Group')], ['east', T('Liga 2 · Grup Timur', 'Liga 2 · East Group')]];
  const isMine = (n) => n === 'PSMS';
  function renderResults() {
    if (!RES) return; const el = $('#resBody'); const tabs = RTABS();
    $('#resTabs').innerHTML = tabs.map(([k, n]) => `<button class="tab${k === resKey ? ' on' : ''}" data-k="${k}">${esc(n)}</button>`).join('');
    $('#resUpdated').textContent = new Date(RES.updated).toLocaleString(LOC(), { dateStyle: 'medium', timeStyle: 'short' });
    const src = resKey === 'epl' ? RES.epl : RES.liga2 && RES.liga2[resKey]; if (!src) { el.innerHTML = ''; return; }
    const tb = (src.table || []).map((x) => `<tr class="${isMine(x.team) ? 'me' : ''}"><td>${x.pos}</td><td class="tn">${esc(x.team)}</td><td>${x.p}</td><td>${x.w}-${x.d}-${x.l}</td><td>${x.gd > 0 ? '+' : ''}${x.gd}</td><td><b>${x.pts}</b></td></tr>`).join('');
    const table = `<div class="panel"><h3>${T('Klasemen', 'Standings')}</h3><div class="tscroll"><table class="std"><tr><th>#</th><th>${T('Tim', 'Team')}</th><th>${T('Main', 'P')}</th><th>${T('M-S-K', 'W-D-L')}</th><th>${T('SG', 'GD')}</th><th>${T('Poin', 'Pts')}</th></tr>${tb}</table></div></div>`;
    let list;
    if (resKey === 'epl') list = src.recent.slice(0, 12).map((r) => `<li><span class="d">${fdate(r.date)}</span><span class="m">${esc(r.home)} <b>${r.hg}–${r.ag}</b> ${esc(r.away)}</span></li>`).join('');
    else list = (src.results || []).filter((r) => isMine(r.home) || isMine(r.away)).map((r) => { const h = isMine(r.home), us = h ? r.hg : r.ag, th = h ? r.ag : r.hg; return `<li class="${us > th ? 'w' : us < th ? 'l' : 'd0'}"><span class="d">${us > th ? T('M', 'W') : us < th ? T('K', 'L') : T('S', 'D')}</span><span class="m">${esc(r.home)} <b>${r.hg}–${r.ag}</b> ${esc(r.away)}</span></li>`; }).join('');
    const title = resKey === 'epl' ? T('Hasil terbaru', 'Latest results') : T('Hasil PSMS Medan', 'PSMS Medan results');
    el.innerHTML = table + `<div class="panel"><h3>${title}</h3>${list ? `<ul class="rl">${list}</ul>` : `<p class="muted">${T('Belum ada hasil.', 'No results yet.')}</p>`}</div>`;
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('#resTabs .tab'); if (t) { resKey = t.dataset.k; renderResults(); } });

  // predictions
  let PRED = null, leagueKey = null;
  let BT = null;
  // i18n: Indonesian is the default text in the HTML; English comes from this dictionary
  const EN = {
    nav1: 'Predictions', nav_res: 'Results', nav_c: 'Contact', c_eye: 'Collaboration', c_h: 'Want to collaborate?', c_p: 'Clubs, media, content creators or communities that need data-driven football analysis and predictions: talk to me directly.', c_wa: 'Chat on WhatsApp', res_eye: 'Results', res_h: 'Latest results & standings', res_sub: 'Updated automatically every day from public sources. PSMS highlighted in green. Last update:', nav2: 'Track record', nav3: 'Model', nav4: 'Analysis', nav5: 'Learn',
    h_eyebrow: 'Data-driven football analysis', h_title: 'Football, read <span class="grad">with data.</span>',
    h_lead: 'Match predictions tested honestly: we show when the model is right, when it misses, and how far it sits from the bookmakers. Premier League, Liga 1 and Liga 2 (PSMS Medan).',
    cta1: 'See predictions', cta2: 'Our track record',
    p_eye: 'Predictions', p_h: 'Next matches', p_sub: 'Win / draw / loss probabilities from the model, refreshed automatically every day. Last update:',
    r_eye: 'Track record', r_h: 'Our predictions vs reality', r_sub: 'Every prediction is published before kick-off, then judged as is. A lower Brier score is better (random guessing = 0.67).',
    m_eye: 'Model & backtest', m_h: 'How smart is this model?', m_sub1: 'Tested on', m_sub2: 'Premier League matches the model never saw (Aug 2023 – May 2025), retrained every month using only the past.',
    m_ll: 'Log loss <small>(lower is better)</small>', m_acc: 'Result accuracy',
    m_call: '<b>Honest conclusion:</b> the model learns a lot (far better than random guessing), but <b>none of them beat the bookmaker odds</b>. That is a fair result, and exactly the point: a fair benchmark matters more than a flattering number.',
    m_home: 'Home advantage by season <small>(% home wins)</small>', m_over: 'Teams beating market expectations <small>(points difference)</small>',
    m_dash: 'Technical dashboard', m_gh: 'Source code on GitHub',
    a_eye: 'Analysis', a_h: 'Analysis content archive', a_sub: 'Prediction and review cards we have shared. Tap to enlarge.',
    b_eye: 'Learn', b_h: 'How we learn football analytics',
    b1_h: 'Open learning notes', b1_p: 'La Liga case study with StatsBomb open data and an ethical scraping notebook. Logged every study session.', b1_m: 'Open notes →',
    b2_h: 'Open-source project', b2_p: 'Full pipeline: SQL, Elo features, Poisson model, leak-free backtest, 8 automated tests, CI.', b2_m: 'View on GitHub →',
    f_card: 'Not gambling advice.', f_top: '↑ Kick off', f_logo: 'Club logos and names belong to their respective owners and are used for identification only. Football Lab is an independent project, not affiliated with or endorsed by any club or league.', f_src: 'Data: football-data.co.uk, Wikipedia, ileague.id, StatsBomb Open Data.',
    f1: 'All predictions are for learning and entertainment only; no model here beats the bookmakers.',
    close: 'Close'
  };
  const ID = {};
  document.querySelectorAll('[data-i18n]').forEach((n) => { ID[n.dataset.i18n] = n.innerHTML; });
  const TITLE = { id: 'Football Lab · Bola dibaca pakai data', en: 'Football Lab · Football, read with data' };
  const DESC = { id: 'Prediksi, rekam jejak, dan analisis sepak bola berbasis data: Premier League, Liga 1, PSMS. Jujur soal akurasi, bukan ajakan judi.', en: 'Data-driven football predictions, track record and analysis: Premier League, Liga 1, PSMS. Honest about accuracy, not gambling advice.' };
  function applyStatic() {
    document.documentElement.lang = L;
    document.querySelectorAll('[data-i18n]').forEach((n) => { const k = n.dataset.i18n; n.innerHTML = L === 'en' ? EN[k] : ID[k]; });
    document.querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', L === 'en' ? 'Close' : 'Tutup'); });
    document.title = TITLE[L]; const m = document.querySelector('meta[name="description"]'); if (m) m.content = DESC[L];
    const lb = $('#lang'); lb.textContent = L === 'en' ? 'ID' : 'EN'; lb.setAttribute('aria-label', L === 'en' ? 'Ganti ke Bahasa Indonesia' : 'Switch to English');
    $('#theme').setAttribute('aria-label', T('Ganti tema', 'Toggle theme'));
    if (PRED) $('#updated').textContent = new Date(PRED.updated).toLocaleString(LOC(), { dateStyle: 'medium', timeStyle: 'short' });
  }
  function renderAll() { applyStatic(); const rt = document.querySelector('#leagueTabs [data-k="recap"]'); if (rt) rt.lastChild.textContent = '📊 ' + T('Rekap pekan lalu', 'Last week recap'); renderGallery(); if (PRED && BT) { renderLeague(); renderHero(); renderModel(); renderLedger(); } renderResults(); observe(); }
  $('#lang').onclick = () => { L = L === 'en' ? 'id' : 'en'; try { localStorage.setItem('ss_lang', L); } catch (e) {} renderAll(); };

  let FX = [];
  const pickName = (f, i) => (i === 0 ? f.home : i === 2 ? f.away : null);
  function fixtureCard(f, idx) {
    const p = f.p, i = p.indexOf(Math.max(...p)); const lean = i === 1 ? T('Seri', 'Draw') : pickName(f, i) + T(' menang', ' win');
    const mk = f.market ? `<div class="mk">${T('Pasar (odds tanpa margin)', 'Market (margin-free odds)')}: ${f.market.map((v) => pct(v) + '%').join(' / ')}</div>` : f.venue ? `<div class="mk">${esc(f.venue)}</div>` : '';
    const warn = f.known === false ? `<div class="mk">${T('Ada tim tanpa riwayat, jadi ini tebakan kasar.', 'A team has no history, so this is a rough guess.')}</div>` : '';
    return `<article class="match reveal" tabindex="0" role="button" data-fx="${idx}" aria-label="${esc(f.home)} vs ${esc(f.away)}: ${T('lihat statistik', 'view stats')}"><div class="when"><span>${fdate(f.date)}</span><span>${esc(f.time || '')}</span></div>
<div class="teams"><div class="team">${badge(f.home)}${esc(f.home)}</div><span class="vs">VS</span><div class="team">${badge(f.away)}${esc(f.away)}</div></div>
<div class="pbar" data-w="${p.map((v) => (v * 100).toFixed(1)).join(',')}"><span class="h">${pct(p[0])}%</span><span class="d">${pct(p[1])}%</span><span class="a">${pct(p[2])}%</span></div>
<div class="plegend"><i>${T('Tuan rumah', 'Home')}</i><i>${T('Seri', 'Draw')}</i><i>${T('Tamu', 'Away')}</i></div><div class="pick">${T('Kecenderungan model', 'Model lean')}: <b>${esc(lean)}</b></div>${mk}${warn}<div class="more">${T('Ketuk untuk statistik singkat', 'Tap for quick stats')} →</div></article>`;
  }
  // weekly recap: model (and market) probabilities vs what actually happened
  let recapIdx = 0;
  const OUTN = () => [T('Tuan rumah menang', 'Home win'), T('Seri', 'Draw'), T('Tamu menang', 'Away win')];
  const rounds = (rows) => { const out = []; let prev = null; rows.forEach((r) => { const d = new Date(r.date + 'T00:00:00'); if (!prev || (d - prev) / 864e5 > 3) out.push([]); out[out.length - 1].push(r); prev = d; }); return out; };
  const rlabel = (g) => { const a = g[0].date, b = g[g.length - 1].date; return a === b ? fdate(a) : fdate(a) + ' – ' + fdate(b); };
  const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  function renderRecap(lg) {
    const rec = (lg.track && lg.track.recap) || []; const rs = rounds(rec).reverse();
    if (!rs.length) { $('#leagueInfo').textContent = ''; $('#fixtures').innerHTML = `<div class="empty">${T('Belum ada laga untuk direkap.', 'No matches to recap yet.')}</div>`; return; }
    if (recapIdx >= rs.length) recapIdx = 0;
    const g = rs[recapIdx]; const top = (p) => p.indexOf(Math.max(...p));
    const okM = g.filter((r) => top(r.p) === r.y).length, okK = g.filter((r) => r.market && top(r.market) === r.y).length;
    const hasK = g.every((r) => r.market);
    const pm = avg(g.map((r) => r.p[r.y])), pk = hasK ? avg(g.map((r) => r.market[r.y])) : null;
    $('#leagueInfo').innerHTML = T('Rekap per pekan laga. Prediksi dihitung walk-forward: model hanya memakai data sebelum bulan laga itu, jadi tidak ada bocoran hasil. Bukan ajakan taruhan.', 'Recap by matchweek. Predictions are walk-forward: the model only uses data from before that match month, so no result leakage. Not betting advice.');
    const pills = rs.map((x, i) => `<button class="tab sm ${i === recapIdx ? 'on' : ''}" data-r="${i}">${rlabel(x)}</button>`).join('');
    const rings = ring(okM / g.length, T(`${okM} dari ${g.length}`, `${okM} of ${g.length}`), T('tebakan model benar', 'model picks correct')) + (hasK ? ring(okK / g.length, T(`${okK} dari ${g.length}`, `${okK} of ${g.length}`), T('tebakan odds pasar benar', 'market-odds picks correct')) : '') + ring(Math.min(1, pm / 0.6), pct(pm) + '%', T('rata-rata peluang yang diberi model ke hasil sebenarnya (acak = 33%)', 'avg probability the model gave the real outcome (random = 33%)'));
    const rows = g.map((r) => { const t = top(r.p), hit = t === r.y; const W = r.p.map((v) => (v * 100).toFixed(1));
      return `<div class="rc ${hit ? 'ok' : 'no'}"><div class="rc-h"><span>${fdate(r.date)}</span><b>${esc(r.home)} <i>${esc(r.score.replace('-', '–'))}</i> ${esc(r.away)}</b><span class="pill ${hit ? 'ok' : 'no'}">${hit ? '✓' : '✗'} ${T('model pilih', 'model picked')}: ${esc(OUTN()[t])}</span></div>
<div class="rbar">${W.map((w, i) => `<span class="s${i} ${i === r.y ? 'act' : ''}" style="width:${w}%">${pct(r.p[i])}%</span>`).join('')}</div>
<div class="rc-f">${T('Hasil sebenarnya', 'Actual outcome')}: <b>${esc(OUTN()[r.y])}</b> · ${T('model beri', 'model gave')} ${pct(r.p[r.y])}%${r.market ? ` · ${T('pasar', 'market')} ${pct(r.market[r.y])}%` : ''}</div></div>`; }).join('');
    const chart = g.map((r) => `<div class="hbar ${top(r.p) === r.y ? 'best' : ''}"><div class="row"><span>${esc(r.home)} – ${esc(r.away)} <small>${esc(r.score.replace('-', '–'))}</small></span><b>${pct(r.p[r.y])}%</b></div><div class="track"><div class="fill" data-w="${Math.max(3, r.p[r.y] * 100)}"></div><i class="ref" style="left:33.3%"></i>${r.market ? `<i class="mkr" style="left:${r.market[r.y] * 100}%"></i>` : ''}</div></div>`).join('');
    $('#fixtures').innerHTML = `<div class="recap"><div class="tabs sub">${pills}</div><div class="score-row">${rings}</div>
<div class="grid2"><div class="panel"><h3>${T('Prediksi vs kenyataan per laga', 'Prediction vs reality per match')} <small>${T('bagian dengan garis tebal = hasil sebenarnya', 'outlined segment = actual outcome')}</small></h3><div class="rlegend"><i class="s0"></i>${T('Tuan rumah', 'Home')} <i class="s1"></i>${T('Seri', 'Draw')} <i class="s2"></i>${T('Tamu', 'Away')}</div>${rows}</div>
<div class="panel"><h3>${T('Seberapa yakin model pada hasil yang terjadi', 'How much weight the model put on what happened')} <small>${T('garis putus = tebakan acak 33%', 'dashed = random guess 33%')}${hasK ? T(' · titik oranye = pasar', ' · orange dot = market') : ''}</small></h3>${chart}</div></div></div>`;
    $('#fixtures').querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { recapIdx = +b.dataset.r; renderLeague(); }; });
    requestAnimationFrame(() => $('#fixtures').querySelectorAll('.fill').forEach((f) => { f.style.width = f.dataset.w + '%'; }));
  }
  function renderLeague() {
    document.querySelectorAll('#leagueTabs .tab').forEach((t) => t.classList.toggle('on', t.dataset.k === leagueKey));
    if (leagueKey === 'recap') { renderRecap(PRED.leagues.find((l) => l.key === 'epl') || {}); observe(); return; }
    const lg = PRED.leagues.find((l) => l.key === leagueKey); if (!lg) return;
    const tr = lg.track || {}; const today = new Date().toISOString().slice(0, 10);
    $('#leagueInfo').innerHTML = `Model: ${esc(lg.model)} · ${T('Pembanding', 'Benchmark')}: ${esc(lg.benchmark)}${tr.n ? ` · ${T(`diuji pada ${tr.n} laga musim ini`, `tested on ${tr.n} matches this season`)}` : ''}`;
    const fx = (lg.fixtures || []).filter((f) => f.date >= today); FX = fx;
    const recent = (tr.recent || []).map((r) => { const hit = r.p.indexOf(Math.max(...r.p)) === r.y; return `<tr><td>${fdate(r.date)}</td><td>${esc(r.home)} <b>${esc(r.score)}</b> ${esc(r.away)}</td><td>${pct(Math.max(...r.p))}%</td><td class="${hit ? 'okc' : 'noc'}">${hit ? '✓' : '✗'}</td></tr>`; }).join('');
    const recentHtml = recent ? `<div class="panel recent"><h3>${T('Prediksi vs hasil terbaru', 'Predictions vs latest results')} <small>(${T('model hanya melihat laga sebelumnya', 'model only sees earlier matches')})</small></h3><table><tr><th>${T('Tanggal', 'Date')}</th><th>${T('Hasil', 'Result')}</th><th>${T('Keyakinan', 'Confidence')}</th><th></th></tr>${recent}</table></div>` : '';
    $('#fixtures').innerHTML = (fx.length ? fx.map((f, i) => fixtureCard(f, i)).join('') : `<div class="empty">${T('Belum ada jadwal berikutnya dari sumber data (biasanya jeda antar pekan). Halaman ini terisi otomatis begitu jadwal terbit.', 'No upcoming fixtures from the data source yet (usually a gap between rounds). This page fills in automatically once fixtures are published.')}</div>`) + recentHtml;
    observe(); requestAnimationFrame(() => document.querySelectorAll('.pbar').forEach((b) => { const w = b.dataset.w.split(','); b.querySelectorAll('span').forEach((s, i) => { s.style.width = w[i] + '%'; }); }));
  }
  function renderHero() {
    const lg = PRED.leagues.find((l) => l.key === 'epl') || {}; const tr = lg.track || {};
    const books = tr.models && tr.models.logistic;
    const cells = [[String(BT.results.find((r) => r.model === 'logistic')?.matches || 760), T('laga diuji tanpa bocoran data', 'matches tested, no data leakage')], [books ? f1(books.accuracy * 100) + '%' : '55%', T('akurasi model di musim berjalan', 'model accuracy this season')], [String(LEDGER.length), T('prediksi publik dievaluasi jujur', 'public predictions, honestly reviewed')], ['2', T('liga dipantau tiap hari', 'leagues tracked daily')]];
    $('#heroStats').innerHTML = cells.map(([b, s]) => `<div class="stat reveal"><b>${b}</b><span>${s}</span></div>`).join('');
  }

  // charts
  const NAMES_ID = { bookmaker: 'Odds bandar', logistic: 'Regresi logistik', poisson: 'Model Poisson', grad_boost: 'Gradient boosting', baseline_freq: 'Tebakan acak (frekuensi)' };
  const NAMES_EN = { bookmaker: 'Bookmaker odds', logistic: 'Logistic regression', poisson: 'Poisson model', grad_boost: 'Gradient boosting', baseline_freq: 'Random guess (frequency)' };
  const NM = (k) => (L === 'en' ? NAMES_EN : NAMES_ID)[k];
  function hbars(el, rows, fmt, opt) { // rows: [label, value, cls]
    const mx = Math.max(...rows.map((r) => r[1])), mn = opt && opt.min != null ? opt.min : 0;
    el.innerHTML = rows.map(([l, v, c]) => `<div class="hbar ${c || ''}"><div class="row"><span>${esc(l)}</span><b>${fmt(v)}</b></div><div class="track"><div class="fill" data-w="${Math.max(4, ((v - mn) / (mx - mn || 1)) * 100)}"></div></div></div>`).join('');
    requestAnimationFrame(() => el.querySelectorAll('.fill').forEach((f) => { f.style.width = f.dataset.w + '%'; }));
  }
  function renderModel() {
    const r = BT.results; $('#btN').textContent = r[0] ? r[0].matches : 760;
    const best = Math.min(...r.map((x) => +x.log_loss));
    hbars($('#chartLL'), r.slice().sort((a, b) => a.log_loss - b.log_loss).map((x) => [NM(x.model) || x.model, +x.log_loss, x.model === 'bookmaker' ? 'bk' : +x.log_loss === best ? 'best' : '']), f3, { min: 0.9 });
    hbars($('#chartAcc'), r.slice().sort((a, b) => b.accuracy - a.accuracy).map((x) => [NM(x.model) || x.model, +x.accuracy * 100, x.model === 'bookmaker' ? 'bk' : '']), (v) => f1(v) + '%', { min: 30 });
    // home advantage line chart
    const h = BT.home_advantage; if (h.length) {
      const W = 520, H = 220, P = { l: 34, r: 14, t: 14, b: 28 }; const vals = h.map((d) => +d.home_win_pct); const lo = Math.floor(Math.min(...vals) - 3), hi = Math.ceil(Math.max(...vals) + 3);
      const x = (i) => P.l + (i * (W - P.l - P.r)) / (h.length - 1 || 1), y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
      const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line class="lc-grid" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text x="4" y="${y(v) + 4}">${Math.round(v)}%</text>`).join('');
      const pts = h.map((d, i) => `${x(i)},${y(+d.home_win_pct)}`).join(' ');
      const lab = (s) => `${s.slice(0, 2)}/${s.slice(2)}`;
      $('#chartHome').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${T('Keunggulan kandang per musim', 'Home advantage by season')}">${grid}<polyline class="lc-line" points="${pts}"/>${h.map((d, i) => `<circle class="lc-dot" cx="${x(i)}" cy="${y(+d.home_win_pct)}" r="5"/><text x="${x(i)}" y="${H - 8}" text-anchor="middle">${lab(d.season)}</text><text x="${x(i)}" y="${y(+d.home_win_pct) - 11}" text-anchor="middle" style="fill:var(--ink);font-weight:700">${f1(d.home_win_pct)}</text>`).join('')}</svg>`;
    }
    const o = BT.overperformers.slice(0, 6).map((d) => [`${d.team} (${lab2(d.season)})`, +d.diff, '']);
    hbars($('#chartOver'), o, (v) => '+' + f1(v));
  }
  const lab2 = (s) => `${s.slice(0, 2)}/${s.slice(2)}`;

  // gallery + lightbox
  const GAL = [['feed-psms-sumsel-cup-pred', 'Prediksi Sumsel United vs PSMS (Cup)', 'Sumsel United vs PSMS prediction (Cup)'], ['rekap-sci-1', 'Rekap EPL pekan lalu', 'EPL last-week recap'], ['rekap-sci-2', 'Grafik: keyakinan model', 'Chart: model confidence'], ['rekap-sci-3', 'Peta peluang tiap laga', 'Probability map per match'], ['rekap-sci-4', 'Uji Brier + metode', 'Brier test + method'], ['rekap-next-1', 'Prediksi Liga 1 pekan ini', 'Liga 1 predictions this week'], ['rekap-next-2', 'Peluang Liga 1 (1/2)', 'Liga 1 odds (1/2)'], ['rekap-next-3', 'Peluang Liga 1 (2/2)', 'Liga 1 odds (2/2)'], ['feed-psms-sumsel-review', 'Evaluasi PSMS vs Sumsel United', 'PSMS vs Sumsel United review'], ['feed-psms-sumsel-pred', 'Prediksi PSMS vs Sumsel United', 'PSMS vs Sumsel United prediction'], ['feed-psms-9laga', 'PSMS 9 laga', 'PSMS 9 matches'], ['feed-psms-persiraja-pred', 'Prediksi PSMS vs Persiraja', 'PSMS vs Persiraja prediction'], ['feed-psms-persiraja-hasil', 'Evaluasi PSMS vs Persiraja', 'PSMS vs Persiraja review'], ['feed-psms-persija-pred', 'Prediksi PSMS vs Persija', 'PSMS vs Persija prediction'], ['feed-psms-persija-hasil', 'Evaluasi PSMS vs Persija', 'PSMS vs Persija review'], ['feed-psms-leaguecup', 'Pembuka League Cup', 'League Cup opener'], ['feed-psms-evaluasi8', 'Evaluasi pekan 8', 'Week 8 review'], ['feed-como-pred', 'Prediksi Como vs MU', 'Como vs Man Utd prediction'], ['story-como-hasil', 'Evaluasi Como vs MU', 'Como vs Man Utd review'], ['feed-psms-psgc', 'PSMS di Ciamis', 'PSMS in Ciamis'], ['feed-psms-psis', 'PSMS vs PSIS', 'PSMS vs PSIS'], ['feed-psms-hasil', 'Hasil PSMS', 'PSMS results'], ['feed-psms-data', 'Data PSMS', 'PSMS data'], ['akurasi-1', 'Seri: akurasi model', 'Series: model accuracy'], ['prediksi-1', 'Seri: prediksi', 'Series: predictions'], ['psmsdata-1', 'Seri: data PSMS', 'Series: PSMS data'], ['psmsvspsis-1', 'Seri: PSMS vs PSIS', 'Series: PSMS vs PSIS']];
  let galOpen = false; const GAL_N = 6;
  const renderGallery = () => {
    const list = galOpen ? GAL : GAL.slice(0, GAL_N);
    $('#gallery').innerHTML = list.map(([f, t, e]) => `<img src="img/${f}.png" alt="${esc(T(t, e))}" loading="lazy" data-zoom>`).join('');
    const b = $('#galMore'); b.hidden = GAL.length <= GAL_N;
    b.textContent = galOpen ? T('Tampilkan lebih sedikit', 'Show less') : T(`Lihat selengkapnya (${GAL.length - GAL_N} lagi)`, `View more (${GAL.length - GAL_N} more)`);
  };
  $('#galMore').onclick = () => { galOpen = !galOpen; renderGallery(); if (!galOpen) $('#analisis').scrollIntoView({ behavior: 'smooth' }); };
  document.addEventListener('click', (e) => { const z = e.target.closest('[data-zoom]'); if (z) { $('#lbimg').src = z.src; $('#lbimg').alt = z.alt; $('#lb').hidden = false; } else if (e.target.id === 'lb' || e.target.id === 'lbx') $('#lb').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#lb').hidden = true; });

  // reveal on scroll
  let io = null;
  function observe() { if (!('IntersectionObserver' in window)) { document.querySelectorAll('.reveal').forEach((n) => n.classList.add('in')); return; }
    io = io || new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.in)').forEach((n) => io.observe(n)); }

  // match stats modal
  const mm = $('#mm'), mmBody = $('#mmBody');
  function statRow(label, a, b) { return `<div class="sr"><b>${a}</b><span>${label}</span><b>${b}</b></div>`; }
  function formOf(team) {
    const rs = (RES && RES.epl && RES.epl.recent || []).filter((r) => r.home === team || r.away === team).slice(-5);
    if (!rs.length) return null;
    return rs.map((r) => { const h = r.home === team, gf = h ? r.hg : r.ag, ga = h ? r.ag : r.hg; const c = gf > ga ? 'W' : gf < ga ? 'L' : 'D'; return `<i class="fm ${c}" title="${esc(r.home)} ${r.hg}-${r.ag} ${esc(r.away)}">${c}</i>`; }).join('');
  }
  function openMatch(i) {
    const f = FX[i]; if (!f) return;
    const lg = PRED.leagues.find((l) => l.key === leagueKey);
    const p = f.p, mx = Math.max(...p), li = p.indexOf(mx);
    const tbl = leagueKey === 'epl' && RES && RES.epl ? RES.epl.table : null;
    const row = (t) => tbl && tbl.find((x) => x.team === t);
    const h = row(f.home), a = row(f.away);
    let rows = '';
    if (h && a) {
      rows += statRow(T('Posisi klasemen', 'League position'), '#' + h.pos, '#' + a.pos);
      rows += statRow(T('Poin', 'Points'), h.pts, a.pts);
      rows += statRow(T('M-S-K', 'W-D-L'), `${h.w}-${h.d}-${h.l}`, `${a.w}-${a.d}-${a.l}`);
      rows += statRow(T('Gol (buat-kebobolan)', 'Goals (for-against)'), `${h.gf}-${h.ga}`, `${a.gf}-${a.ga}`);
      rows += statRow(T('Rata-rata gol/laga', 'Goals per game'), f1(h.gf / h.p), f1(a.gf / a.p));
      rows += statRow(T('Kebobolan/laga', 'Conceded per game'), f1(h.ga / h.p), f1(a.ga / a.p));
    }
    const fh = formOf(f.home), fa = formOf(f.away);
    if (fh || fa) rows += statRow(T('Form terakhir', 'Recent form'), fh || '–', fa || '–');
    const note = rows ? '' : `<p class="mnote">${T('Klasemen dan form tim belum tersedia untuk kompetisi ini di sumber data kami. Yang tampil di sini murni hasil hitungan model.', 'Standings and form are not available for this competition in our data sources yet. What you see here comes purely from the model.')}</p>`;
    const gap = Math.round((mx - [...p].sort((x, y) => y - x)[1]) * 100);
    const close = gap < 8 ? T('Laga ketat, hampir tidak ada favorit jelas.', 'A tight match with no clear favourite.') : gap < 20 ? T('Ada kecenderungan, tapi belum kuat.', 'A lean, but not a strong one.') : T('Model cukup condong ke satu sisi.', 'The model leans clearly one way.');
    const mk = f.market ? `<p class="mnote">${T('Pasar (odds tanpa margin)', 'Market (margin-free odds)')}: ${f.market.map((v) => pct(v) + '%').join(' / ')}</p>` : '';
    mmBody.innerHTML = `<h3>${esc(lg ? lg.name : '')} · ${fdate(f.date)} ${esc(f.time || '')}</h3>
<div class="teams big"><div class="team">${badge(f.home)}${esc(f.home)}</div><span class="vs">VS</span><div class="team">${badge(f.away)}${esc(f.away)}</div></div>
<div class="pbar" style="margin-top:14px"><span class="h" style="width:${p[0] * 100}%">${pct(p[0])}%</span><span class="d" style="width:${p[1] * 100}%">${pct(p[1])}%</span><span class="a" style="width:${p[2] * 100}%">${pct(p[2])}%</span></div>
<div class="plegend"><i>${T('Tuan rumah', 'Home')}</i><i>${T('Seri', 'Draw')}</i><i>${T('Tamu', 'Away')}</i></div>
<p class="mnote">${T('Model', 'Model')}: <b>${esc(li === 1 ? T('Seri', 'Draw') : li === 0 ? f.home : f.away)}${li === 1 ? '' : T(' menang', ' win')}</b> (${pct(mx)}%). ${close}</p>
${f.venue ? `<p class="mnote">${T('Stadion', 'Venue')}: ${esc(f.venue)}</p>` : ''}${mk}
<div class="stats">${rows}</div>${note}
<p class="mnote small">${T('Bukan ajakan berjudi. Prediksi hanya untuk belajar dan hiburan.', 'Not gambling advice. Predictions are for learning and entertainment only.')}</p>`;
    mm.hidden = false; document.body.style.overflow = 'hidden'; $('#mmx').focus();
  }
  function closeMatch() { mm.hidden = true; document.body.style.overflow = ''; }
  $('#fixtures').addEventListener('click', (e) => { const c = e.target.closest('.match[data-fx]'); if (c) openMatch(+c.dataset.fx); });
  $('#fixtures').addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const c = e.target.closest('.match[data-fx]'); if (c) { e.preventDefault(); openMatch(+c.dataset.fx); } });
  $('#mmx').onclick = closeMatch; mm.addEventListener('click', (e) => { if (e.target === mm) closeMatch(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mm.hidden) closeMatch(); });

  applyStatic(); renderGallery();
  setTimeout(() => document.querySelectorAll('.reveal').forEach((n) => n.classList.add('in')), 2500);
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => r.json());
  Promise.all([get('data/predictions.json'), get('data/backtest.json'), get('data/results.json').catch(() => null)]).then(([p, b, r]) => {
    PRED = p; BT = b; RES = r; leagueKey = p.leagues[0] && p.leagues[0].key;
    const addRecap = () => $('#leagueTabs').insertAdjacentHTML('beforeend', `<button class="tab" data-k="recap">📊 ${T('Rekap pekan lalu', 'Last week recap')}</button>`);
    $('#leagueTabs').innerHTML = p.leagues.map((l) => `<button class="tab" data-k="${l.key}">${esc(l.name)}</button>`).join(''); addRecap();
    $('#leagueTabs').onclick = (e) => { const t = e.target.closest('.tab'); if (t) { leagueKey = t.dataset.k; renderLeague(); } };
    renderAll();
  }).catch(() => { $('#fixtures').innerHTML = `<div class="empty">${T('Data belum bisa dimuat. Coba muat ulang sebentar lagi.', 'Data could not be loaded. Please reload in a moment.')}</div>`; });
})();
