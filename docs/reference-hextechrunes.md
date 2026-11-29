# HextechRunes 参考笔记

> 整理日期：2026-11-29
> 项目：`s1f102500012/HextechRunes`（ARAM: Mayhem，作者 Natsuki，MIT，C# / Godot / Harmony）
> 用途：为海斗模组（无名杀 JS/Electron 扩展）提供可借鉴的架构决策。
> **重要：不照搬代码。** C# 程序集、Harmony 补丁、Godot 节点、SavedProperty 机制在无名杀里不存在。借鉴的是纪律和结构。

## 0. 一句话

原项目的核心信条是：**"模组是游戏的客人，不是游戏的主人。"**

每一处对原版的改动都要能回答三个问题：
1. 为什么原版给的扩展点不够用？
2. 别的模组会不会因此失效？
3. 两个联机客户端会不会因此算出不同结果？

答不上来的改动不要写。

---

## 1. 最值得抄的四条结构决策

### 1.1 单一数据源注册表（Source of truth）

原项目：`HextechPlayerRuneRegistry` / `HextechForgeRegistry` / `HextechMonsterHexRegistry` 三张表，
经 `HextechContentRegistry` 派生出元数据目录；稀有度、角色池、标签、默认禁用、图鉴可见性、抽选池**全部从这一处读取**，不另建名单。

明确禁止：本地化、配置界面、统计中文名、图鉴可见性各自维护重复名单。

**海斗模组映射：** 建 `data/hextechs/index.js` 作为唯一注册表，字段至少含
`id / name / rarity / category / description / icon / image / effect / ai / enabled / pool`。
城邦同理建 `data/cities/index.js`。UI 图鉴、选择器、AI 全部读这两个表，禁止在 UI 里硬编码稀有度或名称。

### 1.2 数据与执行分离

原文："海克斯和城邦的名称、稀有度、分类、描述、图标路径等资料应与具体效果代码分开。数据层负责描述内容；执行层负责响应游戏事件和执行效果；UI 层负责展示与交互。"

原项目里，符文专属的补丁内嵌在符文自己的文件中（如 `SurvivorUpgradeRune.cs` 里的 `SurvivorPatch`），
而 `src/Hooks/**` 只放跨符文的横切补丁。

**海斗模组映射：**
- `data/hextechs/*.js`：纯数据，无副作用。
- `systems/hextech/effects/*.js`：单个海克斯一个文件，效果逻辑自包含。
- `systems/hextech/executor.js`：统一事件接入、触发条件、优先级、结算顺序、一次性消耗、递归保护、冲突处理。
- `ui/selection.js`：只渲染与交互，不判定效果。
- 禁止每个海克斯自行注册永久事件监听器（纲领 5.3 明令）。

### 1.3 选择层拆分（Coordinator / Pool / Reroll / Sync / EnemyAdjust / UI）

原项目 `src/Selection` 的分法：
- `Coordinator/`：只编排何时弹界面、何时等远端、何时落地奖励。
- `Pool/`：候选池生成、过滤、标签权重、幕数限制。
- `Reroll/`：重随；**本地 UI 随机不得推进共享 run RNG**。
- `Sync/`：多人 payload、远端等待、选择确认、ack，只管"传什么、如何还原"。
- `EnemyAdjust/`：敌方海克斯调整同步。
- `UI/`：渲染、交互、hover、音效、布局。

**海斗模组映射：** 直接对应纲领推荐结构里 `systems/hextech/{selector,...}` + `ui/selection.js`。
关键是把"生成候选"和"展示候选"彻底解耦，这样换皮 UI 不影响玩法，改玩法不动 UI。

### 1.4 扩展点优先级（从上到下，能用上面就不用下面）

1. 内容本身：自己的模型/技能/卡牌类，天然收到全部官方回调。
2. 官方事件与公开 API。
3. Harmony postfix：只读或在原结果上加减，永不阻止原方法。
4. 非跳过前缀：观察、记账、改参数。
5. 跳过型前缀：**最后手段**，必须同时满足"无等价 Hook + 有条件激活 + 文档写明理由 + IL 守卫"。
6. Transpiler：默认不用。

