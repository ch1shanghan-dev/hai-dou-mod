#!/usr/bin/env python3
"""从本地 LOL 16.23 的 UI.wad.client 提取海克斯选择界面美术资源。

参考 HextechRunes 作者的 riot_wad/riot_bin/riot_tex 实现。
只做开发期取样；公开发布前须确认 Riot 素材授权边界。

用法：
  python tools/extract_lol_assets.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

REF = Path("D:/CodexWork/HextechRunes-reference/HextechRunes/tools/kiwi_vfx")
WAD_PATH = Path("D:/WeGameApps/英雄联盟/Game/DATA/FINAL/UI.wad.client")
OUT = Path(__file__).resolve().parents[1] / "assets" / "lol-sample"

sys.path.insert(0, str(REF))
import riot_wad  # noqa: E402
import riot_tex  # noqa: E402

CARD_FRAMES = {
    "silver": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_Frame_Silver.tex",
    "gold": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_Frame_Gold.tex",
    "prismatic": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_Frame_Prismatic.tex",
}
EXTRA_TEXTURES = {
    "augmentcard_bg": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_BG.tex",
    "augmentcard_notpicked": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_NotPicked.tex",
    "sheenglow_gold": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_SheenGlow_Gold.tex",
    "sheenglow_prismatic": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_SheenGlow_Prismatic.tex",
    "sheenglow_silver": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentCard_SheenGlow_Silver.tex",
    "reroll_button_gold_1": "ASSETS/UX/Kiwi/Augments/AugmentSelection/Reroll_Button_Gold_1.tex",
    "reroll_button_gold_2": "ASSETS/UX/Kiwi/Augments/AugmentSelection/Reroll_Button_Gold_2.tex",
    "augmenthover_glow_mask": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentHover_Glow_Mask.tex",
    "augmenthover_mask": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentHover_Mask.tex",
    "augmentrefresh_mask": "ASSETS/UX/Cherry/Augments/AugmentSelection/AugmentRefresh_Mask.tex",
    "base_glow_2": "ASSETS/UX/Cherry/Augments/AugmentSelection/Base_Glow_2.tex",
    "cherry_gradient_diagonal": "ASSETS/UX/Cherry/Augments/AugmentSelection/Cherry_Gradient_Diagonal.tex",
}

# 16.20 作者用的名字，16.23 改名成 Kiwi_S3_Augment_*_CommandLine。
SYSTEMS_1623 = [
    "Kiwi_S3_Augment_GoldReroll_CommandLine",
    "Kiwi_S3_Augment_GoldReroll_Click_CommandLine",
]
for _tier in ("Silver", "Gold", "Prismatic"):
    for _kind in ("FlashInVFX", "RefreshVFX", "RefreshOverlayVFX", "SelectedVFX", "HoverVFX", "IdleVFX"):
        SYSTEMS_1623.append(f"Augment_{_tier}_{_kind}")
SYSTEMS_1623.append("Augment_StaticVFX")


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"wad": str(WAD_PATH), "systems_found": [], "systems_missing": [], "textures": []}

    with riot_wad.Wad(WAD_PATH) as wad:
        report["entry_count"] = len(wad.entries)

        # 纹理：按小写路径 xxh64 直接读。
        for name, path in {**CARD_FRAMES, **EXTRA_TEXTURES}.items():
            try:
                raw = wad.read_path(path)
                image, fmt = riot_tex.decode(raw)
                image = image.convert("RGBA")
                target = OUT / f"{name}.png"
                image.save(target, optimize=True)
                report["textures"].append({
                    "file": target.name,
                    "source": path,
                    "format": fmt,
                    "size": list(image.size),
                })
                print(f"OK   {target.name}: {image.size} <- {path}")
            except Exception as e:
                print(f"MISS {name}: {e}")

        # 粒子系统：定位 bin 并列出实际存在的系统。
        particles_prefix = b"ClientStates/Gameplay/UX/LoL/Kiwi/KiwiAugmentSelection/Particles/"
        for _ph, data in wad.iter_bins():
            if particles_prefix not in data:
                continue
            import riot_bin
            objs = riot_bin.parse(data)
            names = {
                o.get("particleName")
                for o in objs
                if o.get("__class") == "VfxSystemDefinitionData"
                and str(o.get("particlePath", "")).startswith(particles_prefix.decode())
            }
            report["systems_found"] = sorted(names)
            report["systems_missing"] = [n for n in SYSTEMS_1623 if n not in names]
            print(f"particles bin: {len(names)} systems")
            break

    report_path = OUT / "extraction-report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"report -> {report_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
