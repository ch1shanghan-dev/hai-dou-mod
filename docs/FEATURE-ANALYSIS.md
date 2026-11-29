# 两项新功能的接口核验与踩坑预判

> 用户诉求（2026-11-30）：
> 1. 扩展设置里加开关「背景跟随城邦」——本局对局背景换成城邦图片，可自由开关，保留用户原有背景设置。
> 2. 选择的海克斯要出现在武将框旁边——局内随时能看到已选了哪些海克斯。
> 3. 城邦数量会持续增加，数据结构必须可扩展。
>
> 本文只做核验与方案分析，**不改代码**。等用户给具体方向后再实现。

---

## 1. 背景跟随城邦

### 1.1 引擎背景机制（已核验）

背景有两层，必须分清：

**A. 根元素背景（启动时设置）**
- `noname/init/index.js:800-826 setBackground()`：
  ```js
  document.documentElement.style.backgroundImage = 'url("' + lib.assetURL + "image/background/" + htmlbg + '.jpg")';
  document.documentElement.style.backgroundSize = "cover";
  document.documentElement.style.backgroundPosition = "50% 50%";
  document.documentElement.style.height = "100%";
  ```
- 值来自 `localStorage[lib.configprefix + "background"]`（`configprefix = "noname_0.9_"` + `__dirname` 首字母派生）。
- `noname/library/init/index.js background()` 负责把 `lib.config.image_background` 写进这个 localStorage。
- 支持随机背景（JSON 数组）与 `custom_` 前缀（走 IndexedDB `game.getDB("image", key)`）。

**B. 玩家框/主题背景（运行时切换）**
- `noname/init/index.js`：`ui.css.player_stylesheet = lib.init.sheet('#window .player{background-image:url("...");...}')`
- `ui.css.border_stylesheet`：`#window .player>.framebg{...}`
- 这些是独立 stylesheet，由主题/皮肤设置驱动。

### 1.2 真正的坑（不是猜，是源码事实）

1. **不能直接改 `lib.config.image_background`**：那是用户的持久设置，改了就是破坏用户偏好。用户明确要"保留我自己喜欢的背景"。
2. **不能直接改 `document.documentElement.style.backgroundImage`**：这会覆盖用户当前背景，且关闭开关时无法可靠还原——随机背景、`custom_` IndexedDB 背景都可能被冲掉。
3. **十周年UI 有独立外观系统**：`extension/十周年UI/src/config/handlers/appearance-handlers.js` 里大量 `ui.arena.dataset.*` 和 `game.saveConfig("extension_十周年UI_*")`，还会在改设置后 `game.reload()`。它控制 border/outcrop/rightLayout 等。我的覆盖层必须与之共存，不能触发 reload。
4. **"对局背景"到底指哪一层不确定**：是根元素那张全屏 jpg，还是 `#window .player` 的玩家框背景？用户说"局内背景"，从 `image_background` 的语义看更可能是根元素。这点需要用户确认。

### 1.3 建议方案（等确认）

**推荐：覆盖层，不动原值。**
- 在 `documentElement` 下插入一个专用 `<div>`（z-index 低于所有 UI，高于原背景），用城邦图作 `background-image`。
- 开启时创建/显示，关闭时移除——**完全不碰** `lib.config`、localStorage、`documentElement.style`。
- 这样用户的原背景原封不动，开关即时生效，无 reload。
- 城邦图路径从 `data/cities/index.js` 的 `image` 字段读；城邦数量增加时只需往注册表加条目。
- 若用户要的是 `#window .player` 那层，则改为插入独立 stylesheet 并在关闭时移除该 sheet，同样不动原 sheet。

**必须新增的设置项**：`backgroundFollowCity`（默认 false——尊重用户原设置）。
城邦选择结果需要持久化到"本局"状态，不能写进全局配置。

---

## 2. 已选海克斯显示在武将框旁

### 2.1 已核验的挂载事实

- 玩家节点结构：`player.node` 存在，且有 `player.node.avatar`（池子魔将 `csh_interact.js:915` 明确检查 `player.node && player.node.avatar`）。
- 十周年UI 会主动重设头像：`player.node.avatar.setBackground(name, "character")`（appearance-handlers.js）。任何挂在 avatar 内部的自定义节点都可能被它清掉或覆盖。
- 引擎玩家框 CSS 选择器：`#window .player`，子层 `.framebg`（`init/index.js`）。
- 池子魔将的 UI 基座把浮层挂 `documentElement` 以规避 body 的 `transform:scale(documentZoom)`——已确认。

### 2.2 真正的坑

1. **不要挂进 `player.node.avatar` 内部**：十周年UI 会重设它，且换肤/换将时节点可能重建。
2. **不要依赖 body 坐标系**：body 被 `transform:scale`，手机 zoom≈0.4 时浮层缩成四成。挂 `documentElement` 并用真实 px。
3. **多玩家/联机**：`game.players` 是数组，每个 player 有独立 node。必须按 player 归属显示，不能全局一个列表。
4. **位置随窗口 resize / 布局切换变化**：十周年UI 有 rightLayout / newDecadeStyle 等 dataset，会改变牌桌布局。硬编码坐标必然错位。
5. **生命周期**：牌桌退出、重进、换局都要清理，否则残留幽灵节点。

### 2.3 建议方案（等确认）

**推荐：独立覆盖层 + 按 player 节点定位。**
- 在每个 `player.node` 的外侧（挂到 `documentElement`）放一个只读徽章容器。
- 每次牌桌布局变化/窗口 resize 时，用 `player.node.getBoundingClientRect()` 重新定位到框旁。
- 数据从"本局已选海克斯"状态读，按 player 过滤。
- 关闭/退场时统一移除。
- 显示内容：稀有度色点 + 海克斯名（从 `data/hextechs/catalog.json` 查），数量多时折叠。

这个方案不侵入 avatar，不受十周年UI 换肤影响，但要处理定位刷新——这是必须的代价。

---

## 3. 城邦数量扩展

当前 `data/cities/index.js` 是硬编码三项的数组。要支持"很多个"：
- 保持注册表为唯一数据源，新增城邦只加一条记录。
- 每条记录必须含稳定 `id`（一旦发布不得改，因为会进存档/配置）。
- 视觉资源路径与效果逻辑分开（纲领 3.2）。
- 背景开关按 `city.id` 取图，新增城邦自动可用，不改主控。

---

## 4. 需要用户确认的三个问题

1. 「背景跟随城邦」指的是**全屏根背景**还是**武将框背景**？
2. 海克斯徽章要显示在**自己**的武将框旁，还是**所有玩家**的框旁？
3. 城邦选择时机：是开局先选城邦再选海克斯，还是城邦独立配置？

这三个问题的答案决定实现路径。我不会在此之前改代码。
