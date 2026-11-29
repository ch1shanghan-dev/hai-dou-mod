# 无名杀 1.11.6 接口核验记录

> 核验日期：2026-11-29
> 目的：满足 `DEVELOPMENT_GUIDELINES.md` 第 15 节"开始正式编码前必须逐项核验"的要求。
> 方法：直接读取本机客户端源码 `D:\noname\resources\app\` 与两套实际运行的扩展，不依赖记忆或网络二手资料。
> 证据分级：`已核验（源码/实机扩展）` > `间接推断` > `未核验（禁止当作已实现）`。

---

## 0. 核验结论速览

| 待核验项（纲领 15 节） | 结论 | 证据 |
| --- | --- | --- |
| 目标版本与客户端分支 | 已核验：1.11.6，`D:\noname`（Electron 客户端） | 本机目录与既有记录 |
| 扩展实际安装目录 | 已核验：`D:\noname\resources\app\extension\` | 目录枚举 |
| 扩展入口机制 | 已核验：两种范式并存，均可加载 | 客户端源码 + 两套实机扩展 |
| UI 与触屏事件 API | 部分核验：DOM 直绘可用，引擎方法需封装 | 池子魔将 `csh_uikit.js` |
| 游戏事件与回合时机 | 部分核验：`lib.arenaReady` 等已确认，完整时机表未建立 | `init/loading.js` |
| 联机权威端与同步 API | **未核验**，两套参考均无可靠范例 | 见第 6 节 |
| 手机端文件替换与重启更新 | **未核验** | 纲领 15 节原项 |
| LOL 素材格式/来源/授权 | 部分核验：`.wad.client` 归档，本机无解包工具 | 见第 7 节 |
| GitHub 仓库地址与发布权限 | 部分核验：远端已配，0 commit，权限未知 | `git remote -v` |

---

## 0.5 扩展安装：必须用「获取扩展」导入 ZIP（已核验，教训）

**这是一个曾经导致部署后列表里看不到扩展的疏漏，务必记住。**

把扩展文件夹放进 `D:\noname\resources\app\extension\` **不等于**它会出现在扩展管理列表里。

**唯一正确的简单路径**：扩展标签页 → 「获取扩展」 → 选择本地 ZIP → 确定 → 重启。

源码依据 `noname/game/index.js:2944-3041` 的 `game.importExtension()` 一次完成四件事：
1. 解包并写入 `extension/<name>/`（`3017-3032`）；
2. 把 name 加入 `lib.config.extensions`（`3013`）；
3. 写 `extension_<name>_enable = true`（`3015`）；
4. 若同名扩展已存在，先 `game.removeExtension(name, true)`（`3011`）。

UI 入口：`noname/ui/create/menu/pages/exetensionMenu.js:2276` 的「获取扩展」按钮，
本地 ZIP 输入框在 `2305-2350`。

**我犯过的错误（不要重犯）**：曾告诉用户"去选项里打开自动导入扩展"。
虽然 `library/index.js:1535` 确实定义了这个配置项，但它带 `unfrequent: true`，
界面上不可见，用户根本找不到。**源码里存在 ≠ 界面上可达**，给操作指导前必须核对 UI 可达性。

---

## 1. 扩展入口：两种范式并存（已核验）

本机 1.11.6 同时存在两种可运行的入口写法。

### 1.1 旧式：`game.import` 回调（太虚幻境在用）

```js
game.import("extension", function (lib, game, ui, get, ai, _status) {
    if (!lib.config["extension_太虚幻境_enable"]) { /* 返回精简包 */ }
    // 加载子脚本、注入模式、注册内容
    return {
        name: "太虚幻境",
        editable: false,
        content: function () {},
        precontent: function () {},
        config: {},
        package: { intro: "...", author: "...", version: "..." }
    };
});
```

对应源码：`D:\noname\resources\app\noname\game\index.js:2646-2684`。

### 1.2 新式：ES module 导出（池子魔将 4.1.1 在用，推荐）

```js
// extension.js
import { lib, game } from "../../noname.js";

