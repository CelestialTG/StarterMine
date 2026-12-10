# YZI Inspector

Добровольная **read-only** проверка компьютера игрока Rust на подозрительное ПО:
читы, remote-access утилиты, dual-use инструменты, подозрительные процессы и
драйверы, артефакты Windows-истории. Ничего не удаляет, не изменяет, не
скрывает и не блокирует. Результаты — это **доказательства для человека**, а
не автоматический приговор.

> **Честно о главном:** приложение **не содержит ни одной сигнатуры Rust-читов**.
> Публично подтверждённых SHA-256/имён файлов читов у авторов нет, а выдумывать
> их означало бы ложные обвинения. Категория `RustCheat` в базе правил пуста,
> и интерфейс показывает это явно. База правил расширяема: положите свой
> проверенный файл в `%LocalAppData%\YZI Inspector\Rules\detection-rules.json`
> (см. Settings → Import).

## Возможности

- **12 экранов** с рабочей навигацией: Dashboard, New Scan, Scan Progress,
  Cheat Detection, Steam Accounts, Remote Access, Processes & Drivers,
  Windows History, Evidence Center, Reports, Settings, About.
- **Движок правил**: SHA-256 / имена файлов / пути / подписи / PE / композитные
  условия с группами сигналов / исторические артефакты. У каждого правила —
  Rule ID, severity, confidence, описание источника и версия базы.
- **4 вердикта**: `CONFIRMED`, `SUSPICIOUS`, `INFORMATIONAL`, `INCONCLUSIVE`;
  **5 уровней severity**. Никаких «процентов вероятности» и автобанов.
- **Scan Engine**: ID скана, режимы Quick / Extended / RustGameDirs, отмена,
  пауза, живой журнал, изоляция ошибок модулей (сбой одного модуля не роняет
  скан — он честно попадает в limitations).
- **Steam Inspector**: `loginusers.vdf`, SteamID64, библиотеки, appmanifest'ы.
  **Никогда** не читает пароли, токены, Steam Guard.
- **Remote Access Inspector**: AnyDesk / TeamViewer / RustDesk / Parsec и
  аналоги — «установлено» означает *возможность*, а не вину.
- **Windows History**: Prefetch, UserAssist, event log, Amcache-метаданные,
  InstallHistory. Недоступный источник показывается как **Unavailable** —
  никогда как «чисто».
- **Отчёты** JSON + HTML с предпросмотром перед записью, SHA-256-манифестом
  (`*.manifest.json`) и проверкой целостности. HTML генерируется без внешних
  ресурсов, всё экранируется.
- **Обновление базы правил**: валидация JSON и схемы **до** замены, бэкап
  `.bak`, опциональная detached-подпись RSA-PSS SHA-256 (без ключа — честное
  предупреждение, удалённо без ключа — отказ), только `https://`.

## Стек

C# · **.NET 8 (LTS)** · **WPF** · **MVVM** · constructor DI · SQLite
(Microsoft.Data.Sqlite, WAL) · System.Text.Json · xUnit · SHA-256 (streaming).

## Структура

```
YZI.Inspector/
├── YZI.Inspector.sln
├── Directory.Build.props          # версия 1.0.0, LangVersion, Nullable
├── rules/detection-rules.json     # встроенная база правил (без RustCheat-сигнатур)
├── assets/app.ico                 # иконка приложения (256/48/32/16)
├── scripts/build.ps1              # restore → build → test → publish
├── src/
│   ├── Domain/                    # POCO-модели: Finding, ScanRecord, Rule, …
│   ├── Core/                      # IClock, IAppLogger, AppPaths, VdfParser, DI-контейнер
│   ├── Detection/                 # RuleDatabase, JsonRuleStore, DetectionEngine, цели матчинга
│   ├── Infrastructure/            # SHA-256, PE, подписи, ридеры ФС/процессов/Steam/forensics
│   ├── Scanning/                  # ScanEngine + 6 модулей (Quick=4, Extended=6, RustDirs=2)
│   ├── Data/                      # SQLite: история сканов, findings, журнал обновлений
│   ├── Reporting/                 # JSON/HTML писатели, манифест, TryVerifyIntegrity
│   ├── Application/               # ScanCoordinator, RuleEngineHost, Settings, AppComposition (DI)
│   └── Presentation/              # WPF: темы, 13 VM, 12 Views, MainWindow
└── tests/YZI.Inspector.Tests.csproj  # xUnit
```

