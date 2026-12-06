#!/usr/bin/env python3
"""Football Lab daily updater.

1. Premier League results + table from football-data.co.uk
2. Indonesian Liga 2 (Pegadaian Championship) West/East results + tables from Wikipedia
3. Refresh predictions/backtest via football-predictor site_export (best effort)
4. Detect NEW PSMS results -> draft IG caption in organik/liga2/auto + Telegram ping (user posts manually)

Usage: update.py [--no-export] [--no-notify]
Runs in GitHub Actions. Writes data/results.json; state in state.json.
Telegram alerts need env TG_TOKEN and TG_CHAT (repo secrets); otherwise skipped.
"""
import csv, io, json, os, re, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'data')
STATE = os.path.join(os.path.dirname(HERE), 'state.json')
UA = 'football-predictor/1.0 (portfolio project; github.com/andriarezki)'
EPL_URL = 'https://www.football-data.co.uk/mmz4281/2627/E0.csv'
WIKI = 'https://en.wikipedia.org/w/index.php?title={t}&action=raw'
CHAMP = '2026–27 Championship (Indonesia)'
PSMS = 'PSMS'


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40).read().decode('utf-8-sig', errors='ignore')


def table(rows):
    t = {}
    for r in rows:
        for team in (r['home'], r['away']):
            t.setdefault(team, dict(team=team, p=0, w=0, d=0, l=0, gf=0, ga=0, pts=0))
        h, a = t[r['home']], t[r['away']]
        h['p'] += 1; a['p'] += 1; h['gf'] += r['hg']; h['ga'] += r['ag']; a['gf'] += r['ag']; a['ga'] += r['hg']
        if r['hg'] > r['ag']: h['w'] += 1; a['l'] += 1; h['pts'] += 3
        elif r['hg'] < r['ag']: a['w'] += 1; h['l'] += 1; a['pts'] += 3
        else: h['d'] += 1; a['d'] += 1; h['pts'] += 1; a['pts'] += 1
    out = sorted(t.values(), key=lambda x: (-x['pts'], -(x['gf'] - x['ga']), -x['gf'], x['team']))
    for i, x in enumerate(out, 1):
        x['pos'] = i; x['gd'] = x['gf'] - x['ga']
    return out


def epl():
    rows = []
    for r in csv.DictReader(io.StringIO(get(EPL_URL))):
        if not r.get('FTHG'): continue
        d = datetime.strptime(r['Date'], '%d/%m/%Y' if len(r['Date']) == 10 else '%d/%m/%y').date().isoformat()
        rows.append(dict(date=d, home=r['HomeTeam'], away=r['AwayTeam'], hg=int(r['FTHG']), ag=int(r['FTAG'])))
    rows.sort(key=lambda x: x['date'])
    return dict(table=table(rows), recent=rows[-20:][::-1], played=len(rows))


def liga2():
    raw = get(WIKI.format(t=urllib.parse.quote(CHAMP.replace(' ', '_'))))
    i = raw.index('== Results ==')
    j = raw.index('=== East Group ===', i)
    k = raw.index('==', raw.index('=== East Group ===', i) + 20)
    parts = {'west': raw[raw.index('=== West Group ===', i):j], 'east': raw[j:raw.index('== Relegation', j)]}
    upd = re.search(r'\|update\s*=\s*(.+)', parts['west'])
    res = {}
    for g, txt in parts.items():
        nm = dict(re.findall(r'\|name_([A-Z]{3})=\{\{nowrap\|\[\[[^|\]]*\|([^\]]+)\]\]', txt))
        nm.update(re.findall(r'\|name_([A-Z]{3})=\[\[[^|\]]*\|([^\]]+)\]\]', txt))
        nm.update({c: v for c, v in re.findall(r'\|name_([A-Z]{3})=([^\[\n|{]+)\s*$', txt, re.M)})
        rows = [dict(leg=int(l or 1), home=nm[h], away=nm[a], hg=int(x), ag=int(y))
                for l, h, a, x, y in re.findall(r'\|match([12]?)_([A-Z]{3})_([A-Z]{3})\s*=\s*(\d+)[–-](\d+)', txt) if h in nm and a in nm]
        res[g] = dict(table=table(rows), results=rows, played=len(rows))
    res['source_update'] = upd.group(1).strip() if upd else ''
    return res


