#!/usr/bin/env python3
"""Extract the private personal-use exercise GIF packages for a local build."""
from __future__ import annotations

import base64
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERN = re.compile(r"^podhod-repo/g/(\d+)\.json$")
ARCHIVES = sorted(ROOT.glob("podhod-animations-*.zip"))
EXPECTED_PACKAGES = set(range(439))


def main() -> int:
    if len(ARCHIVES) != 6:
        print(
            f"Expected all 6 podhod-animations-*.zip archives in {ROOT}; "
            f"found {len(ARCHIVES)}.",
            file=sys.stderr,
        )
        return 1

    output = ROOT / "public" / "g"
    output.mkdir(parents=True, exist_ok=True)
    for old in output.glob("*.json"):
        old.unlink()

    packages: set[int] = set()
    exercise_ids: set[str] = set()
    gif_count = 0

    try:
        for archive in ARCHIVES:
            with zipfile.ZipFile(archive) as bundle:
                for entry in bundle.infolist():
                    match = PATTERN.fullmatch(entry.filename)
                    if not match:
                        continue

                    package_id = int(match.group(1))
                    if package_id in packages:
                        raise ValueError(f"Duplicate animation package {package_id}")

                    payload = json.loads(bundle.read(entry))
                    if not isinstance(payload, dict) or not payload:
                        raise ValueError(f"Empty or invalid package: {entry.filename}")

                    for exercise_id, gif in payload.items():
                        if not isinstance(gif, str) or exercise_id in exercise_ids:
                            raise ValueError(f"Invalid/duplicate GIF entry: {exercise_id}")
                        raw = base64.b64decode(gif, validate=True)
                        if not raw.startswith((b"GIF87a", b"GIF89a")):
                            raise ValueError(f"Not a GIF: {exercise_id}")
                        exercise_ids.add(exercise_id)
                        gif_count += 1

                    (output / f"{package_id}.json").write_text(
                        json.dumps(payload, separators=(",", ":")), encoding="utf-8"
                    )
                    packages.add(package_id)

        missing = EXPECTED_PACKAGES - packages
        unexpected = packages - EXPECTED_PACKAGES
        if missing or unexpected:
            raise ValueError(
                f"Wrong package set; missing={sorted(missing)}, "
                f"unexpected={sorted(unexpected)}"
            )
        if gif_count < 1000:
            raise ValueError(f"Only {gif_count} GIFs found; expected the full collection")

    except (OSError, ValueError, json.JSONDecodeError, zipfile.BadZipFile) as error:
        print(f"Animation extraction failed: {error}", file=sys.stderr)
        for generated in output.glob("*.json"):
            generated.unlink()
        return 1

    print(f"Prepared {gif_count} GIFs in {len(packages)} packages at {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
