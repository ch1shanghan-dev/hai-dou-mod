const KEY = "hai_dou_mod_config_v1";
const PREFIX = "extension_海斗符文_";

const DEFAULTS = {
    debug: false,
    candidateCount: 3,
    showSampleUI: true,
    theme: "landscape"
};

export function createConfig(lib, game, logger) {
    let state = { ...DEFAULTS };

    function readEngine(key) {
        try {
            const full = PREFIX + key;
            if (lib.config && full in lib.config) return lib.config[full];
        } catch (e) {
            logger.warn("读取引擎配置失败", key, e);
        }
        return undefined;
    }

    function load() {
        const next = { ...DEFAULTS };

        try {
            const raw = localStorage.getItem(KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object") Object.assign(next, parsed);
            }
        } catch (e) {
            logger.warn("本地配置读取失败，使用默认值", e);
        }

        for (const key of Object.keys(DEFAULTS)) {
            const engineValue = readEngine(key);
            if (engineValue !== undefined) next[key] = engineValue;
        }

        state = next;
        logger.info("配置已载入", {
            source: "engine+localStorage",
            debug: state.debug,
            showSampleUI: state.showSampleUI
        });
    }

    function save(next) {
        state = { ...state, ...next };
        try {
            localStorage.setItem(KEY, JSON.stringify(state));
            return true;
        } catch (e) {
            logger.error("配置写入失败", e);
            return false;
        }
    }

    function get(key) {
        return state[key];
    }

    load();

    return { load, save, get, all: () => ({ ...state }), KEY };
}
