# Скрытые старые версии страниц сайта

## Space, 16 декабря 2026

16 декабря 2026 года на сайт выложены новые страницы Handsong Space (ветка space-page-v2):
главная Space, «Как устроено» и «Начало работы», на русском и английском.
Старые версии этих страниц не удалены. Они скрыты: в меню на них нет ссылок, поисковикам
закрыты (meta robots noindex и заголовок X-Robots-Tag для /archive/ в apps/site/vercel.json).

Где лежат старые версии:
- в коде: apps/site/archive/space-2026-12/ (шесть страниц и их старый space.css);
- на сайте:
  - https://handsong.app/archive/space-2026-12/ru/space/
  - https://handsong.app/archive/space-2026-12/ru/space/how/
  - https://handsong.app/archive/space-2026-12/ru/space/start/
  - https://handsong.app/archive/space-2026-12/space/
  - https://handsong.app/archive/space-2026-12/space/how/
  - https://handsong.app/archive/space-2026-12/space/start/
- в истории git: последняя версия dev со старыми страницами — коммит 64cd114.

Это готовые HTML-файлы, генератор (tools/site-pages.mjs) их не пересобирает и не трогает.
Ссылки внутри старых страниц ведут на текущие страницы сайта.
Чтобы вернуть старую страницу на место, скопируйте её index.html из архива на прежний адрес
или возьмите тексты из tools/site/space.mjs в коммите 64cd114.

Что ещё изменилось вместе с новыми страницами:
- короткие ссылки для писем: https://handsong.app/k/КЛЮЧ ведёт на https://space.handsong.app/?k=КЛЮЧ
  (редирект в apps/site/vercel.json);
- на сайте слово «мир» вместо «комната»; в панели приложения пока «Комната», переименование отложено.
