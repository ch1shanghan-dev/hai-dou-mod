const PREFIX = "extension_无名海斗_";

const DEFAULTS = {
  // 键名必须与 main/package.js 的 config 块一致，否则读不到引擎开关。
  debug: false,
  participantMode: "playerOnly",
  grantInterval: "1",
  netMode: "auto"
};

export function createConfig(lib, logger) {
  const state = { ...DEFAULTS };

  for (const key of Object.keys(DEFAULTS)) {
    const full = PREFIX + key;
    try {
      if (lib.config && full in lib.config) state[key] = lib.config[full];
    } catch (e) {
      logger.warn("读取配置失败", key, e);
    }
  }

  function get(key) {
    return state[key];
  }

  return { get, all: () => ({ ...state }), PREFIX };
}
