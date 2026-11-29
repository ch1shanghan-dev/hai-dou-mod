export function createCompatibility(lib, game, logger) {
    const registry = [];

    function register(entry) {
        if (!entry || typeof entry.id !== "string") {
            logger.error("兼容性条目缺少 id，已忽略", entry);
            return false;
        }
        if (registry.some((item) => item.id === entry.id)) {
            logger.warn("兼容性条目重复注册", entry.id);
            return false;
        }
        registry.push({ ...entry, status: "pending" });
        return true;
    }

    function applyAll() {
        let applied = 0;
        let skipped = 0;
        let failed = 0;
        for (const entry of registry) {
            try {
                if (entry.optional && !entry.target) {
                    entry.status = "skipped";
                    skipped += 1;
                    continue;
                }
                if (typeof entry.apply === "function") {
                    entry.apply({ lib, game, logger });
                }
                entry.status = "applied";
                applied += 1;
            } catch (e) {
                entry.status = "failed";
                failed += 1;
                logger.error(`兼容性条目 ${entry.id} 失败`, e);
            }
        }
        logger.info(`兼容性摘要：应用 ${applied} / 跳过 ${skipped} / 失败 ${failed}`);
        return { applied, skipped, failed, registry };
    }

    return { register, applyAll, list: () => registry.slice() };
}