**Зависимости между слоями** строго вниз: `Domain ← Core ← Detection ←
Infrastructure/Scanning/Data/Reporting ← Application ← Presentation`.

## Сборка (Windows)

Требуется **.NET 8 SDK** и интернет для первой restore (NuGet:
`Microsoft.Data.Sqlite`, `Microsoft.Win32.Registry`, xUnit).

```powershell
# обычный релиз
.\scripts\build.ps1

# релиз + тесты
.\scripts\build.ps1 -Tests

# релиз + тесты + self-contained публикация в dist\
.\scripts\build.ps1 -Tests -Publish
```

Публикация: `dist\YZI.Inspector.exe` — **win-x64, self-contained, single-file**
(запускается без установленного .NET).

Или вручную:

```powershell
dotnet restore YZI.Inspector.sln
dotnet build YZI.Inspector.sln -c Release
dotnet test tests/YZI.Inspector.Tests.csproj -c Release
dotnet publish src/Presentation/YZI.Inspector.Presentation.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o dist
```

## Первый запуск

1. Запустите `YZI.Inspector.exe`.
2. **New Scan** → подтвердите согласие владельца ПК (обязательно), выберите
   режим → **Start Scan**.
3. Следите за прогрессом и журналом на **Scan Progress**; пауза и отмена
   доступны всегда.
4. Разберите находки в **Evidence Center** (фильтры, поиск, статусы
   «подтверждено / ложное срабатывание / требует проверки»).
5. **Reports** → Export JSON/HTML (сначала предпросмотр) → при необходимости
   **Verify integrity**.

Данные хранятся локально в `%LocalAppData%\YZI Inspector\`
(`history.db`, `Rules\`, `Reports\`, `Logs\`, `settings.json`). Телеметрии нет.

## Тесты

```powershell
dotnet test tests/YZI.Inspector.Tests.csproj -c Release
```

Покрытие: валидность встроенной базы правил (уникальность ID, пустой
RustCheat), матчинг (позитив/негатив/key-value), детерминированные сценарии
ScanEngine (согласие, режимы, изоляция сбоев, отмена, прогресс), SHA-256
(известный вектор, кэш, отмена), PE-парсер (синтетический PE / не-PE),
файловый сканер (фильтры, отмена, отсутствующий каталог), отчёты
(round-trip, HTML-экскейпинг, манифест + обнаружение подделки), импорт правил
(отказ на битом JSON и нарушении схемы, hot-reload), RSA-PSS подписи,
SQLite-история (round-trip, review-статусы). Все данные — безвредные
временные файлы.

## Ограничения (честно)

- Парсинг Amcache — только метаданные (наличие/время), без глубокого чтения
  hive.
- Prefetch с компрессией MAM показывается как *Unavailable*.
- Удалённые обновления правил работают только при настроенном `https://`
  источнике и ключе проверки.
- Отсутствие находок **не является** доказательством чистоты — это
  зафиксировано в каждом отчёте.
- Сборка и тесты выполняются на Windows; в этой среде (Linux без .NET SDK)
  проект прошёл структурную валидацию (XML/JSON/баланс кода), но
  `dotnet build/test` нужно прогнать на машине с .NET 8 SDK.

## Лицензия и этика

Только для добровольной проверки **собственного** или явно разрешенного
ПК. Никаких инжектов, обхода AV/anti-cheat/UAC, скрытых драйверов,
кейлоггеров и извлечения паролей/токенов — ни в коде, ни в планах.
