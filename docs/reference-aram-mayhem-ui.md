# ARAM: Mayhem 海克斯选择界面：解包结论

> 来源：HextechRunes 仓库 `tools/kiwi_vfx/` 与 `assets/images/effects/kiwi_selection/SOURCE.md`
> 本地参考副本：`D:\CodexWork\HextechRunes-reference\`（git clone 成功，2001 文件）
> LOL 客户端：本机 `D:\WeGameApps\英雄联盟`，版本 **16.23.8406595**（作者数据基于 16.20）
> 结论性质：从原版 `UI.wad.client` 的 UIBase bin 与粒子 bin 反解所得，非推测。

---

## 1. 作者是怎么解包 LOL 的（可复用）

不是用 CommunityDragon 的现成工具，而是**自己写的只读 WAD v3 解包器**，四个文件：

| 文件 | 作用 |
| --- | --- |
| `tools/kiwi_vfx/riot_wad.py` | WAD v3 容器：路径哈希 xxh64、zlib/zstd/分块 zstd 解压、`iter_bins()` |
| `tools/kiwi_vfx/riot_bin.py` | `PROP`/`PTCH` 二进制对象解析（字段名靠 FNV-1a 哈希反查） |
| `tools/kiwi_vfx/riot_tex.py` | `.tex` 纹理解码（BC1/BC3/BC7 → PNG） |
| `tools/kiwi_vfx/export_selection_vfx.py` | 定位 UIBase 与粒子 bin，导出 21 个粒子系统 + 贴图 + 原始转储 |

依赖：`xxhash`、`zstandard`、`pillow`（本机已装好）。

调用：
```bash
python tools/kiwi_vfx/export_selection_vfx.py \
  --wad "D:/WeGameApps/英雄联盟/Game/DATA/FINAL/UI.wad.client" \
  --league-version 16.23
