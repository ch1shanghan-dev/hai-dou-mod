const PREFIX = "[海斗符文]";

export function createLogger(initialEnabled = false) {
    let enabled = initialEnabled;
    const shouldLog = () => enabled && typeof console !== "undefined";

    return {
        setEnabled(value) {
            enabled = !!value;
        },
        info(...args) {
            if (shouldLog()) console.log(PREFIX, ...args);
        },
        warn(...args) {
            if (shouldLog()) console.warn(PREFIX, ...args);
        },
        error(...args) {
            console.error(PREFIX, ...args);
        }
    };
}
