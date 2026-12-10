# Сборка шкафа в «Раскладке» (`src/js/assembly/`)

Наружу только `assembly`. Файлы — по порядку `data-files` в `src/app.html`:
- `index` — постоянные, матричные помощники;
- `order` — сценарий (`scenario`; `assembly.of(current)` — по `order`, `stages` из `computeParts` комнаты);
- `timeline` — шкала; `player` — `VIEWS[id].assembly`; `pose` — где детали в момент t;
- `lift` — высота дуг полёта (раз на шкалу);
- `shots` — план камеры на каждый сегмент (когда он начинается) и что с какого ракурса видно (`sights`);
- `fits` — крепёж по ходу сборки; `record` — запись сборки в видео (кнопка ⬇ в панели и плеере; покадрово, файл — `src/js/mp4.js`); `controls` — кнопки в панели комнаты (проигрывание, «камера следит»; запись видео);
  `thumbs` — картинки этапов (изделие в сборе); `overlay` — плеер на сцене (полоса внизу `#viewer`); `api` — `attach`.

В раскладку (`roomLayout`, `common.js`) — только через её `ext`: у комнаты `layout.ext: assembly.attach` в `roomKit(…)`; сценарий — `ORDER`, `STAGES` в её файле.
Сборки нет в `furniture/` и `common.js`. Открытое — `ASSEMBLY-PLAYER.md`, плеер на сцене — сделанное и решения — `docs/done/ASSEMBLY-OVERLAY.md`, сделанное и решения (камера, подъём, проходы) — `docs/done/ASSEMBLY-PLAYER.md`;
видео — сделанное и решения — `docs/done/ASSEMBLY-VIDEO.md`; проверки — часть `assembly` (`tools/smoke/assembly/`, по модулям).
