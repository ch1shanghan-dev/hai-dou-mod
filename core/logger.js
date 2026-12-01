const PREFIX = "[无名海斗]";

export function createLogger(initialEnabled = false) {
  let enabled = initialEnabled;
  return {
    setEnabled(v) {
      enabled = !!v;
    },
    info(...a) {
      if (enabled) console.log(PREFIX, ...a);
    },
    warn(...a) {
      if (enabled) console.warn(PREFIX, ...a);
    },
    error(...a) {
      console.error(PREFIX, ...a);
    }
  };
}