判断"官方 Hook 够不够"的唯一方法：反编译原方法，看它内部调不调 `Hook.*`。

**海斗模组映射：** 在无名杀里对应为：
1. 自定义技能/卡牌定义 → 2. `lib.arenaReady`、引擎公开方法 → 3. 覆写 wrapper → 4. 直接改 DOM/事件监听（跳过型）。
任何跳过引擎逻辑的写法都要在 `docs/design-decisions.md` 留裁决表：目标、为什么不够、评估过什么、结论。

---

## 2. 值得抄的纪律

### 2.1 补丁自描述 + 统一应用器

原项目每个 Harmony 补丁带 `[HextechPatch(id, feature, Rune=, Optional=, CopiesVanillaLogic=)]`，
由一个 `HextechPatcher.ApplyAll` 统一应用，**逐条成败可见**；入口只做编排，不存在"安装顺序即契约"。
启动摘要：`Applied X/Y patch classes, skipped S, failed F.`

执行序只由 `[HarmonyPriority]` / `[HarmonyAfter]` 表达。

**海斗模组映射：** 需要一个 `core/compatibility.js`，统一登记所有对引擎行为的包装/覆写，
每条有 `id / feature / target / optional`，启动时输出"成功 X / 跳过 S / 失败 F"，
失败降级为 Info 不拖垮整体，声明了目标却找不到时必须报错而非静默消失。

### 2.2 三道护栏（冻结清单）

- `patch_manifest`：冻结补丁目标与优先级。
- `static_state_manifest`：冻结可变静态字段清单，新增要说明是进程缓存还是对局状态、在哪重置。
- `vanilla_copy_guard`：冻结跳过原方法的目标 IL 哈希，游戏更新后报 DRIFT 即需复核。

另有 `random_generation_audit`（冻结所有命中生成入口的文件）、
`saved_property_manifest`（冻结 SavedProperty 集合，决定联机 net-id 布局）。

**海斗模组映射：** 至少建立两份清单：
- `tests/manifests/event-hooks.txt`：所有注册的事件监听与解绑点。
- `tests/manifests/random-sites.txt`：所有调用随机数的位置，便于审计"UI 随机不消耗共享 RNG"。

### 2.3 联机确定性

原项目规则（无论 JS 还是 C# 都成立）：
- 所有共享状态改动必须在两端一致执行的逻辑路径里发生。`LocalContext.IsMe` 分支**只允许**处理 UI、输入和上报选择。
- **查询钩子不写共享状态**：`Modify*`/`TryModify*`/`Should*` 会在真实执行之外被调用（UI 每帧预览），只在本机发生。
- 不消耗共享 RNG 做本地 UI 随机；候选池会变时同步**最终模型 ID** 而不是 index。
- 不引入墙钟依赖（实时回血、按秒触发）。
- 表现层不能先于同步写入抛异常；视觉/音效/节点查找全部 try/catch 且放在状态写入之后。
- await 之后重新核对前提（目标存活、仍是同一场、行动没被改写）。

**海斗模组映射：** 纲领 8 节已写入同样要求。但本机暂无可靠联机参考（见 `api-verification.md` 第 6 节），
所以在核验完成前，这些只能作为设计约束记录，**不得声称已实现**。

### 2.4 内容设计的边界（对海克斯效果设计尤其有用）

原项目三条裁决：
- **想改一张原版卡的行为，先问能不能发一张自己的卡。**
- **想给玩家一个"机制"，先问能不能把它写成一个"效果"。**
  - 反例："同一张牌可多重附魔"要求偷换附魔槽位、复制合法性与刷新逻辑，让全游戏所有读取失明。
  - 正例："战斗结束时给随机牌加一个随机合法附魔"只是命令的一个调用方，合法性交给原版判定。
  - 采用正例后删掉 1500 行代码和 12 个补丁。
- **想改一个原版 Power 的行为，先问能不能在施加点换成自己的同名 Power。**

**海斗模组映射：** 每个海克斯立项前先填一张小表：触发时机、作用对象、数值/取整、次数限制、重置时机、玩家归属。
只有有歧义的项目才记录（原项目明确"不要求每次填长表"）。

### 2.5 玩家信任

