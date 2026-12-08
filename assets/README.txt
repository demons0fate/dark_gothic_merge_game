Папка assets/ для графики «СКЛЕП СЛИЯНИЯ»
=========================================
1. Положи нарезанные картинки (.webp или .png с прозрачным фоном) в эту папку.
2. В файле art.js добавь их имена в массив CUSTOM_ASSETS (например, 'crusader_idle.webp').
   Так игра загрузит ровно твои файлы и не будет слать лишние 404-запросы в консоль
   (важно для модерации Яндекс Игр).

Рекомендуемые имена файлов:
Фоны биомов:
  bg_catacombs.webp  (или bg_biome_1.webp)
  bg_biome_2.webp
  bg_biome_3.webp

Герои (стойка + кадр удара):
  crusader_idle.webp,    crusader_atk.webp
  plague_idle.webp,      plague_atk.webp
  necromancer_idle.webp, necromancer_atk.webp

Враги (стойка + кадр удара):
  executioner_idle.webp, executioner_atk.webp  (Костяной Палач)
  spearman_idle.webp,    spearman_atk.webp     (Скелет-страж)
  cultist_idle.webp,     cultist_atk.webp      (Культист)
  ghoul_idle.webp,       ghoul_atk.webp        (Упырь)
  boss_knight_idle.webp, boss_knight_atk.webp  (Рыцарь Праха — босс 1 эт.)

Предметы (уровни 1–5):
  Мечи Крестоносца:  sword_1.webp  .. sword_5.webp
  Колбы Доктора:     plague_1.webp .. plague_5.webp
  Магия Некроманта:  necro_1.webp  .. necro_5.webp
  Зелья лечения:     potion_1.webp .. potion_5.webp
  Факелы (свет):     torch_1.webp  .. torch_5.webp

Генераторы:
  gen_anvil.webp   (Наковальня Крестоносца)
  gen_satchel.webp (Сумка лечения)
  gen_brazier.webp (Жаровня света)
