# GEN Projects — руководство / guide

## Русский

- Откройте [GitHub Pages](https://genocide12.github.io/) или [Vercel](https://gen-projects.vercel.app/).
- Для локального запуска: `python -m http.server 8000` из корня репозитория. Откройте `http://localhost:8000/`. API Telegram на таком сервере не работает.
- PWA устанавливается через меню браузера; сохранённые ярлыки ведут на страницы запуска.
- Список исключений и объединений: `catalog/consolidation.json`.
- Релиз `snapshot-2026-12-13` — снимок исходников, не гарантия функциональной готовности.

## English

- Open the GitHub Pages or Vercel website above.
- For a local static preview, run `python -m http.server 8000` from the repository root. Telegram's server API requires Vercel.
- Install the PWA through the browser; launchers open individual project pages.
- Consolidation policy: `catalog/consolidation.json`.
- The snapshot release is a source archive, not certification of functionality.

## Release verification

Review CI, live URLs and open issues before using a snapshot in production. Existing stable releases are unchanged.
