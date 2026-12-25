#!/usr/bin/env python3
"""Optimize raw ECOTONE art assets into budget-capped WebP files under public/assets/."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "scripts" / "raw_assets"
OUT_DIR = ROOT / "public" / "assets"

TILE_IDS = [
    "TER-01", "TER-02", "TER-03", "HAZ-01", "HAZ-02",
    "COM-H1", "COM-H2", "COM-B1", "COM-B2", "COM-T1", "COM-T2",
    "SCA-H1", "SCA-H2", "SCA-B1", "SCA-B2", "SCA-T1", "SCA-T2",
    "RES-H1", "RES-H2", "RES-B1", "RES-B2", "RES-T1", "RES-T2",
]
TERRAIN_IDS = ["soil", "river", "blight", "meadow"]
MEDAL_IDS = ["medal-bronze", "medal-silver", "medal-gold"]

QUALITY_STEPS = [82, 76, 70, 64, 58, 52, 46, 40, 34]
TOTAL_BUDGET_BYTES = int(1.2 * 1024 * 1024)  # 1.2 MB


def save_webp_under_budget(
    src: Path,
    dst: Path,
    size: tuple[int, int],
    max_kb: float,
    fit_mode: str = "center",
) -> tuple[int, int]:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("RGB")
        if fit_mode == "fit":
            im = ImageOps.fit(im, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        else:
            w, h = im.size
            side = min(w, h)
            left = (w - side) // 2
            top = (h - side) // 2
            im = im.crop((left, top, left + side, top + side))
            im = im.resize(size, Image.Resampling.LANCZOS)

        max_bytes = int(max_kb * 1024)
        used_q = QUALITY_STEPS[-1]
        best_bytes = 0
        for q in QUALITY_STEPS:
            im.save(dst, format="WEBP", quality=q, method=6)
            sz = dst.stat().st_size
            used_q = q
            best_bytes = sz
            if sz <= max_bytes:
                break
        return best_bytes, used_q


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--expect-all", action="store_true", help="Fail if any of the 31 expected assets is missing")
    args = parser.parse_args()

    errors: list[str] = []
    results: list[tuple[str, str, int, int, float]] = []

    def find_raw(base: Path) -> Path | None:
        for ext in (".png", ".jpg", ".jpeg"):
            cand = base.with_suffix(ext)
            if cand.exists():
                return cand
        return None

    def process_one(base: Path, dst: Path, size: tuple[int, int], max_kb: float, fit_mode: str = "center") -> None:
        src = find_raw(base)
        if src is None:
            if args.expect_all:
                errors.append(f"MISSING raw asset: {base.relative_to(ROOT)}.(png|jpg)")
            return
        b, q = save_webp_under_budget(src, dst, size, max_kb, fit_mode)
        rel = str(dst.relative_to(OUT_DIR))
        results.append((rel, f"{size[0]}x{size[1]}", b, q, max_kb))
        if b > int(max_kb * 1024):
            errors.append(f"OVER BUDGET: {rel} = {b/1024:.1f} KB (max {max_kb:.0f} KB, q={q})")

    for tid in TILE_IDS:
        process_one(RAW_DIR / "tiles" / tid, OUT_DIR / "tiles" / f"{tid}.webp", (256, 256), 25.0)

    for tr in TERRAIN_IDS:
        process_one(RAW_DIR / "terrain" / tr, OUT_DIR / "terrain" / f"{tr}.webp", (256, 256), 20.0)

    process_one(RAW_DIR / "ui" / "welcome-hero", OUT_DIR / "ui" / "welcome-hero.webp", (640, 260), 75.0, fit_mode="fit")

    for mid in MEDAL_IDS:
        process_one(RAW_DIR / "ui" / mid, OUT_DIR / "ui" / f"{mid}.webp", (256, 256), 25.0)

    total_bytes = 0
    print(f"{'Asset':<34} {'Dim':<9} {'Size':>8} {'Budget':>8} {'Q':>4}")
    print("-" * 68)
    for rel, dim, b, q, max_kb in results:
        total_bytes += b
        print(f"{rel:<34} {dim:<9} {b/1024:>6.1f}KB {max_kb:>6.0f}KB {q:>4}")
    print("-" * 68)
    print(f"Total generated ({len(results)} files): {total_bytes/1024:.1f} KB / {TOTAL_BUDGET_BYTES/1024:.1f} KB budget")

    if total_bytes >= TOTAL_BUDGET_BYTES:
        errors.append(f"TOTAL OVER BUDGET: {total_bytes/1024:.1f} KB >= {TOTAL_BUDGET_BYTES/1024:.1f} KB")

    if args.expect_all:
        expected_count = len(TILE_IDS) + len(TERRAIN_IDS) + 1 + len(MEDAL_IDS)
        if len(results) != expected_count:
            errors.append(f"EXPECTED {expected_count} assets, processed {len(results)}")

    if errors:
        print("\nERRORS:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
