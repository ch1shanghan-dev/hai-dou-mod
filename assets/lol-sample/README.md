# LOL 解包资源清单（开发期取样）

> 提取时间：2026-11-30
> 来源：`D:\WeGameApps\英雄联盟\Game\DATA\FINAL\UI.wad.client`，客户端版本 **16.23.8406595**
> 工具：`tools/extract_lol_assets.py`（基于 HextechRunes 作者的 `riot_wad.py` / `riot_tex.py`，MIT）
> 状态：**开发期参考素材**。按纲领 3.3 / 9.4，正式扩展不得依赖外部目录，公开再分发前必须确认 Riot 素材授权边界。

## 资源清单

| 文件 | 尺寸 | 原版路径 | 用途建议 |
| --- | --- | --- | --- |
| `silver.png` | 512² | `ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_Frame_Silver.tex` | 白银卡框 |
| `gold.png` | 512² | `.../AugmentCard_Frame_Gold.tex` | 黄金卡框 |
| `prismatic.png` | 512² | `.../AugmentCard_Frame_Prismatic.tex` | 棱彩卡框 |
| `augmentcard_bg.png` | 512² | `.../AugmentCard_BG.tex` | 卡面底图 |
| `augmentcard_notpicked.png` | 512² | `.../AugmentCard_NotPicked.tex` | 未选中变暗遮片 |
| `sheenglow_silver.png` | 1024² | `.../AugmentCard_SheenGlow_Silver.tex` | 白银流光 |
| `sheenglow_gold.png` | 1024² | `.../AugmentCard_SheenGlow_Gold.tex` | 黄金流光 |
| `sheenglow_prismatic.png` | 1024² | `.../AugmentCard_SheenGlow_Prismatic.tex` | 棱彩流光 |
| `reroll_button_gold_1.png` | 256×128 | `ASSETS/UX/Kiwi/Augments/AugmentSelection/Reroll_Button_Gold_1.tex` | 金色重随按钮 |
| `reroll_button_gold_2.png` | 256×128 | `.../Reroll_Button_Gold_2.tex` | 金色重随按钮帧2 |
| `augmenthover_glow_mask.png` | 1024² | `.../AugmentHover_Glow_Mask.tex` | 悬浮光遮罩 |
| `augmenthover_mask.png` | 512² | `.../AugmentHover_Mask.tex` | 悬浮遮罩 |
| `augmentrefresh_mask.png` | 512² | `.../AugmentRefresh_Mask.tex` | 重随遮罩 |
| `base_glow_2.png` | 256² | `.../Base_Glow_2.tex` | 常驻微光 |
| `cherry_gradient_diagonal.png` | 256² | `.../Cherry_Gradient_Diagonal.tex` | 斜向渐变 |

`extraction-report.json` 含完整机器可读来源、尺寸与系统清单。

## 未解包但确认存在

- **34 个粒子系统**：21 个被 HextechRunes 复刻，13 个未用（背景流、任务徽章、保底新标签等）。
  16.23 把金色重随改名为 `Kiwi_S3_Augment_GoldReroll_*_CommandLine`，其余名称不变。
- **城邦背景**：`UI.wad.client` 里没有皮尔特沃夫/祖安/比尔吉沃特的选择界面背景图。
  城邦视觉应在 `Maps\Shipping\*.wad.client` 或社区数据源里找，尚待解包。
- **符文图标**：需要解包 `DATA.wad.client` 或按 ModelId 反查，尚未做。

## 授权边界

- 代码：`riot_wad.py` 等来自 HextechRunes（MIT），可复用。
- 贴图：来自 Riot Games 的商业游戏客户端。**仅用于开发期取样和视觉参考**。
- 正式发布前须决定：自绘替代 / 取得授权 / 不公开分发。不得默认可用。

## 复现

```bash
python tools/extract_lol_assets.py
```
