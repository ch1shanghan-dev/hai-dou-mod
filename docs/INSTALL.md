# 海斗符文安装方法

> 当前版本 0.1.0。已按"免点击"方式部署，**你不需要在游戏里导入任何东西**。

## 已完成的部署（我做的）

1. 扩展文件：`D:\noname\resources\app\extension\海斗符文\`（10 个文件，源码与 `桌面\hai-dou-mod` 一致）。
2. 一次性配置注入：`D:\noname\resources\app\noname.config.txt`（200 字节）。

## 你只需要做一件事

**启动无名杀。**

启动流程会自动完成登记（`noname/init/index.js:732-749`）：
- 读取 `noname.config.txt`；
- 把 `extensions` 写入配置（保留你已有的 `池子魔将 / 太虚幻境 / 无名美化 / 池子潘璋`）；
- 把 `extension_海斗符文_enable` 设为 `true`；
- **读取后自动删除该文件**。

然后再启动一次（确保配置落盘），进任意一局牌桌即可看到海克斯三选一样板。

> 如果启动后列表里没出现，先把控制台（`Ctrl+Shift+I`）的报错发我，不要自己改文件。

## 这个方案为什么成立（源码依据）

| 步骤 | 源码 |
| --- | --- |
| 启动时读 `game/config.json` 作为配置基线 | `init/index.js:702` |
| 若存在 `noname.config.txt` 则读取并 `game.saveConfig` 每个键 | `init/index.js:732-740` |
| 注入后删除该文件 | `init/index.js:749` |
| 否则从 IndexedDB 的 `config` 存储读取 | `init/index.js:751` |
| 扩展列表来自 `lib.config.extensions` | `init/index.js:561` |
| `extension_<name>_enable` 为真才加载包内容 | `game/index.js:2788-2790` |

编码方式：UTF-8 JSON → base64（`library/init/index.js:525-535` 的 `decode` = `atob` + UTF-8 重组）。

## 注意事项

- `noname.config.txt` 是**一次性**的：首次启动后会被删除。之后扩展登记已进 IndexedDB，无需再注入。
- 该文件只写了 `extensions` 与 `extension_海斗符文_enable` 两个键，**不动**你的其他配置。
- 游戏当前可能仍在运行；如果是，先完全退出再启动。
- 旧的 `海斗模组` 目录已删除，备份在 `D:\noname\_backup\海斗模组-manual-20261130`。

## 备用方案（如果注入失败）

扩展页 → 获取扩展 → 选 `海斗符文-0.1.0.zip` → 确定 → 重启。
这条路会走 `game.importExtension()` 完整登记，但要多点几下。
