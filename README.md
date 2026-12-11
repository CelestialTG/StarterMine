# RUST PRINT — C# desktop app

Нативное приложение для Windows на C# / WinForms. Внешние NuGet-пакеты не нужны.

## Запуск на Windows

1. Установите **.NET 8 SDK**.
2. Запустите `build-windows.bat`, чтобы собрать готовый `.exe`, или откройте PowerShell в папке проекта и выполните:

```powershell
dotnet run --project RustPrinter.csproj
```

## Собрать автономный `.exe`

```powershell
dotnet publish RustPrinter.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true
```

Готовый файл будет здесь:

```text
bin\Release\net8.0-windows\win-x64\publish\RustPrinter.exe
```

## Возможности

- квадратная пиксельная сетка 32–128;
- кисть с квадратным размером, выбор точки, заливка и ластик;
- HEX-цвет в обычном режиме и пресетная палитра;
- режим **«Один цвет · без HEX»**;
- импорт картинок из файла, перетаскиванием или Ctrl+V;
- одноцветный перенос изображения с дизерингом Флойда—Стейнберга;
- отмена/повтор, локальное автосохранение, PNG-экспорт и текстовый отчёт.
