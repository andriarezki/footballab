"""Export structured JSON for the Sport Science site: live predictions, track record, backtest, SQL tables."""
from __future__ import annotations
import csv, json
from datetime import datetime, timezone
from pathlib import Path
from . import data, live, liga1

ROOT = Path(__file__).resolve().parent.parent


def _records(df):
    return [] if df is None or df.empty else df.to_dict("records")


def _league(build):
    return build()


def epl() -> dict:
    paths = data.download(data.LIVE_SEASONS, refresh=("2627",))
    matches = data.parse(paths)
    fx = data.fetch_fixtures()
    pred = live.predict_fixtures(matches, fx) if not fx.empty else None
    return {"key": "epl", "name": "Premier League", "model": "Logistic regression (Elo, form, goals, rest days)",
            "fixtures": _records(pred), "track": live.track_record(matches), "benchmark": "Bookmaker odds (margin removed)"}


def liga1_data() -> dict:
    res = liga1.load_results()
    teams = sorted(set(res["2026-27"]["home"]) | set(res["2026-27"]["away"]))
    fx = liga1.fetch_fixtures(teams)
    pred = liga1.predict(res, fx) if not fx.empty else None
    return {"key": "liga1", "name": "Liga 1 Indonesia", "model": "Time-decayed Poisson attack/defence",
            "fixtures": _records(pred), "track": liga1.track_record(res), "benchmark": "Last season's home/draw/away split"}


def _csv(name):
    p = ROOT / "docs" / name
    return list(csv.DictReader(open(p, encoding="utf-8"))) if p.exists() else []


def run(out_dir: str) -> None:
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    leagues = []
    for fn in (epl, liga1_data):
        try:
            leagues.append(fn())
        except Exception as e:  # one league failing must not blank the site
            print("league failed:", fn.__name__, type(e).__name__, e)
            old = out / "predictions.json"
            if old.exists():
                prev = {l["key"]: l for l in json.load(open(old))["leagues"]}
                k = "epl" if fn is epl else "liga1"
                if k in prev:
                    leagues.append(prev[k])
    (out / "predictions.json").write_text(json.dumps({"updated": datetime.now(timezone.utc).isoformat(timespec="minutes"), "leagues": leagues}, default=str), encoding="utf-8")
    (out / "backtest.json").write_text(json.dumps({"results": _csv("results.csv"), "home_advantage": _csv("sql_home_advantage.csv"),
        "final_table": _csv("sql_final_table.csv"), "overperformers": _csv("sql_biggest_overperformers.csv")}), encoding="utf-8")
