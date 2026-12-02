# Kamnaa ♥ Sweater Day

A ~15 minute interactive 3D love story (FastAPI backend + plain HTML/JS/Three.js frontend).

## Run locally (Windows PowerShell)

```powershell
cd "c:\My Folder\projects\sweater-day"
.\env\Scripts\Activate.ps1
uvicorn backend.main:app --reload
```

Open http://127.0.0.1:8000 in Chrome / Edge, press **Enter**, go full screen (⛶ button), sound on.
(Internet is needed for the Three.js library and Google Fonts, both loaded from CDNs.)

If you ever need to reinstall packages: `.\env\Scripts\python.exe -m pip install -r requirements.txt`

## Story / timing

| # | Chapter | Length |
|---|---------|--------|
| 0 | Welcome screen (3D heart) | until she clicks Enter |
| I | The Cold Forest – couple walks through snowy pines | 3:20 |
| II | Warm Hearts – campfire, aurora, dance, sweater gift | 3:35 |
| III | The Surprise – rub the frost to reveal the sweater, then her pencil sketch draws itself | ~1:45 |
| IV | A Thousand Wishes – moonlit lake, lanterns | 2:30 |
| – | "Would you like to order it?" (the **No** button runs away), Great choice, checkout with coupon, order placed | ~1:30 |
| V | Heart galaxy, fireworks, her portrait, final message | 2:30 |

## Edit the words

All captions, timings, prices, the coupon code and the delivery date text are in
`backend/story.json` (restart is not needed – just refresh the page).
Delivery text: `order.delivery_text` and `chapters.thanks.sub`.

## Jump to a chapter while testing

After pressing Enter the show starts at the beginning. Use a hash to start elsewhere:

`http://127.0.0.1:8000/#romance`  ·  `#lake@100` (100 s into the lake chapter)

Chapters: `forest`, `romance`, `reveal`, `lake`, `ask`, `checkout`, `finale`.
(Hit F5 after changing the hash.)

## Project layout

```
backend/main.py        FastAPI: serves the site, /api/story, /api/order
backend/story.json     all text + timings
frontend/index.html    page
frontend/css/style.css
frontend/js/           scenes (forest, romance, lake, finale, welcome), people, audio, reveal, ui, main
frontend/img/          kamnaa.jpg (her photo -> sketch), sweater.jpg
```

## Before publishing

* Her photo is in `frontend/img/kamnaa.jpg`. If you push to GitHub, make the repo **private**
  (Render/Vercel can still deploy private repos).
* Render start command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
