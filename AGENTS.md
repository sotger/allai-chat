# allai-chat

Electron-приложение для macOS: несколько AI-сервисов в вертикальных вкладках,
изолированные сессии, релей выделенного текста между вкладками, панель сниппетов.
Линия 2.0 живёт в ветке `2.0`; `main` — релизная линия 1.9.x.

## Harness

Правила общие для DSH и opencode. Где имена инструментов различаются, указаны оба
варианта: DSH — `bash`, `mcp__playwright__load_tools`, `cua_run_code`; opencode —
`shell`, `playwright_*` (через Code Mode), без `cua_run_code`.

## Команды

- `npm run dev` — dev-режим (Electron + Vite)
- `npm run typecheck` — `tsc --noEmit`, обязателен перед любым коммитом
- `npm test` — vitest, на 2026-12-01 было 198 тестов; один файл: `npx vitest run src/shared/tabs.test.ts`
- `npm run build` — сборка без упаковки
- `npm run dist:mac` — DMG + zip для arm64 → `dist-electron/ALLAI-CHAT-<version>-arm64.dmg`
- `npm run install:mac` — копирует собранное приложение в `/Applications`
- `npm run release:mac` — бампает patch-версию, собирает и ставит (только по явной просьбе)

## Правила

- Не коммитить, не пушить, не ставить теги и не публиковать релиз без явной
  просьбы в текущем сообщении.
- Работать в текущей ветке (`2.0`); `main` не трогать для задач 2.0.
- В системе два приложения: `ALLAI-CHAT.app` (1.9.x) и `ALLAI-CHAT 2.0.app`
  (beta, `com.allaichat.app.beta`, свой профиль `Application Support/ALLAI-CHAT 2.0`).
  Не перезаписывать 1.x.
- Пользовательские изменения фиксировать в `docs/CHANGELOG-2.0.md` — это источник
  правды по 2.0.
- Тесты и typecheck должны оставаться зелёными; в отчёте указывать числа.
- Не печатать содержимое куки, токенов и keychain; не логировать секреты.
- Не запускать `npm install` / обновление зависимостей, если об этом не просили.
- Правки минимальные, по задаче; чужие изменения в рабочем дереве не откатывать.
- Подагентам давать точные файлы и диапазоны строк, а не целые папки (`src/**`):
  обзор двух папок стоил около 500k токенов. Один подагент — один узкий вопрос.

## Handoff

- Снимок состояния: `~/Documents/deepseek-harness/default-workspace/handoffs/allai-chat_state.md`,
  не больше 120 строк.
- Архив: `~/Documents/deepseek-harness/default-workspace/handoffs/archive/allai-chat_opencode-readme.txt`
  (~168 КБ, 2800+ строк). Целиком не читать — только нужную секцию или точечный поиск.
- История живёт в git, архиве и поиске по прошлым сессиям, а не в снимке.

## Ритуалы сессии

Фразы-триггеры (регистр, лишние пробелы и порядок слов не важны):

- `allai-chat: продолжаем` — старт.
- `allai-chat: заканчиваем` — финиш, без коммита и пуша.
- `allai-chat: заканчиваем с коммитом` — финиш + коммит, без пуша.
- `allai-chat: заканчиваем с коммитом и пушем` — финиш + коммит + пуш.

Выполнять чеклист целиком, не задавая уточняющих вопросов. В ответе перечислить
выполненные пункты и то, что сделать не удалось.

### Старт («продолжаем»)

Один шаг сбора данных, без исследования. В одном ответе вызови параллельно:

1. `read` файла `~/Documents/deepseek-harness/default-workspace/handoffs/allai-chat_state.md` (limit 200).
2. `read` файла `~/Developer/allai-chat/AGENTS.md` — только если его нет в инструкциях.
3. `shell` (в DSH — `bash`):

```sh
cd ~/Developer/allai-chat || exit 1
echo "== git"; git status -sb; git log --oneline -3
echo "== version"; node -p "require('./package.json').version"
echo "== beta"; /usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "/Applications/ALLAI-CHAT 2.0.app/Contents/Info.plist" 2>/dev/null || echo missing
echo "== 1x"; /usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "/Applications/ALLAI-CHAT.app/Contents/Info.plist" 2>/dev/null || echo missing
```

Потом ответь тремя блоками: где стоим; следующие шаги; расхождения. Код не трогай.

В старте запрещено: `ls`, `git branch -vv`, список тегов, чтение CHANGELOG, чтение
архива, повторное чтение `AGENTS.md`. Если данных не хватает — скажи, чего не
хватает, но не исследуй.

### Финиш («заканчиваем»)

1. Один `shell` (в DSH — `bash`) со всеми фактами:

```sh
cd ~/Developer/allai-chat || exit 1
git status --porcelain; echo "== diff"; git diff --stat
echo "== log"; git log --oneline -3
echo "== version"; node -p "require('./package.json').version"
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "/Applications/ALLAI-CHAT 2.0.app/Contents/Info.plist" 2>/dev/null || echo missing
echo "== junk"; git status --porcelain | grep '^??' || true; ls -d .playwright-mcp 2>/dev/null; find . -maxdepth 1 \( -name '*.log' -o -name '*.dmg' \) 2>/dev/null
```

2. Если менялись `src/**`, `package.json`, `electron.vite.config.ts` или
   `scripts/**` — один `shell`: `npm --prefix ~/Developer/allai-chat run typecheck`,
   затем `npm --prefix ~/Developer/allai-chat test`. Иначе пропусти и скажи.
3. Если менялось пользовательское поведение — допиши `docs/CHANGELOG-2.0.md`.
4. Коммит — только при «с коммитом»: `git add -A` и осмысленное сообщение. Пуш —
   только при «и пушем». Иначе ничего не коммить и не пушить.
5. Одним шагом: перезапиши снимок (`write`) и вставь запись в архив (`edit`) сразу
   после шапки — дата, 3–5 строк статуса и дайджест 10–15 строк.
6. Сверь снимок, CHANGELOG и git; расхождения исправь в снимке.
7. Ответ: 5–7 пунктов. Явно «закоммичено / не закоммичено», тесты, следующие шаги.

## Отладка UI

- Веб-флоу (логины, редиректы, 400): Playwright MCP. Смотреть console и network,
  скриншоты у пользователя не запрашивать.
  - DSH: инструменты работают on-demand — сначала `mcp__playwright__load_tools`,
    затем нужные.
  - opencode: инструменты уже доступны как `playwright_*` (или через Code Mode);
    отдельный `load_tools` не нужен.
- Само приложение (Electron), `ALLAI-CHAT 2.0`:
  - DSH: Computer Use (`cua_run_code`).
  - opencode: прямого Computer Use нет; использовать Playwright MCP для веб-части
    и `osascript`/системные команды для окна Electron, либо автотесты.
- Лог логинов: `~/Library/Application Support/ALLAI-CHAT 2.0/browser-sign-in.log`.

## Структура

- `src/main` — main-процесс, `src/preload` — мост, `src/renderer` — UI, `src/shared` — общий код и тесты.
- `docs/` — CHANGELOG-2.0, CLIPS-2.0, SIGNING, скриншоты.
