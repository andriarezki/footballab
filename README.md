# Football Lab

Live site: https://footballab.andriarezki.tech

Premier League and Indonesian Liga 2 results, tables, model predictions and an honest track record.
A GitHub Action refreshes the data three times a day and deploys the static site to GitHub Pages.

- `tools/update.py` pulls results (football-data.co.uk, Wikipedia), runs the export from
  `predictor/` (a snapshot of [football-predictor](https://github.com/andriarezki/football-predictor)), writes `data/*.json`.
- Optional Telegram alert on new results: set repo secrets `TG_TOKEN`, `TG_CHAT` and repo variable `NOTIFY=1`.
