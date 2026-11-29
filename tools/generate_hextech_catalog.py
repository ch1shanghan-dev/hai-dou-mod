#!/usr/bin/env python3
"""从 HextechRunes 源码注册表 + 中文本地化生成完整海克斯清单。

输出：
  data/hextechs/catalog.json  — 全量清单（玩家 / 敌方 / 锻造器）
  docs/HEXTECH_CATALOG.md     — 可读清单

数据源（只读，不修改参考仓库）：
  HextechRunes/src/Content/HextechPlayerRuneRegistry.cs
  HextechRunes/src/Content/HextechMonsterHexRegistry.cs
  HextechRunes/src/Content/HextechForgeRegistry.cs
  HextechRunes/assets/localization/zhs/relics.json
"""
from __future__ import annotations

import json
import re
from pathlib import Path

REF = Path("D:/CodexWork/HextechRunes-reference/HextechRunes")
OUT = Path(__file__).resolve().parents[1]

PLAYER_REG = REF / "src/Content/HextechPlayerRuneRegistry.cs"
MONSTER_REG = REF / "src/Content/HextechMonsterHexRegistry.cs"
FORGE_REG = REF / "src/Content/HextechForgeRegistry.cs"
RELICS_ZHS = REF / "assets/localization/zhs/relics.json"
RELICS_ENG = REF / "assets/localization/eng/relics.json"

RARITY = {
    "HextechRarityTier.Silver": "silver",
    "HextechRarityTier.Gold": "gold",
    "HextechRarityTier.Prismatic": "prismatic",
}
CHAR_POOL = {
    "Ironclad": "铁甲战士", "Silent": "静默猎手", "Regent": "摄政王",
    "Defect": "缺陷机器人", "Necrobinder": "亡灵契约者", "Fool": "愚者",
}


def to_model_id(type_name: str) -> str:
    """PascalCase 类名 → SCREAMING_SNAKE ModelId 条目。"""
    s = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", "_", type_name)
    s = re.sub(r"(?<=[A-Z])(?=[A-Z][a-z])", "_", s)
    return s.upper()


def parse_player() -> list[dict]:
    text = PLAYER_REG.read_text(encoding="utf-8")
    pattern = re.compile(
        r"Rune<(\w+)>\(\s*HextechRarityTier\.(\w+)(.*?)\),", re.S
    )
    out = []
    for m in pattern.finditer(text):
        type_name, rarity_raw, params = m.group(1), m.group(2), m.group(3)
        flags = re.findall(r"PlayerRuneFlags\.(\w+)", params)
        tag = re.search(r'tagKey:\s*"([^"]+)"', params)
        pool = re.search(r"characterPool:\s*PlayerRuneCharacterPool\.(\w+)", params)
        order = re.search(r"characterOrder:\s*(\d+)", params)
        out.append({
            "id": to_model_id(type_name).removesuffix("_RUNE") + "_RUNE",
            "type": type_name,
            "side": "player",
            "rarity": RARITY.get("HextechRarityTier." + rarity_raw, rarity_raw.lower()),
            "tag": tag.group(1) if tag else "COMPREHENSIVE",
            "pool": CHAR_POOL.get(pool.group(1)) if pool else None,
            "order": int(order.group(1)) if order else 0,
            "flags": flags,
        })
    return out


def parse_monster() -> list[dict]:
    text = MONSTER_REG.read_text(encoding="utf-8")
    out = []
    for m in re.finditer(r"\b(\w+Hex)\b[^\n]*HextechRarityTier\.(\w+)", text):
        out.append({
            "id": to_model_id(m.group(1)),
            "type": m.group(1),
            "side": "enemy",
            "rarity": RARITY.get("HextechRarityTier." + m.group(2), m.group(2).lower()),
            "tag": "", "pool": None, "order": 0, "flags": [],
        })
    return out