def telegram(text):
    tok, chat = os.environ.get('TG_TOKEN'), os.environ.get('TG_CHAT')
    if not tok or not chat:
        print('no TG_TOKEN/TG_CHAT, alert skipped')
        return
    body = urllib.parse.urlencode({'chat_id': chat, 'text': text}).encode()
    urllib.request.urlopen(f'https://api.telegram.org/bot{tok}/sendMessage', body, timeout=30).read()


def psms_news(l2, notify):
    mine = [r for r in l2['west']['results'] if PSMS in (r['home'], r['away'])]
    key = lambda r: f"{r['leg']}|{r['home']}|{r['away']}|{r['hg']}-{r['ag']}"
    st = json.load(open(STATE)) if os.path.exists(STATE) else None
    seen = set(st['psms_seen']) if st else None
    new = [r for r in mine if seen is not None and key(r) not in seen]
    if st is None:
        print('first run: baseline saved, no alerts for', len(mine), 'existing PSMS results')
    pos = next((x for x in l2['west']['table'] if x['team'] == PSMS), None)
    for r in new:
        us_home = r['home'] == PSMS; us, them = (r['hg'], r['ag']) if us_home else (r['ag'], r['hg']); opp = r['away'] if us_home else r['home']
        verdict = 'MENANG' if us > them else 'SERI' if us == them else 'KALAH'
        tag = 'kandang' if us_home else 'tandang'
        stats = f"Klasemen Grup Barat: peringkat {pos['pos']}, {pos['pts']} poin dari {pos['p']} laga (selisih gol {pos['gd']:+d})." if pos else ''
        cap = (f"PSMS {verdict}! {r['home']} {r['hg']}-{r['ag']} {r['away']} ({tag}).\n{stats}\n\n"
               f"Model kami sebelumnya bilang apa? Cek rekam jejak prediksi lengkap di footballab.andriarezki.tech\n\n#PSMSMedan #Liga2 #Championship #PSMS")
        if notify:
            telegram(f"⚽ PSMS update: {r['home']} {r['hg']}–{r['ag']} {r['away']} ({verdict}).\n{stats}\n\nDraf caption IG sudah siap:\n\n{cap}\n\nMau kubuatkan kartu hasil/evaluasi prediksi-nya sekalian? Balas saja.")
    json.dump({'psms_seen': [key(r) for r in mine], 'updated': datetime.now(timezone.utc).isoformat(timespec='minutes')}, open(STATE, 'w'))
    return new


def main():
    args = set(sys.argv[1:])
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'results.json')
    old = json.load(open(path)) if os.path.exists(path) else {}
    data = dict(updated=datetime.now(timezone.utc).isoformat(timespec='minutes'))
    for k, fn in (('epl', epl), ('liga2', liga2)):
        try:
            data[k] = fn()
        except Exception as e:  # keep last good data for that league
            print('FAILED', k, type(e).__name__, e)
            if k in old: data[k] = old[k]
    json.dump(data, open(path, 'w'), ensure_ascii=False)
    if 'liga2' in data:
        new = psms_news(data['liga2'], notify='--no-notify' not in args)
        print('new PSMS results:', len(new))
    if '--no-export' not in args:
        try:
            sys.path.insert(0, os.environ.get('PREDICTOR_DIR', 'football-predictor'))
            from src import site_export
            site_export.run(OUT)
        except Exception as e:
            print('export failed (kept old predictions):', type(e).__name__, e)
    print('ok', data['updated'], 'epl', data.get('epl', {}).get('played'), 'west', data.get('liga2', {}).get('west', {}).get('played'), 'east', data.get('liga2', {}).get('east', {}).get('played'))


if __name__ == '__main__':
    main()