export const type = "extension";
export default async function () {
    const { createPackage } = await import("./main/extension-package.js");
    return createPackage(metadata);
}
```

`noname.js` 的导出面（已核验，文件仅 36 行）：
`lib, game, ui, get, ai, _status, Lib/Game/Get/Library/UI/AI, rootURL, setXxx`。

> 注：`type = "extension"` 这个导出在本次核验中**未在客户端源码里定位到消费点**，
> 但池子魔将 4.1.1 实际在用且能正常加载，故作为可信范式记录。
> 如需 100% 确认，应在真机上做一个最小扩展做加载验证（见第 8 节）。

### 1.3 客户端加载链路（已核验）

1. `init/index.js:566-580`：扫描 `resources/app/extension/` 下每个含 `extension.js` 或 `extension.ts` 的目录，自动登记到 `lib.config.extensions`，并把 `extension_<名>_enable` 默认写为 `false`。
2. `init/index.js:522`：`lib.extensions.map(loadExtension)`。
3. `game/index.js:2647`：`game.import("extension", content)` → `game.loadExtension(content)`。
4. `game/index.js:2685-2699`：
   - 若 `content` 是函数：`object = await object(lib, game, ui, get, ai, _status)`；
   - 若是类：`object = await object.init?.() ?? new object()`；
   - 支持 `object.filter` 返回非 `true` 时中止导入。
5. `game/index.js:2700-2783`：用 `object.name` 生成 `extension_${name}` 菜单，合并 `object.config` / `object.help`。
6. `game/index.js:2788-2790`：**`stopImporting || !lib.config["extension_${name}_enable"]` 时直接 return**——即未启用时包内容不加载，但菜单已注册。
7. `game/index.js:2846`：`lib.extensions.push([name, content, config, evaluating, package, connect, arenaReady])`。
8. `init/loading.js:194-225`：调用 `content`，并把 `extension[6]`（`arenaReady`）逐个压入 `lib.arenaReady`；支持类实例，会遍历原型方法全部注册。
9. `init/loading.js:226+`：若 `package` 存在且未 `nopack`，按 `character/card/skill/audio` 注入内容表。

**对海斗模组的直接约束：**
- 入口必须返回带 `name` 的对象，`name` 决定配置键与资源目录名，必须与文件夹名一致。
- 启用开关由引擎管理：`extension_海斗模组_enable`；扩展自己不要写这个键。
- 需要开局执行逻辑时，用返回对象的第 7 位（引擎内部 `arenaReady`），或在 `content` 里 `lib.arenaReady.push(fn)`。

---

## 2. 包结构（已核验，池子魔将 `main/extension-package.js`）

```js
export function createPackage(metadata) {
    return {
        name: "池子魔将",
        editable: false,
        connect: true,            // 联机相关标志，语义见第 6 节
        content: cshContent,
        precontent: cshPrecontent,
        help: cshHelp,
        config: cshConfig,
        package: {
            character: cshCharacter,
            card: cshCard,
            skill: cshSkillPack,
            characterSubstitute: { /* 换皮映射 */ },
            ...metadata           // intro / author / diskURL / version
        }
    };
}
```

引擎对 `package.files` 的默认键（源码 `game/index.js:2807-2813`）：
`character: []`, `card: []`, `skill: []`, `audio: []`，可用 `object.files` 覆盖。

`info.json` 与入口分离，池子魔将实际内容：
```json
{ "name": "池子魔将", "intro": "...", "author": "池上寒",
  "diskURL": "https://github.com/ch1shanghan-dev/chizi-mojiang",
  "forumURL": "", "version": "4.1.1" }
