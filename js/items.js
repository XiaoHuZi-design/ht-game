(function (global) {
  'use strict';

  /**
   * 22 hilarious modern-life & workplace balance items.
   * weight: positive = pushes down, negative = helium buoyancy lifts UP!
   * width / height: relative visual block dimensions (scaled to canvas).
   * tier: 1 (light/early), 2 (medium), 3 (heavy/boss), 'float' (buoyant special).
   */
  const ITEM_CATALOG = [
    // Tier 1: Light & Fun
    {
      id: 'iced_americano',
      name: '冰美式续命',
      short: '冰美式',
      emoji: '☕',
      weight: 1.5,
      w: 50,
      h: 46,
      color: '#F3DFC1',
      accent: '#8B5A2B',
      tier: 1,
      roast: '连一杯冰美式都端不稳，今天建议直接请假躺平。',
    },
    {
      id: 'slacking_fish',
      name: '带薪摸鱼',
      short: '摸鱼',
      emoji: '🐟',
      weight: 1.2,
      w: 54,
      h: 38,
      color: '#D5EEF7',
      accent: '#2A7B9B',
      tier: 1,
      roast: '摸鱼摸太狠，一不小心把人生天秤摸翻了。',
    },
    {
      id: 'boss_pie',
      name: '老板画的大饼',
      short: '画大饼',
      emoji: '🫓',
      weight: 0.7,
      w: 84,
      h: 36,
      color: '#FDE8B8',
      accent: '#C47B1B',
      tier: 1,
      tag: '超大超轻',
      roast: '这饼看着大其实全是空气，偏偏还把你带沟里了。',
    },
    {
      id: 'melatonin',
      name: '凌晨褪黑素',
      short: '褪黑素',
      emoji: '💊',
      weight: 1.0,
      w: 44,
      h: 38,
      color: '#E7E0FA',
      accent: '#6B4CC2',
      tier: 1,
      roast: '吃褪黑素都没救回来，天秤直接进入深度失眠。',
    },
    {
      id: 'bubble_tea',
      name: '三分糖奶茶',
      short: '奶茶',
      emoji: '🧋',
      weight: 1.8,
      w: 48,
      h: 50,
      color: '#F8DFC8',
      accent: '#A85F34',
      tier: 1,
      roast: '都点三分糖了怎么还是这么沉？热量守恒诚不欺我。',
    },
    {
      id: 'read_no_reply',
      name: '已读不回',
      short: '已读不回',
      emoji: '💬',
      weight: 1.4,
      w: 52,
      h: 40,
      color: '#E3F2E1',
      accent: '#3B7A3E',
      tier: 1,
      roast: '一句已读不回，直接让心态天秤当场倾覆。',
    },
    {
      id: 'lunch_mystery',
      name: '中午吃啥难题',
      short: '中午吃啥',
      emoji: '🍱',
      weight: 2.1,
      w: 58,
      h: 42,
      color: '#FCE2D4',
      accent: '#C95A2E',
      tier: 1,
      roast: '纠结中午吃啥耗光了你今天所有的平衡力。',
    },

    // Tier 2: Medium Daily Pressure
    {
      id: 'late_phone',
      name: '凌晨三点刷手机',
      short: '熬夜刷机',
      emoji: '📱',
      weight: 2.6,
      w: 46,
      h: 54,
      color: '#DCE7F9',
      accent: '#365FA3',
      tier: 2,
      roast: '熬夜一时爽，第二天手抖直接把天秤送走。',
    },
    {
      id: 'spicy_noodle',
      name: '深夜螺蛳粉',
      short: '螺蛳粉',
      emoji: '🍜',
      weight: 2.9,
      w: 60,
      h: 44,
      color: '#FBD9CE',
      accent: '#BD3D24',
      tier: 2,
      roast: '这碗螺蛳粉后劲太大，隔着屏幕都把天秤熏翻了。',
    },
    {
      id: 'cat_overlord',
      name: '逆子猫主子',
      short: '猫主子',
      emoji: '🐱',
      weight: 3.3,
      w: 56,
      h: 46,
      color: '#FBEBD1',
      accent: '#B56E22',
      tier: 2,
      roast: '猫主子一屁股坐上去，还顺脚把你的天秤踹翻了。',
    },
    {
      id: 'weekly_meeting',
      name: '三小时周会',
      short: '无尽周会',
      emoji: '🎤',
      weight: 3.5,
      w: 62,
      h: 44,
      color: '#EAE3F8',
      accent: '#5E4299',
      tier: 2,
      roast: '废话文学密度太高，天秤听完当场罢工。',
    },
    {
      id: 'credit_bill',
      name: '下月花呗账单',
      short: '账单',
      emoji: '🧾',
      weight: 3.9,
      w: 52,
      h: 54,
      color: '#FFE4E1',
      accent: '#C83B3B',
      tier: 2,
      roast: '账单金额太真实，你的钱包和天秤一起塌方了。',
    },
    {
      id: 'overtime',
      name: '临时紧急加班',
      short: '临时加班',
      emoji: '💼',
      weight: 4.1,
      w: 64,
      h: 46,
      color: '#E6DFD5',
      accent: '#5B4B3E',
      tier: 2,
      roast: '下班前十分钟说加班，谁的天秤能顶得住啊？',
    },
    {
      id: 'mental_drain',
      name: '深夜精神内耗',
      short: '精神内耗',
      emoji: '🌀',
      weight: 4.4,
      w: 56,
      h: 52,
      color: '#D9E5E8',
      accent: '#39626E',
      tier: 2,
      roast: '想太多真的会变沉！建议今晚少内耗多睡觉。',
    },

    // Tier 3: Heavyweights
    {
      id: 'boss_at_all',
      name: '领导周末@所有人',
      short: '@所有人',
      emoji: '📢',
      weight: 5.2,
      w: 66,
      h: 48,
      color: '#FAD8D4',
      accent: '#BA2D22',
      tier: 3,
      tag: '高危重物',
      roast: '周末群里一句“在吗”，直接给天秤干成粉碎性骨折。',
    },
    {
      id: 'green_fund',
      name: '满仓绿油油基金',
      short: '满仓绿',
      emoji: '📉',
      weight: 5.7,
      w: 60,
      h: 52,
      color: '#D4F0DE',
      accent: '#1F7A48',
      tier: 3,
      tag: '高危重物',
      roast: '大盘一跳水，你的天秤也跟着跌停了。',
    },
    {
      id: 'urge_marriage',
      name: '过年亲戚催婚',
      short: '亲戚催婚',
      emoji: '💍',
      weight: 6.1,
      w: 64,
      h: 50,
      color: '#FCDCE8',
      accent: '#B32B60',
      tier: 3,
      tag: '高危重物',
      roast: '“有对象了吗？”一句话重达六吨，天秤当场投降。',
    },
    {
      id: 'client_v9',
      name: '甲方第9版需求',
      short: '甲方v9',
      emoji: '💣',
      weight: 6.8,
      w: 58,
      h: 56,
      color: '#3A322E',
      accent: '#F59E0B',
      dark: true,
      tier: 3,
      tag: '核弹级',
      roast: '“再改回第一版吧”——压垮天秤的终极核弹！',
    },
    {
      id: 'friday_urgent',
      name: '周五17:59改Bug',
      short: '周五急单',
      emoji: '🔥',
      weight: 7.2,
      w: 62,
      h: 54,
      color: '#422622',
      accent: '#FF6B4A',
      dark: true,
      tier: 3,
      tag: '核弹级',
      roast: '周五下班前一分钟来急单，神仙也救不了这杆秤。',
    },
    {
      id: 'mortgage_30y',
      name: '三十年房贷',
      short: '30年房贷',
      emoji: '🏠',
      weight: 7.8,
      w: 72,
      h: 56,
      color: '#2B2928',
      accent: '#E59A38',
      dark: true,
      tier: 3,
      tag: '终极泰山',
      roast: '三十年房贷一压，谁来都得老老实实翻车。',
    },

    // Special: Buoyant Negative-Weight Helium Lifters!
    {
      id: 'surprise_dayoff',
      name: '意外多放一天假',
      short: '意外放假',
      emoji: '🎈',
      weight: -2.2,
      w: 54,
      h: 54,
      color: '#D8F1FF',
      accent: '#1E78C8',
      tier: 'float',
      tag: '减压浮力',
      roast: '放假太嗨把天秤拽上天了！快乐过头也能翻车。',
    },
    {
      id: 'payday_bonus',
      name: '工资提前到账',
      short: '发工资啦',
      emoji: '💸',
      weight: -3.0,
      w: 58,
      h: 50,
      color: '#D9FAEB',
      accent: '#188559',
      tier: 'float',
      tag: '强力浮力',
      roast: '发工资开心到飘起来，顺手把另一边掀翻了！',
    },
  ];

  // Deterministic PRNG (Mulberry32) for Daily Challenge so everyone worldwide gets identical deck today
  function hashDateSeed(dateStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < dateStr.length; i++) {
      h ^= dateStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getTodayDisplay() {
    return getTodayKey().replace(/-/g, '.');
  }

  /**
   * Smart wave deck generator:
   * - Turn 1..3: friendly tier 1 items to teach mechanics quickly
   * - Turn 4..7: mix of tier 1 + tier 2
   * - Turn 8+: full chaos including heavyweights & occasional buoyant lifters!
   */
  function createItemGenerator(mode) {
    const seed = mode === 'daily'
      ? hashDateSeed('LIBRA-' + getTodayKey())
      : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const rng = createRng(seed);

    const t1 = ITEM_CATALOG.filter((i) => i.tier === 1);
    const t2 = ITEM_CATALOG.filter((i) => i.tier === 2);
    const t3 = ITEM_CATALOG.filter((i) => i.tier === 3);
    const tFloat = ITEM_CATALOG.filter((i) => i.tier === 'float');

    let turn = 0;
    const recentIds = [];
    let lastWasFloat = false;

    function pick(arr) {
      let choice = arr[Math.floor(rng() * arr.length)];
      if (arr.length > 1) {
        let tries = 0;
        while (recentIds.includes(choice.id) && tries < arr.length) {
          choice = arr[(arr.indexOf(choice) + 1) % arr.length];
          tries += 1;
        }
      }
      recentIds.push(choice.id);
      if (recentIds.length > 2) recentIds.shift();
      lastWasFloat = choice.tier === 'float';
      return { ...choice };
    }

    return {
      seed,
      next() {
        turn += 1;
        const r = rng();
        if (turn <= 2) {
          return pick(t1);
        }
        if (turn <= 5) {
          return pick(r < 0.55 ? t1 : t2);
        }
        if (turn === 6) {
          // Introduce first buoyant balloon early so players love the twist!
          return pick(tFloat);
        }
        if (turn <= 9) {
          if (!lastWasFloat && r < 0.14) return pick(tFloat);
          if (r < 0.45) return pick(t1);
          if (r < 0.85) return pick(t2);
          return pick(t3);
        }
        // Wave 10+: Dramatic high-stakes mix
        if (!lastWasFloat && r < 0.15) return pick(tFloat);
        if (r < 0.30) return pick(t1);
        if (r < 0.62) return pick(t2);
        return pick(t3);
      },
    };
  }

  function getTitleAndRank(count, score) {
    if (count >= 25) {
      return {
        stamp: '端水真神',
        rank: 'SSS 级',
        comment: '牛顿看了连夜改写杠杆原理，建议去杂技团当总教练！',
        percentile: '击败全球 99.6% 玩家',
      };
    }
    if (count >= 18) {
      return {
        stamp: '职场端水宗师',
        rank: 'SS 级',
        comment: '一手托房贷一手端美式，这碗水被你端出艺术感了。',
        percentile: '击败全球 96.4% 玩家',
      };
    }
    if (count >= 12) {
      return {
        stamp: '稳健打工人',
        rank: 'S 级',
        comment: '抗压能力超群！离封神就差那么一丢丢手稳。',
        percentile: '击败全球 84.2% 玩家',
      };
    }
    if (count >= 7) {
      return {
        stamp: '摇摆天秤人',
        rank: 'A 级',
        comment: '前半场稳如老狗，后半场突然上头，典型现代人状态。',
        percentile: '击败全球 58.7% 玩家',
      };
    }
    if (count >= 3) {
      return {
        stamp: '手抖实习生',
        rank: 'B 级',
        comment: '天秤还没热身完呢就翻车了，建议再来一局挽尊！',
        percentile: '击败全球 27.3% 玩家',
      };
    }
    return {
      stamp: '天秤粉碎机',
      rank: 'C 级',
      comment: '开局秒翻！物理老师正在提着40米长杠杆赶来的路上。',
      percentile: '击败全球 6.8% 玩家',
    };
  }

  global.LibraItems = {
    ITEM_CATALOG,
    getTodayKey,
    getTodayDisplay,
    createItemGenerator,
    getTitleAndRank,
  };
})(window);