```

**本机实测结果**：`systems missing from the particles bin: ['Augment_GoldReroll', 'Augment_GoldReroll_Click']`
——16.23 里这两个系统名或路径变了，作者写死的 16.20 哈希/名称对不上。解包器本身能读 bin，
需要改 `SYSTEMS` 清单或退回全量扫描。这不影响使用仓库里已提交的 16.20 数据做设计参考。

现成数据（直接可用）：
- `tools/kiwi_vfx/reference/uibase.json`（47KB）：全部 UIBase 节点、rect、Layer、状态列表、场景进出场
- `tools/kiwi_vfx/reference/particle_systems.json`（231KB）：25 个系统完整索引
- `assets/images/effects/kiwi_selection/kiwi_selection_vfx.json`（755KB）：21 系统 223 发射器的无损重编码

---

## 2. 原版卡片几何（1600×1200 设计坐标）

| 项 | 值 |
| --- | --- |
| 每张卡 UIRect Position | `[618, 237]` |
| 每张卡 UIRect Size | `[364, 586]` |
| Anchors | `(0.5, 1.0)` |
| IgnoreGlobalScale | true |
| 粒子原点 | **卡片矩形中心 (800, 530)**，不是锚点 |
| 卡框 Layer | 15 |
| 名称/描述 Layer | 20 |
| 背景遮罩 Layer / 颜色 | 1 / alpha 181 |

三张卡是同一个 rect 定义、运行时按槽位排布。锚点只决定分辨率变化时如何跟随屏幕底部中央。

**对我方的直接约束**：粒子/图标必须以卡片中心为基准，不能按左下角或顶部排；
卡片宽高比 ≈ 364:586 = **0.621**。之前我的 CSS 卡片宽 190 / 高 250 = 0.76，比例偏宽。

---

## 3. 层叠顺序（从底到顶）

```
Layer 1    AugmentSelection_Background     暗色背景（alpha 181）
Layer 2    ChoiceBGVFX                     蓝色魔法流（作者未复刻）
Layer 5    IdleVFX                         卡片常驻微光
Layer 6    HoverVFX / StaticVFX            悬浮光 / 未选中变暗
Layer 7    RefreshVFX / TextNew_TextGlow   重随
Layer 15   卡片边框
Layer 20   图标 + 名称 + 描述
Layer 21   FlashInVFX / RefreshOverlayVFX  入场 / 重随闪光（在内容之上）
Layer 25   SelectedVFX                     选中闪电（最上）
Layer 40   Quest_VFX                       任务徽章光（作者未复刻）
```

**关键**：Layer 5/6/7 在卡框和内容**之间**，21/25 在内容**之上**。
这解释了为什么"选中效果"必须盖住文字，而"常驻微光"必须在文字下面。

---

## 4. 选择后的完整时序（原版取证）

| 时间 | 行为 |
| --- | --- |
| 0 | 选中卡切到 selected 状态：丢弃 hover 光，保留 idle 光 |
| 0 | `SelectedVFX`（Layer 25）在选中卡播放：边框闪电 0.25–0.35s、标签闪光 0.2–0.9s、边缘火花 0.3–0.5s；白银/黄金约 0.9s，棱彩约 1.6s |
| 0 | `StaticVFX`（Layer 6）在其余卡播放：一张 `AugmentCard_NotPicked` 灰黑遮片，粒子寿命 0.4s，alpha 1.0→0.2→0.1→0；**卡片不移除** |
| 0→1.0s | 整个 `AugmentSelection` 场景淡出：`transitionTime=1.0`, `easingType=18`(推测 InOutExpo), alpha 255→0 |
| 入场 | `sceneTransitionIn=0.15s`, `easingType=14`(推测 OutQuint)；显示/隐藏切换 0.65s |

**没有任何位置、缩放、旋转关键帧**——卡片不移动、不缩放、不溶解，选中卡也不单独飞走。
这一点很重要：常见的"卡片飞出屏幕"动画是错的。

作者的两个有意偏离：
1. 背景和自制元素（面板、标题、敌方预览、按钮）一起瞬间隐藏，不淡出——否则在地图上留一块半透明黑框。
2. 连选锻造器时，若上一个淡出还没结束，剩余时间压到 0.12s，避免盖住新界面。

---

## 5. 25 个粒子系统的触发映射（我方 UI 应照此命名）

| 系统 | 触发 |
| --- | --- |
| `Augment_GoldReroll` | 金色重随可用时，按钮上循环 |
| `Augment_GoldReroll_Click` | 按下金色重随 |
| `Augment__IdleVFX` | 卡片在场常驻，内容之下 |
| `Augment__HoverVFX` | 鼠标悬浮或手柄聚焦，内容之下 |
| `Augment_StaticVFX` | 确认后未选中卡变暗，内容之下 |
| `Augment__RefreshVFX` | 卡片重随，内容之下 |
| `Augment__FlashInVFX` | 界面打开，全部卡同时，内容之上 |
| `Augment__RefreshOverlayVFX` | 重随，内容之上（发射器同 FlashIn） |
| `Augment__SelectedVFX` | 确认后选中卡，内容之上 |

每个系统都有 Silver / Gold / Prismatic 三档变体，UI 数据只写 Silver，运行时按稀有度替换。

---

## 6. 对我方框架的裁决

### 6.1 视觉层：按原版几何重做
- 卡片宽高比改为 0.621（如高 420px → 宽 261px）。
- 用 1600×1200 作为设计基准，按视口等比缩放，而不是写死 px。
- 分层：背景 / 常驻光 / 悬浮光 / 卡框 / 内容 / 闪光 / 选中光。
- 入场 0.15s、选中 0.9s（棱彩 1.6s）、淡出 1.0s，不用位移动画。

### 6.2 素材：先做开发样板，发布授权另议
仓库里的 `augmentcard_frame_{silver,gold,prismatic}.png`（512²）和 SheenGlow（1024²）
是从 LOL 16.20 `UI.wad.client` 解出的原始贴图。可作为**开发期视觉样板**使用，
但按纲领 9.4，公开发布前必须确认 Riot 素材的再分发边界。不得默认可公开。

### 6.3 玩法层：抄结构不抄实现
- 三档稀有度 + 每幕三选一 + 敌方同稀有度对冲 → 对应我方 `data/hextechs` 的 rarity/pool。
- 候选池、重随、选择同步分离 → 对应 `systems/hextech/{selector,...}`。
- 重随不推进共享 RNG；两端候选不同就同步最终 ID → 写进联机设计约束。

### 6.4 之前 UI 出错的原因
截图里文字重叠、按钮压在卡片上，不是"样板"的锅，是**我用了注入 CSS + flex 布局，
被游戏既有样式覆盖/挤压**。修正方案：关键样式全部内联写入元素，
用显式像素坐标定位（不依赖 flex），卡片按视口等比缩放。

---

## 7. 下一步

1. 用 0.621 宽高比 + 显式定位重写 `ui/selection.js` 与 `ui/styles.js`。
2. 把仓库里的三种卡框贴图复制为开发样板资源（记录来源与授权状态）。
3. 扩展正式改名「海斗符文」，版本号 0.1.0 不变。
4. 用 `noname.config.txt` 一次性注入实现免点击部署（见 `INSTALL.md`）。
