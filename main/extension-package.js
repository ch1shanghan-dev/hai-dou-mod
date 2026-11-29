import { createLogger } from "../core/logger.js";
import { createConfig } from "../core/config.js";
import { createCompatibility } from "../core/compatibility.js";
import { HEXTECHS } from "../data/hextechs/index.js";
import { CITIES } from "../data/cities/index.js";
import { createSelectionUI } from "../ui/selection.js";

const PACKAGE_INFO = {
    intro: "<font color=#c9a84c>海斗符文</font> <font color=#00FFFF>0.1.0</font> — 海克斯强化 · 城邦机制（基础工程验证版）",
    author: "池上寒",
    diskURL: "https://github.com/ch1shanghan-dev/hai-dou-mod",
    forumURL: "",
    version: "0.1.0"
};

export function createPackage({ lib, game }) {
    const logger = createLogger(false);
    let config = null;
    let compatibility = null;
    let ui = null;
    let booted = false;
    let arenaCount = 0;

    function bootstrap(source) {
        if (booted) return;
        booted = true;
        try {
            config = createConfig(lib, game, logger);
            logger.setEnabled?.(config.get("debug"));
            compatibility = createCompatibility(lib, game, logger);

            const summary = compatibility.applyAll();
            logger.info(`海斗符文启动（${source}）`, {
                version: PACKAGE_INFO.version,
                hextechs: HEXTECHS.length,
                cities: CITIES.length,
                compatibility: `${summary.applied}/${summary.skipped}/${summary.failed}`
            });

            ui = createSelectionUI({
                doc: document,
                logger,
                onConfirm: (id) => {
                    if (id) logger.info("选择结果已记录（测试）", id);
                }
            });
        } catch (e) {
            logger.error("启动失败", e);
        }
    }

    function openSample() {
        bootstrap("arenaReady");
        if (!ui || !config) return;
        if (!config.get("showSampleUI")) {
            logger.info("样板界面已在配置中关闭");
            return;
        }
        try {
            ui.open({ hextechs: HEXTECHS, cities: CITIES });
        } catch (e) {
            logger.error("样板界面打开失败", e);
        }
    }

    return {
        name: "海斗符文",
        editable: false,
        connect: false,
        content() {
            bootstrap("content");
        },
        precontent() {},
        help: {},
        config: {
            debug: { name: "调试日志", init: false },
            showSampleUI: { name: "启动时显示样板", init: true }
        },
        package: {
            ...PACKAGE_INFO,
            nopack: true
        },
        files: {
            character: [],
            card: [],
            skill: [],
            audio: []
        },
        arenaReady() {
            arenaCount += 1;
            logger.info("进入牌桌", arenaCount);
            openSample();
        },
        prepare() {}
    };
}
