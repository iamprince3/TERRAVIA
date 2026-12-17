"""Package the complete TERRAVIA deliverable archive excluding node_modules and .git."""

from __future__ import annotations

import zipfile
from pathlib import Path

EXCLUDE_DIRS = {"node_modules", ".git", "test-results", "playwright-report", ".vite"}


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_zip = root / "deliverables" / "TERRAVIA-complete-archive.zip"
    out_zip.parent.mkdir(parents=True, exist_ok=True)
    if out_zip.exists():
        out_zip.unlink()

    file_count = 0
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(root.rglob("*")):
            if path.is_dir():
                continue
            rel = path.relative_to(root)
            if any(part in EXCLUDE_DIRS for part in rel.parts):
                continue
            if path == out_zip:
                continue
            zf.write(path, arcname=str(rel))
            file_count += 1

    mb = round(out_zip.stat().st_size / (1024 * 1024), 2)
    print(f"Packaged {file_count} files into {out_zip} ({mb} MB)")


if __name__ == "__main__":
    main()