def parse_forge() -> list[dict]:
    text = FORGE_REG.read_text(encoding="utf-8")
    out = []
    for m in re.finditer(r"\b(\w+Forge)\b[^\n]*HextechRarityTier\.(\w+)", text):
        out.append({
            "id": to_model_id(m.group(1)),
            "type": m.group(1),
            "side": "forge",
            "rarity": RARITY.get("HextechRarityTier." + m.group(2), m.group(2).lower()),
            "tag": "", "pool": None, "order": 0, "flags": [],
        })
    return out


def main() -> int:
    zhs = json.loads(RELICS_ZHS.read_text(encoding="utf-8"))
    eng = json.loads(RELICS_ENG.read_text(encoding="utf-8"))

    catalog = parse_player() + parse_monster() + parse_forge()
    for item in catalog:
        mid = item["id"]
        item["name"] = zhs.get(mid + ".title", "")
        item["description"] = zhs.get(mid + ".description", "")
        item["name_en"] = eng.get(mid + ".title", "")
        if item["side"] == "enemy":
            stem = mid[0].lower() + mid[1:]
            item["enemy_description"] = zhs.get(stem + ".enemyDescription", "")
        item["has_localization"] = bool(item["name"])

    payload = {
        "source": "s1f102500012/HextechRunes (MIT), zhs locale",
        "counts": {
            "player": sum(1 for x in catalog if x["side"] == "player"),
            "enemy": sum(1 for x in catalog if x["side"] == "enemy"),
            "forge": sum(1 for x in catalog if x["side"] == "forge"),
            "total": len(catalog),
        },
        "items": catalog,
    }
    target = OUT / "data/hextechs/catalog.json"
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    md = ["# 海克斯符文全量清单", "",
          f"来源：HextechRunes（MIT），中文文本取自 `zhs/relics.json`。",
          f"共 {payload['counts']['total']} 项：玩家 {payload['counts']['player']} / 敌方 {payload['counts']['enemy']} / 锻造器 {payload['counts']['forge']}。",
          "", "## 玩家海克斯", "",
          "| 稀有度 | 名称 | ID | 分类 | 角色池 | 标志 |",
          "| --- | --- | --- | --- | --- | --- |"]
    for x in sorted(catalog, key=lambda v: (v["side"], v["rarity"], v["name"])):
        if x["side"] != "player":
            continue
        md.append(f"| {x['rarity']} | {x['name'] or '(缺文案)'} | `{x['id']}` | {x['tag']} | {x['pool'] or '通用'} | {','.join(x['flags']) or '—'} |")

    md += ["", "## 敌方海克斯", "", "| 稀有度 | 名称 | ID |", "| --- | --- | --- |"]
    for x in sorted(catalog, key=lambda v: (v["rarity"], v["name"])):
        if x["side"] != "enemy":
            continue
        md.append(f"| {x['rarity']} | {x['name'] or '(缺文案)'} | `{x['id']}` |")

    md += ["", "## 锻造器", "", "| 稀有度 | 名称 | ID |", "| --- | --- | --- |"]
    for x in sorted(catalog, key=lambda v: (v["rarity"], v["name"])):
        if x["side"] != "forge":
            continue
        md.append(f"| {x['rarity']} | {x['name'] or '(缺文案)'} | `{x['id']}` |")

    md += ["", "## 说明", "",
           "- 名称/描述为原版资料，按纲领 5.2 不得擅自改动。",
           "- 空缺名称表示本地化键与 ModelId 命名规则不一致，需人工核对，不得编造。",
           "- 本清单是资料层，不代表海斗符文已实现这些效果。",
           ""]
    (OUT / "docs/HEXTECH_CATALOG.md").write_text("\n".join(md), encoding="utf-8")

    print(json.dumps(payload["counts"], ensure_ascii=False))
    untranslated = [x["id"] for x in catalog if not x["name"]]
    print("missing localization:", len(untranslated), untranslated[:12])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
