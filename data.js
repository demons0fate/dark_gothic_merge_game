const GAME_DATA = {
  gridSize: 25, // 5x5
  maxEnergy: 30,
  energyRegenSec: 2,

  hero: {
    name: 'Крестоносец',
    maxHp: 100,
    idleKey: 'crusader_idle',
    atkKey: 'crusader_atk'
  },

  // 3 линейки предметов по 5 уровней
  items: {
    sword: {
      type: 'sword',
      label: 'Клинок',
      actionText: 'Ударить',
      tiers: [
        { tier: 1, name: 'Ржавый кинжал', value: 8, key: 'sword_1' },
        { tier: 2, name: 'Пехотный меч', value: 18, key: 'sword_2' },
        { tier: 3, name: 'Полуторный клинок', value: 38, key: 'sword_3' },
        { tier: 4, name: 'Двуручник Инквизиции', value: 78, key: 'sword_4' },
        { tier: 5, name: 'Реликвия Рассвета', value: 160, key: 'sword_5' }
      ]
    },
    potion: {
      type: 'potion',
      label: 'Отвар',
      actionText: 'Выпить',
      tiers: [
        { tier: 1, name: 'Мутная склянка', value: 10, key: 'potion_1' },
        { tier: 2, name: 'Настойка полыни', value: 22, key: 'potion_2' },
        { tier: 3, name: 'Бальзам лекаря', value: 45, key: 'potion_3' },
        { tier: 4, name: 'Кровь мученика', value: 85, key: 'potion_4' },
        { tier: 5, name: 'Эликсир Жизни', value: 150, key: 'potion_5' }
      ]
    },
    torch: {
      type: 'torch',
      label: 'Пламя',
      actionText: 'Зажечь',
      tiers: [
        { tier: 1, name: 'Тлеющая лучина', value: 12, key: 'torch_1' },
        { tier: 2, name: 'Смоляной факел', value: 24, key: 'torch_2' },
        { tier: 3, name: 'Лампада стража', value: 40, key: 'torch_3' },
        { tier: 4, name: 'Освящённый светоч', value: 65, key: 'torch_4' },
        { tier: 5, name: 'Солнце Катакомб', value: 100, key: 'torch_5' }
      ]
    }
  },

  generators: [
    { id: 'anvil', name: 'Наковальня', spawns: 'sword', cost: 1, key: 'gen_anvil' },
    { id: 'satchel', name: 'Сумка', spawns: 'potion', cost: 1, key: 'gen_satchel' },
    { id: 'brazier', name: 'Жаровня', spawns: 'torch', cost: 1, key: 'gen_brazier' }
  ],

  enemies: [
    {
      depth: 'ГЛУБИНА I',
      name: 'КОСТЯНОЙ ПАЛАЧ',
      maxHp: 120,
      damage: 13,
      interval: 4.2,
      idleKey: 'exec_idle',
      atkKey: 'exec_atk'
    },
    {
      depth: 'ГЛУБИНА II',
      name: 'БЕЗУМНЫЙ ФЛАГЕЛЛАНТ',
      maxHp: 210,
      damage: 18,
      interval: 3.8,
      idleKey: 'exec_idle',
      atkKey: 'exec_atk'
    },
    {
      depth: 'ГЛУБИНА III',
      name: 'АРХИВАРИУС СКЛЕПА',
      maxHp: 340,
      damage: 24,
      interval: 3.5,
      idleKey: 'exec_idle',
      atkKey: 'exec_atk'
    }
  ]
};
