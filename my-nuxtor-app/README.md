# Tehnostrelka 2026: менеджер подписок (Nuxt 4 + Tauri 2)

Клиентское приложение для контроля подписок: вход через Яндекс, импорт возможных подписок из Яндекс Почты (IMAP), ручное управление подписками, аналитика трат и интеграция с Langflow.

## Что умеет приложение

- Регистрация и вход через Яндекс OAuth.
- Онбординг с автопоиском подписок в Яндекс Почте.
- Парсинг писем и PDF-вложений чеков для поиска регулярных списаний.
- Подтверждение найденных подписок свайп-карточками.
- Ручное добавление подписок (платные и пробные сценарии).
- Просмотр и редактирование подписки: цена, ссылка, теги, категории, статус.
- Рейтинг подписок и персональные подсказки при низкой оценке.
- Интеграция с Langflow (чат/ассистент).

## Технологии

- Nuxt 4 (SSR отключен для Tauri-режима)
- Vue 3 + TypeScript
- Nuxt UI + TailwindCSS
- Tauri 2
- nuxt-auth-utils (OAuth + сессии)
- Strapi (внешний API/хранилище данных)

## Требования

- Node.js 20+
- npm (в проекте включен `only-allow npm`)
- Rust toolchain + Tauri prerequisites
- Для мобильной сборки: Android Studio / Xcode (по необходимости)

Инструкции по окружению Tauri: https://tauri.app/start/prerequisites/

## Быстрый старт

```bash
cd my-nuxtor-app
npm install
```

Создайте `.env` на основе примера:

```bash
# macOS/Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Заполните переменные окружения (минимум: Strapi + OAuth Яндекса), затем:

```bash
# веб-версия
npm run dev

# desktop (Nuxt + окно Tauri)
npm run tauri:dev
```

## Переменные окружения

| Переменная | Обязательно | Назначение |
| --- | --- | --- |
| `NUXT_PUBLIC_STRAPI_URL` | Да | Базовый URL Strapi API (обычно с `/api`). |
| `NUXT_OAUTH_YANDEX_CLIENT_ID` | Да | OAuth Client ID Яндекса. |
| `NUXT_OAUTH_YANDEX_CLIENT_SECRET` | Да | OAuth Client Secret Яндекса. |
| `NUXT_OAUTH_YANDEX_REDIRECT_URL` | Да | Redirect URL для OAuth (должен совпадать с настройками приложения Яндекса). |
| `NUXT_YANDEX_MAIL_LOOKBACK_DAYS` | Нет | Глубина поиска писем в днях (по умолчанию `365`). |
| `NUXT_YANDEX_MAIL_MAX_MESSAGES` | Нет | Лимит сообщений для сканирования (по умолчанию `2000`). |
| `NUXT_YANDEX_MAIL_MAX_SUGGESTIONS` | Нет | Лимит подсказок подписок (по умолчанию `100`). |
| `NUXT_LANGFLOW_BASE_URL` | Нет | URL инстанса Langflow. |
| `NUXT_LANGFLOW_FLOW_ID` | Нет | Flow ID для server-side вызовов Langflow. |
| `NUXT_LANGFLOW_API_KEY` | Нет | API Key для Langflow (server-side). |
| `NUXT_LANGFLOW_AUTHORIZATION` | Нет | Альтернативный заголовок Authorization для Langflow. |
| `NUXT_PUBLIC_LANGFLOW_HOST_URL` | Нет | Публичный URL для встроенного виджета Langflow. |
| `NUXT_PUBLIC_LANGFLOW_FLOW_ID` | Нет | Flow ID для фронтового виджета. |
| `NUXT_PUBLIC_LANGFLOW_WINDOW_TITLE` | Нет | Заголовок окна виджета Langflow. |
| `NUXT_PUBLIC_LANGFLOW_API_KEY` | Нет | Публичный API key виджета (если требуется). |
| `TAURI_DEV_HOST` | Нет | Хост для HMR в Tauri dev-режиме (по умолчанию `0.0.0.0`). |
| `TAURI_APPLE_DEVELOPMENT_TEAM`, `APPLE_DEVELOPMENT_TEAM` | Нет | Нужны для iOS-сборок. |

## Основные команды

```bash
npm run dev                 # Nuxt dev (web)
npm run tauri:dev           # Nuxt + Tauri desktop
npm run tauri:build         # релизная desktop-сборка
npm run tauri:build:debug   # debug-сборка Tauri
npm run tauri:dev:android   # запуск на Android (если окружение готово)
npm run tauri:dev:ios       # запуск на iOS/macOS (если окружение готово)
npm run lint                # ESLint --fix
```

## Пользовательский сценарий

1. Пользователь входит через Яндекс (`/auth/yandex`).
2. При первом входе открывается онбординг с предложением просканировать Яндекс Почту.
3. Сервер ищет кандидатов подписок в письмах и PDF-чеках.
4. Пользователь подтверждает/пропускает найденные подписки.
5. Подтвержденные подписки сохраняются в Strapi.
6. Далее доступны экраны `/home`, `/subscriptions`, `/subscriptions/item`.

## Серверные роуты

- `GET /auth/yandex` - OAuth через Яндекс, создание/поиск клиента в Strapi.
- `POST /auth/logout` - очистка сессии.
- `GET /onboarding/yandex-mail` - сканирование почты и генерация подсказок подписок.
- `POST /onboarding/accept-suggestion` - принятие подсказки и создание подписки.
- `GET /langflow/run` - прокси-запуск Langflow по query-параметрам.
- `POST /api/v1/run/[flowId]` - универсальный прокси к Langflow flow.

## Структура проекта

```text
app/
  pages/                    # экраны приложения
  components/               # UI-компоненты
  middleware/auth.global.ts # защита приватных роутов через сессию
server/routes/              # backend-роуты Nuxt (OAuth, onboarding, Langflow)
src-tauri/                  # Tauri часть (desktop/mobile)
```

## Полезные замечания

- Если после OAuth нет доступа к письмам, проверьте scope `mail:imap_ro`.
- Если автопоиск ничего не находит, убедитесь, что в Яндекс Почте включен IMAP.
- Приватные страницы защищены глобальным middleware: без сессии редирект на `/login`.

## Strapi (backend в этом репозитории)

Strapi находится в соседней папке `back tech` и используется как основное API/хранилище данных для Nuxt-приложения.

### Локальный запуск Strapi

```bash
cd "../back tech"
npm install
# Windows PowerShell
Copy-Item .env.example .env
npm run develop
```

После запуска Strapi обычно доступен по `http://localhost:1337`, а API — по `http://localhost:1337/api`.
Для фронта в `my-nuxtor-app/.env` укажите:

```env
NUXT_PUBLIC_STRAPI_URL=http://localhost:1337/api
```

### Какие коллекции использует фронт

- `clients`
- `subscriptions`
- `subscription-clients`
- `categories`
- `tags`

Дополнительно в Strapi есть кастомный роут `POST /api/clients/login`.

### Что проверить в админке Strapi

- Права ролей (`Users & Permissions`) для используемых collection types.
- Публикацию записей (в проекте включен `draftAndPublish`).
- CORS, если фронт и Strapi работают на разных доменах/портах.

## Лицензия

MIT
