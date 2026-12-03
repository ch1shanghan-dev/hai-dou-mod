/* 无名海斗 · 字体注入（全扩展共用）
 * 马善政毛笔楷书（OFL）随扩展打包，不依赖玩家系统字体。
 * 选择界面 / 图鉴 / 数据榜都从这里取，避免只在某个界面里注册导致其它界面掉回楷体。
 */

let done = false;

export function ensureFont({ doc, win, assetBase, logger }) {
  if (done) return;
  done = true;
  const url = (p) => encodeURI((assetBase || "") + p);
  const file = url("assets/fonts/mashanzheng.woff2");
  try {
    const style = doc.createElement("style");
    style.setAttribute("data-wdh-font", "");
    style.textContent =
      '@font-face{font-family:"WDH MaShan";' +
      `src:url("${file}") format("woff2");` +
      "font-weight:400;font-style:normal;font-display:swap;}" +
      "@keyframes wdhPrismFlow{0%{background-position:0% 50%}100%{background-position:200% 50%}}" +
      ".wdh-prism-flow{animation:wdhPrismFlow 6s linear infinite}";
    (doc.head || doc.documentElement).appendChild(style);
    if (doc.fonts && win.FontFace) {
      const face = new win.FontFace("WDH MaShan", `url("${file}") format("woff2")`);
      face
        .load()
        .then((f) => {
          doc.fonts.add(f);
          logger && logger.info("标题字体已加载");
        })
        .catch((e) => logger && logger.warn("标题字体加载失败，回退系统楷体", e && e.message));
    }
  } catch (e) {
    logger && logger.warn("字体注入失败", e);
  }
}
