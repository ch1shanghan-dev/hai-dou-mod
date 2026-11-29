export const CITIES = [
    {
        id: "piltover",
        name: "皮尔特沃夫",
        description: "金色、蓝色、精密机械、海克斯科技。",
        image: "assets/cities/piltover.svg",
        triggers: ["game_start", "round_start", "death"],
        sample: true
    },
    {
        id: "zaun",
        name: "祖安",
        description: "绿色、紫色、化学工业、危险实验。",
        image: "assets/cities/zaun.svg",
        triggers: ["game_start", "round_start", "death"],
        sample: true
    },
    {
        id: "bilgewater",
        name: "比尔吉沃特",
        description: "深蓝、铜色、海盗、黑市与冒险。",
        image: "assets/cities/bilgewater.svg",
        triggers: ["game_start", "round_start", "death"],
        sample: true
    }
];

export function getCity(id) {
    return CITIES.find((item) => item.id === id) || null;
}
