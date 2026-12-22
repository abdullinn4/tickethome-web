# pages/ — намеренно пустая

Эта папка нужна, чтобы Next.js не принял `src/pages` (слой «pages» из Feature-Sliced Design) за Pages Router.
Если в корне есть `pages/`, Next ищет страницы только здесь и игнорирует `src/pages`.

Роуты приложения лежат в `app/` (App Router). Не добавляй сюда файлы страниц.
