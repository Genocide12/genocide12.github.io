<!-- GEN-REPO-SHOWCASE -->
<p align="center"><img src=".github/gen-cover.svg" alt="GEN Projects — project cover" width="100%"></p>

# GEN Projects

[Русский](#русский) · [English](#english) · [Live website](https://genocide12.github.io/) · [Vercel](https://gen-projects.vercel.app/) · [Releases](https://github.com/Genocide12/genocide12.github.io/releases) · [Issues](https://github.com/Genocide12/genocide12.github.io/issues)

**RU:** Единый каталог цифровых проектов, устанавливаемые ярлыки и состояние сборок.

**EN:** Unified digital project catalogue, installable launchers and build health.

[Инструкции / Setup and release notes](.github/GEN-GUIDE.md)

<!-- /GEN-REPO-SHOWCASE -->

**Единый каталог цифровых проектов / Independent digital project portfolio**

[GitHub Pages](https://genocide12.github.io/) · [Vercel — сайт / website](https://gen-projects.vercel.app/) · [Vercel — управление / dashboard](https://vercel.com/genocide12s-projects/gen-projects) · [GitHub](https://github.com/Genocide12)

## Русский

Многостраничный каталог: 23 публичные карточки, 20 основных ссылок на приложения, 8 направлений и отдельный раздел 17 приложений GEN Suite. Поиск, постраничная навигация, RU/EN, статистика. Старые адреса кино-сервисов и инфографика сохранены.

## English

Multi-page portfolio with 23 public entries, 20 primary application links, eight categories and a separate 17-application GEN Suite section. Search, pagination, RU/EN and statistics. Existing film-service routes and infographic are preserved.

## Навигация / Navigation

- [Каталог / Catalogue](https://genocide12.github.io/catalog/)
- [GEN Suite](https://genocide12.github.io/catalog/suite/)
- [Статистика / Statistics](https://genocide12.github.io/catalog/stats/)

Static HTML, CSS and JavaScript. No build dependencies. Application functionality is not implied by a catalogue link.

## Telegram / Уведомления

[Настройка Telegram-бота / Telegram bot setup](https://gen-projects.vercel.app/bot/). The server-side bot uses the public GitHub API and a private Vercel Blob store. Owner-only subscription requires an activation code and a private chat. Daily notifications (06:15 UTC, Hobby schedule) cover new and updated public repositories. `/projects` lists public projects, `/suite` opens the suite, `/updates` checks changes, `/status` and `/stop` manage the owner subscription. GitHub Pages remains static; the Telegram endpoint runs only on Vercel. No credentials in the repository.

Бот использует публичный GitHub API и закрытое хранилище Vercel. Уведомления владельцу после активации в личном чате — один раз в день; по команде `/updates` — дополнительная проверка. Закрытые репозитории не раскрываются.

The owner's private repository inventory is stored as a sensitive production environment variable and is shown only in the activated private Telegram chat. The public website and public bot menu never expose private repository names. / Закрытые репозитории доступны только в привязанном личном чате владельца; публичные страницы их не раскрывают.

## Установка / Installation

GEN Projects поддерживает установку как PWA: [главная](https://genocide12.github.io/) → «Установить». В каждой из 40 активных карточках есть отдельный именованный ярлык `/launch/<slug>/`, индивидуальная PNG-иконка и манифест. Для внешних сайтов ярлык открывает исходный адрес; если приложение имеет собственную PWA, его можно установить непосредственно из его браузерной страницы. Исходники без веб-редактора обозначены отдельно. Офлайн-кэш ограничен порталом и ярлыками; API, Telegram и другие приложения не кэшируются.

GEN Projects can be installed as a PWA. Every active catalogue entry and GEN Suite component has a dedicated named launcher, a PNG icon and a manifest. External sites remain external; install their native PWA directly where supported. Source-only launchers do not create a web editor. Offline caching is limited to portal and launcher resources, not APIs, Telegram or other apps.

## Проверка состояния / Health audit

[Состояние проектов / Project health](https://genocide12.github.io/catalog/status/) — статический снимок проверок CI и HTTP на 13.12.2026. Ссылки на отдельные редакторы GEN Suite не считаются рабочими, пока не проверены по HTTP; ошибки сборки и отсутствующие веб-версии обозначены отдельно.

WoW 3.3.5: единая карточка ведёт на v2; прежний ярлык перенаправляется. / A single WoW entry points to v2; the legacy shortcut redirects.

## Consolidation policy / Объединение

`catalog/consolidation.json` records retired aliases. Keep a single card for the canonical project when synchronising new repositories. Old URLs are retained for compatibility. GENRepos sends one illustrated daily report at 06:15 UTC (09:15 MSK), including days without changes. Private inventory is a snapshot, not live GitHub access. ChatGPT conversation history is not available to the server.

Единые семейства / Unified families: WoW 3.3.5, Filmotiv / Genopoisk, Lenia (core, Aquarium, Pond), GEN Skills. Старые адреса сохранены для совместимости; aliases не добавлять повторно. / Legacy URLs remain compatible; do not re-add aliases.

Старые страницы GEN VPN и GEN Engineering Suite исключены из каталога; индивидуальные редакторы сохранены в GEN Tools. / Retired hub cards removed; individual editors remain in GEN Tools.

## GENRepos — связь с ChatGPT / Chat link

[Telegram @Gen_repos_bot](https://t.me/Gen_repos_bot). /chat opens a private conversation URL, linked by the owner using /linkchat. No conversation is made public. Telegram cannot write directly into an existing ChatGPT conversation. /profile refreshes the bot's localized name, descriptions, commands and avatar. Project events are queued for the digest and delivered immediately to the activated owner when possible.

### Telegram Mini App / Приложение в Telegram

`/app` adds a persistent two-button keyboard (App and Menu), while `/start` also shows an inline Mini App launch button. The native Telegram command menu remains enabled. The Mini App opens the existing public portal, not a separate private service. / Команда `/app` добавляет постоянные кнопки «Приложение» и «Меню»; приложение открывает публичный каталог внутри Telegram.
