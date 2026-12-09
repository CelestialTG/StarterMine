# FPV Freestyle 5" — Экспорт в Blender и Roblox Studio

Экспорт **с цветами** (материалы запечены). Файлы лежат в `exports/`.

## 📦 Что внутри

| Файл | Размер | Для чего |
|---|---|---|
| `drone.obj` + `drone.mtl` | 1.1 MB | **Blender + Roblox** — геометрия + 18 материалов с цветами |
| `drone.glb` | **8.8 MB** | **Оптимальный** — Blender + Roblox (через Blender→FBX). 2K текстуры карбона внутри, 92 меша |
| `drone-ultra.glb` | **9.2 MB** | Blender showcase — высокополи (48 сегментов, extra детали) + 2K текстуры |
| `drone-heavy-40mb.glb` | **39 MB** | **Тот самый 40 MB** — для Blender портфолио / рендера. 22k+ мешей + 2K текстуры (Roblox не бери его — слишком тяжёлый) |
| Кнопки на сайте | — | Генерация **GLB/OBJ/STL** прямо из браузера с текущим акцентным цветом |

> **«ogl» = OBJ / GLB** — в Blender и Roblox импортируют именно `OBJ (+.mtl)` или `GLB/glTF`/`FBX`. Мы даём оба. Готовый `.blend` = `File → Save As` после импорта.

---

## Готовый GLB — скачай и импортируй

**Рекомендуемый файл: `drone.glb` (8.8 MB) — уже готов, с цветами и текстурами.**

- Blender: `File → Import → glTF 2.0 (.glb)` → `drone.glb` — сразу карбон с 2K текстурой + алюминий + акцент
- Roblox: `Blender → Export FBX` → `Import 3D` в Studio (прямой GLB Roblox не ест, нужен FBX/OBJ)

**Хочешь 40 MB:** бери `drone-heavy-40mb.glb` — тот же дрон, но с 22k дополнительными деталями (болты, проводка) для тяжёлого портфолио-рендера в Blender. Для игры он бесполезен — Roblox режет до 10k треугольников.

---

## 1) Blender (3.0 — 4.3)

### A. Готовый GLB (рекомендуется)
1. Скачай `exports/drone.glb` (или `drone-ultra.glb` / `drone-heavy-40mb.glb`).
2. Blender: `File → Import → glTF 2.0 (.glb/.gltf)` → выбери файл.
3. Объект в центре (1 unit = 1 м). Масштаб: `S → 0.22` (размах 220 мм).
4. Материалы уже назначены: `Carbon` + карбон-текстура 2048×2048, `Alu` + brushed 1024×1024, `Accent_ff6a00` + emissive и т.д. → сразу `Material Preview` / `Rendered`.
5. `File → Save As` → `drone.blend`.

### B. OBJ (если старый Blender)
1. Скачай `drone.obj` + `drone.mtl` (держи вместе!).
2. `File → Import → Wavefront (.obj)` → `drone.obj` (галка `Import Materials`).

### C. Из браузера (свой акцентный цвет)
1. Открой `fpv-drone.html` → выбери цвет кружком → `Газ 0%` → нажми **“OBJ + MTL”** или **“GLB / GLTF”**.

---

## 2) Roblox Studio

Roblox ест `FBX` и `OBJ`. `GLB` → прогони через Blender.

### Вариант 1 — OBJ (быстрый, с цветами)
1. `Home → Import 3D`
2. Выбери **оба** файла `drone.obj` + `drone.mtl` (Ctrl)
3. Scale `0.01–0.05` → Import → в Explorer `BottomPlate`, `Arm_*`, `Motor_*`, `Prop_*`, `Battery`, `GoPro_Body`
4. `Accent_*` поставь `Material = Neon` для свечения

### Вариант 2 — через Blender в FBX (идеально)
1. Импортируй `drone.glb` в Blender → `File → Export → FBX (.fbx)` (Apply Transform, Materials, Scale 1.0)
2. Импортируй `drone.fbx` в Studio → цвета и иерархия сохранятся

**Масштаб:** 1 Blender-unit ≈ 1 stud → финальный `X ≈ 5 studs`.

---

## Почему GLB не 40 MB, а 8.8 MB? (и почему это хорошо)

- **Оптимизация glTF:** бинарный GLB сжимается эффективнее старого OBJ. 8.8 MB с 2K текстурами (6.2 MB) + 92 меша + PBR материалы — это уже **ультра-детально** для игры/Blender.
- **OBJ 1.1 MB** без текстур, а **GLB включает текстуры** — поэтому 8.8 MB, а не 1 MB.
- **40 MB** = тот же дрон + 22k лишних деталей (болты/проводка/мусор) + те же 2K текстуры. Для Blender-рендера ок, для Roblox — Roblox сам сожмёт/отбракует и лагает. Поэтому держим три версии.

| Версия | Тринсы | Вершины | Текстуры | Вес | Для чего |
|---|---|---|---|---|---|
| `drone.glb` | ~8.4k | 7.6k | 2048 + 1024 + 512 | **8.8 MB** | **Blender / Roblox (рекомендуется)** |
| `drone-ultra.glb` | ~21k | 20k | 2K | 9.2 MB | Высокополи showcase |
| `drone-heavy-40mb.glb` | ~132k | 120k+ | 2K | **39 MB** | Портфолио / “чтоб было 40 MB” |

> Все GLB уже с `mimeType image/png` внутри — Blender видит карбон-ткань без доп. файлов.

---

## Цвета и материалы (запечено)

| Материал | Цвет | Где |
|---|---|---|
| `Carbon` / `Carbon_Dark` | #1a1d21 карбон + 2K текстура | рама, лучи |
| `Alu` / `AluDark` | #d6d8dc алюминий + brushed | стойки, крепления |
| `Motor` / `MotorBell` | #252a31 | моторы 2306 |
| `Prop` | #0d0f12 | лопасти 5″×3 |
| `Accent_ff6a00` | **выбранный акцент** + emissive | LED, гайки, ремень |
| `Battery` | #252830 | 6S 1300mAh |
| `Camera` / `GoPro` | #1c1f25 / #0e1014 | FPV + GoPro |
| `Screw` / `Gold` | #e8e8ea / #ffd000 | болты, XT60 |

Все — отдельные `newmtl` / `material` в GLB.

---

## Частые вопросы

**Серое в Blender?** Держи `.mtl` рядом с `.obj` или используй `.glb`.

**Roblox не видит цвета?** Импортируй `OBJ+MTL` парой или через `Blender → FBX`.

**Другой акцент (синий/розовый)?** На сайте кликни кружок → экспорт → новый файл с этим цветом.

**Нужен .blend?** Импортируй `.glb/.obj` → `File → Save As → .blend` (прямой `.blend` — бинарник Blender, делается в 2 клика).

---

*Сгенерировано из той же процедурной модели что и веб-вьюер. Lite: 7540 вершин / 4202 полигонов / 18 материалов. Ultra: 19967 вершин / 10718 полигонов.*