- 遥测默认关闭或首次启动明示，游戏内必须有开关，传输走 HTTPS。
- **不做完整性指纹校验**：自行编译、二创、修改版都是合法用法。
- 更新检查可以有，但要能关。

**海斗模组映射：** 与纲领 10 节 Patch 更新呼应——更新器必须有开关，不能后台常驻，失败必须回滚。

---

## 3. 明确**不能**照搬的部分

| 原项目机制 | 为什么搬不到无名杀 |
| --- | --- |
| C# / .NET 9 / Harmony 补丁 | 无名杀是 JS / Electron，无 CLR、无 Harmony |
| `[SavedProperty]` 与 net-id 布局 | 无名杀用 `game.saveConfig` / `localStorage`，无此机制 |
| Godot 节点、FocusNeighbor、PackedIconPath | 无名杀用 DOM + CSS |
| `AsyncLocal` 作用域补丁 | JS 无对应语义；需用显式参数或全局状态管理替代 |
| 版本分部文件 `#if` 与多 DLL 变体 | JS 用运行时特性检测与适配层（纲领已有 compatibility.js） |
| `HextechRuneGeneration.RegisterChaosTransform` 等签名 | 只是设计思想可参考，签名无意义 |
| 九语言本地化表 | 可借鉴"资料与文案分离"，但键名体系要重做 |

---

## 4. 可转化为海斗模组清单的字段

原项目 `RegisterPlayerRune` 的注册参数里，以下概念应进入海斗模组的数据表设计：

| 原项目概念 | 海斗模组字段建议 |
| --- | --- |
| `rarity`: Silver / Gold / Prismatic | `rarity`: silver / gold / prismatic（对应纲领"白银/黄金/棱彩"） |
| `characterPool` / `SetPlayerRuneCharacter` | `pool`: 通用 / 角色专属（无名杀对应武将） |
| `tagKey`（影响三选一权重） | `tags`: 分类标签，同标签已有越多权重越高 |
| `flags`: Disabled / FirstActExcluded / GuaranteedFirstPick | `flags`: 默认禁用 / 幕限制 / 保底 |
| `isAvailableForPlayer` 确定性委托 | `available(ctx)`：只读同步状态，不读 UI/随机/本地设置 |
| `amountAct1/2/3` 敌方强度档位 | 城邦触发强度可按幕分档（纲领 6 节触发规则） |
| `assetModId` 来源分组 | `source`: 便于图鉴与配置分组 |

原项目还明确：**已发布的外部接口签名不改，新能力走新方法并递增 ApiVersion**。
海斗模组若未来开放扩展接口，应照此约定。

---

## 5. 文档索引（本次已抓取）

| 路径 | 内容 | 海斗模组对应 |
| --- | --- | --- |
| `docs/模组设计哲学.md` | 10 节总规则，扩展点优先级与禁区 | 纲领第 3、5、8 节 |
| `HextechRunes/docs/development.md` | 开发维护契约：先定效果再选扩展点、文件身份、风格、随机时序、文案资源、检查交接 | 纲领第 3、5、14 节 |
| `HextechRunes/docs/architecture.md` | 补丁层、Selection 分层、共享边界、Source of truth、高风险规则 | 纲领第 4、8、13 节 |
| `HextechRunes/INTEGRATION.md` | 软/硬依赖 API、注册约束、联机约束、表现层接管 | 未来若开放扩展接口时参考 |

GitHub 直连 clone 在本次被代理 502 阻断，文档通过 raw 文件读取获得，不影响内容完整性。
如需完整源码，后续可用 GitHub API asset 通道或分段续传（参见 `D:\sts2-mod-install` 既有做法）。

---

## 6. 对 M1 的具体输入

1. `data/hextechs/index.js` 用统一注册表，字段按第 4 节。
2. `ui/selection.js` 按 Coordinator / Pool / UI 三层拆，Reroll 与 Sync 先留接口不实现。
3. `core/compatibility.js` 提供统一登记与启动摘要，先为空实现但有框架。
4. `tests/manifests/` 先建两个空清单文件（事件钩子、随机点），随实现追加。
5. 任何跳过引擎逻辑的写法先写裁决表，再写代码。
6. 联机相关代码在 `api-verification.md` 第 6 节核验完成前不写。
