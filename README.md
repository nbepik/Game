# Miami Nights

Оффлайн open-world в браузере (цель по ощущениям — уровень Bayday.io, без мультиплеера).

## Запуск

Нужен **локальный сервер** (модули ES + GLB не открываются через `file://`).

```bash
cd miami-nights
npx --yes serve -p 3000
```

Открой http://localhost:3000

Или в VS Code: Live Server / в Python: `python -m http.server 3000`

## Управление

| Клавиша | Действие |
|---------|----------|
| Клик по экрану | Захват мыши (камера) |
| WASD | Ходьба / руль |
| E | Сесть / выйти из машины |
| Shift | Бег / буст |
| M | Карта |
| Пробел | Следующая реплика в диалоге |

## Структура

```
miami-nights/
  index.html
  css/style.css
  js/game.js
  assets/models/
    sedan.glb      — легковая (Vinish, CC BY)
    sports.glb     — спорткар
    suv.glb        — SUV
    character.glb  — временный персонаж (Khronos CesiumMan)
  README.md
```

## Как заменить модели (важно для «как Bayday»)

Положи свои `.glb` в `assets/models/` с теми же именами **или** поправь пути в `js/game.js` → `loadModels()`.

Рекомендуется:

1. **Персонаж** — Mixamo (FBX → GLB в Blender) или Quaternius Ultimate Animated Character (CC0): walk / run / idle.
2. **Машины** — любые game-ready GLB ~2–5k tris, колёса отдельными мешами по желанию.
3. **Здания** — модульные low-poly city packs (Kenney, Quaternius City).

Формат: **GLB** (один файл). В Blender: File → Export → glTF 2.0 → GLB.

## Что уже есть

- Загрузка настоящих GLB-машин (не кубы)
- Город Майами: дороги, отели, неон, пляж, пирс
- Мышиный look + pointer lock
- 5 сюжетных миссий с диалогами
- Полиция с дистанцией (не клипаются в машину)
- Карта / GPS
- Мобильный тач-стик

## Чего ещё нет (следующий шаг)

- Стрельба и укрытие
- Несколько типов оружия
- Анимации walk/run на нормальном скелете
- Больше уникальных кварталов
- Магазины / покупка машин

Пришли GLB персонажа (с анимациями walk/run) — подключу вместо CesiumMan.
