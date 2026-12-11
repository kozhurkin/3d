# Каталог декоров ЭГГЕР (`catalog.json` + изображения и миниатюры)

Скрипт `fetch-decors.js` (Node.js 18+ и кроссплатформенный `sharp`, без зависимости от утилит ОС) выгружает каталог https://www.egger-russia.ru/furniture-interior-design/, нормализует данные в единый `catalog.json`, скачивает дедуплицированные изображения (`decor/`, `plate/`), генерирует квадратные миниатюры (`thumb/`, `160×160` webp) и вычисляет средний цвет (`hex`, `h, s, l`) каждого декора.

## Установка

```bash
cd egger && npm install
```

## Структура `catalog.json`

- **`meta`** — источник, дата обновления, число декоров и физические размеры картинок в мм (`imageSizesMm`).
- **`structures`** — справочник структур (`ST9`, `ST40`, `TM`…): `{ name, sync, finish }`.
- **`categories`** — 4 категории (`wood`, `uni`, `material`, `white`).
- **`subcategories`** — 24 подкатегории (`oak`, `walnut`, `marble`, `uni`…): `{ category, name }`.
- **`products`** — 17 видов продукции (`ldsp`, `mdf_fw`, `ps_top`, `ps_smart`, `wt_post`, `hpl`, `edging`…): `{ group, name }`.
- **`images`** — дедуплицированный реестр по ключу рисунка (`H1385`, `F416`, `U702`…): внутри сгруппированы `decor`, `plate`, `thumb`, `plate_js` (`plates/<stem>.js` — повёрнутый на 90° JPEG 900×1600 для ленивой загрузки в 3D, включая `file://`), `decor_full`, `plate_full`.
- **`decors`** — словарь всех 379 декоров по каноническому ключу `id` (`H1385_ST40`, `F416_ST10`, `U702_ST9`):
  - `code` — оригинальный артикул (`H1385 ST40`, `AF/F416 ST10`) для Базиса (`b3d.js`);
  - `decor`, `structure`, `name`, `category`, `subcategory`, `isNew`, `directional`;
  - `color` — `{ hex, h, s, l, ncs, ral }`;
  - `products`, `productsStock` — массивы ключей `products`;
  - `combinations` — массив ключей `decors` (100% валидные ссылки);
  - `image` — единый ключ набора картинок в `catalog.images` (напр. `"H1385"`);
  - `slug` — хвостик URL на сайте ЭГГЕР.

## Что в git

- `catalog.json`, `images/thumb/` (миниатюры, ~1,3 МБ) и `plates/` (текстуры плит для 3D, ~27 МБ) — их берёт приложение:
  миниатюры текстурных плит сборка (`build.js`) вшивает в `index.html`, плиты страница грузит лениво из `egger/plates/` рядом с собой.
  Нет миниатюры или плиты у текстурной плиты каталога — сборка падает.
- `images/decor/`, `images/plate/` (фото с сайта, 200+ МБ) — не в git: из них скрипт делает миниатюры, плиты и средний цвет.

## Запуск

```bash
# Полная выгрузка: catalog.json + decor, plate + миниатюры thumb (160×160 webp) + цвета hex/hsl
node egger/fetch-decors.js

# Компактный JSON без форматирования (в одну строку)
node egger/fetch-decors.js --minify

# Пересчитать миниатюры и цвета без повторного парсинга сайта
node egger/fetch-decors.js --skip-scrape --images none

# Докачать полноразмерные сканы плит (2800×1300 мм) только для ЛДСП
node egger/fetch-decors.js --skip-scrape --only-ldsp --images plate_full --thumb-size 0
```