```

> 太虚幻境的 `info.json` 缺 `intro`，说明这些字段是元信息、不参与加载判定。

---

## 3. UI 接口（部分核验）

### 3.1 已确认可用
- `lib.init.js(url, null, successCb, failCb)`：按 URL 加载子脚本（两套扩展都在用）。
- `lib.init.css(dirPath, styleName)`：加载样式，例如 `lib.init.css(lib.assetURL + "extension/太虚幻境", "extension_style")`。
- `lib.assetURL + "extension/<扩展名>/..."`：资源 URL 基准。
- 直接 DOM 绘制：池子魔将的面板、toast、弹窗全部是原生 `document.createElement` + CSS，不依赖专用 UI 组件。
- `lib.arenaReady.push(fn)`：开局时机钩子。
- 图片引用格式：`img:extension/<扩展名>/image/xxx.webp`、`ext:<扩展名>/xxx.mp3`、`die:ext:<扩展名>/xxx.mp3`。

### 3.2 池子魔将踩过的坑（必须继承，见 `core/csh_uikit.js` 文件头注释）
1. **body 被整体缩放**：`transform: scale(documentZoom)`（引擎 `ui/index.js:592` / 十周年UI `overrides/ui/update.js`）。手机 zoom≈0.4 时挂在 `body` 的浮层只有四成大小。→ 浮层挂 `documentElement`，用真实 px。
2. `white-space: nowrap` 导致长文本横向溢出。→ 必须自动换行。
3. `innerHTML = message` 有注入风险。→ 一律 `textContent`。
4. 全局串行 toast 每条 1.5s，连发 5 条要 7.5s。→ 需合并计数与排队。
5. z-index 各写各的导致互压。→ 建立唯一档位表（池子魔将 `CSH_Z`）。
6. 坐标换算不要直接用 `vh/vw`，要用实测缩放：`rect.height / offsetHeight`，回退 `game.documentZoom`。

**这与纲领 7.2 触屏规范完全吻合**，海斗模组的横屏三选一 UI 应从第一天就按这套约束设计，不要事后返工。

---

## 4. 存储接口（已核验，但两套不可混用）

池子魔将 `AGENTS.md` 明确写着：
> `localStorage` 与 `lib.config/game.saveConfig` 不能混为一谈。

本机实际使用频次（`core/` 目录）：
- `localStorage.getItem` 95 次、`setItem` 39 次
- `lib.config` 90 次
- `game.saveConfig` 28 次
- `CSHPage.lsSet` 3 次（池子魔自己的封装）

结论：
- `lib.config` + `game.saveConfig(key, value)` 是引擎配置系统（会被 `configprefix` 前缀化）。
- `localStorage` 是浏览器原生存储，池子魔将用它放缓存与排行榜数据，并自建 `csh_migrate.js` 管理键表、清洗器与真实后端。
- 海斗模组必须二选一并写清楚：玩家设置/图鉴进度走 `game.saveConfig`（可随客户端备份），大体积缓存走 `localStorage` 且要有迁移器。

---

## 5. 事件与时机（部分核验）

已确认：
- `lib.arenaReady` / `game.arenaReady`：进入牌桌时执行的回调数组（太虚幻境在 extension.js 里 `lib.arenaReady.push(...)` 改技能）。
- 引擎加载器会把扩展返回对象的第 7 位作为 arenaReady 回调注册（`init/loading.js:214-225`）。
- 技能用 `lib.skill.<id>.content = async function (event, trigger, player) {...}` 覆写，并可用 `player.getExpansions(...)`、`game.createCard2(...)`、`player.gain(...)`。

未核验：
- 完整的回合开始/结束、出牌、伤害、死亡事件时机表。
- 海克斯选择应在哪个时机插入（纲领要求"游戏事件和回合事件的准确时机"）。
- 桥梁：需要读 `noname/game/` 下的事件实现或做最小实机验证，不能猜。

---

## 6. 联机与权威端（**未核验，当前最大缺口**）

**这是一个必须诚实标注的空白。**

- 池子魔将返回 `connect: true`，但没有找到游戏内状态同步的可靠范例。
- `core/csh_net.js` 是**外部 HTTP 排行榜/在线服务适配层**（有 `CSHOnline` 策略对象、退避重试、localStorage 缓存），不是游戏内 P2P 状态同步。
- 太虚幻境有 `lib.config.connect_cards` 与模式注册，但本次未核验其同步协议。

纲领第 8 节要求"随机候选由权威端生成""不允许各端独立随机产生不同状态"，而这一条**目前没有本机参考可抄**。

后续必须做的核验：
1. 读 `noname/game/` 与 `noname/status/` 下联机相关实现，找出权威端判定与发包 API。
2. 读一套真正支持联机内容同步的扩展源码（太虚幻境可能是候选）。
3. 在真机上做双客户端最小验证后再写联机代码。
4. 在核验完成前，海斗模组的所有设计文档不得声称"联机已支持"。

---

## 7. LOL 本地素材（部分核验）

- 安装位置：`D:\WeGameApps\英雄联盟\`（WeGame 版）。
- 游戏资源全部封在 `Game\DATA\FINAL\` 下的 `.wad.client` 归档中：
  - 英雄：`Champions\<英雄名>\<英雄名>.wad.client`（含 `.zh_CN` 语言包）
  - 地图：`Maps\Shipping\Map11 / Map12 / Map22 / Map30 / Map453`（`.zh_CN`）
  - UI：`UI.wad.client` / `UI.zh_CN.wad.client`
  - 其他：`ChampionSplashes.wad.client`、`Global.wad.client`、`DATA.wad.client`、`Scripts.wad.client`、多套 `TFTSet*.wad.client`
- 本机**未找到 WAD 解包工具**，直接翻目录拿不到 PNG。
- 另有可直接读取的文本：`Cross\Core\Stable\localization\zh_CN.json`（仅为启动器本地化，非游戏内海克斯文案）。

**授权边界（纲领 3.3 / 9.4）：** 本地 LOL 素材仅可用于开发阶段扫描、筛选和制作；正式扩展必须内置全部资源，且公开再分发前必须核查第三方素材授权。不得默认"免费项目=可再分发"。

---

## 8. 建议的最小验证（M2 开始前）

按风险从低到高，逐项通过后才写业务代码：

1. 在 `D:\noname\resources\app\extension\` 建一个最小扩展，用**新式 ES module 入口**，只返回 `name` 与空包，确认能被自动发现并启用。
2. 在 `content` 里 `lib.arenaReady.push(fn)`，确认开局回调触发。
3. 用 `lib.init.css` + `lib.assetURL` 加载一张测试图，确认手机横屏下缩放与 z-index 正常。
4. 用 `game.saveConfig` 写一个测试键，重启后确认保留。
5. 联机核验按第 6 节单独立项，未完成前不写任何联机代码。

---

## 9. 交付说明

本次为核验与文档工作，未修改任何游戏或扩展文件，未执行任何最小验证。
上述"已核验"均指阅读源码或实机扩展文件所得；"未核验"项不得在实现中当作既定事实。
