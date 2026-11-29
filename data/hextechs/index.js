export const HEXTECHS = [
    {
        id: "sample_silver",
        name: "测试·白银",
        rarity: "silver",
        category: "测试",
        description: "视觉样板条目，无实际效果。仅用于验证卡片渲染与选择交互。",
        icon: "assets/icons/sample-silver.svg",
        image: "assets/cards/sample-silver.svg",
        effect: null,
        ai: { enabled: false, priority: 0 },
        sample: true
    },
    {
        id: "sample_gold",
        name: "测试·黄金",
        rarity: "gold",
        category: "测试",
        description: "视觉样板条目，无实际效果。仅用于验证卡片渲染与选择交互。",
        icon: "assets/icons/sample-gold.svg",
        image: "assets/cards/sample-gold.svg",
        effect: null,
        ai: { enabled: false, priority: 0 },
        sample: true
    },
    {
        id: "sample_prismatic",
        name: "测试·棱彩",
        rarity: "prismatic",
        category: "测试",
        description: "视觉样板条目，无实际效果。仅用于验证卡片渲染与选择交互。",
        icon: "assets/icons/sample-prismatic.svg",
        image: "assets/cards/sample-prismatic.svg",
        effect: null,
        ai: { enabled: false, priority: 0 },
        sample: true
    }
];

export function getHextech(id) {
    return HEXTECHS.find((item) => item.id === id) || null;
}

export function getByRarity(rarity) {
    return HEXTECHS.filter((item) => item.rarity === rarity);
}
