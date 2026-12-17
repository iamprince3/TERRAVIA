"""Record a smooth cinematic walkthrough video of TERRAVIA using Playwright.

Outputs: deliverables/recordings/terravia-cinematic-demo.webm
"""

from __future__ import annotations

import subprocess
import time
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    rec_dir = root / "deliverables" / "recordings"
    rec_dir.mkdir(parents=True, exist_ok=True)
    target_webm = rec_dir / "terravia-cinematic-demo.webm"

    srv = subprocess.Popen(
        ["node", "node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "4173"],
        cwd=str(root),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(2.0)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                channel="msedge",
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=d3d11",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            context = browser.new_context(
                viewport={"width": 1280, "height": 720},
                record_video_dir=str(rec_dir),
                record_video_size={"width": 1280, "height": 720},
            )
            page = context.new_page()
            page.goto("http://127.0.0.1:4173/", wait_until="domcontentloaded", timeout=30000)

            page.wait_for_function(
                """() => {
                    const loader = document.querySelector('.terravia-loader');
                    const tel = window.__TERRAVIA_TELEMETRY__;
                    return Boolean(loader && loader.classList.contains('is-ready')) && (tel?.triangles ?? 0) > 5000;
                }""",
                timeout=45000,
            )
            page.wait_for_timeout(1200)

            # Smooth continuous scroll journey across Scenes 01..11
            max_scroll = page.evaluate("() => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)")
            steps = 66
            for i in range(steps + 1):
                y = (i / steps) * max_scroll
                page.evaluate("(topY) => window.scrollTo({ top: topY, behavior: 'auto' })", y)
                page.wait_for_timeout(240)

            page.wait_for_timeout(1000)
            video_path = Path(page.video.path())
            context.close()
            browser.close()

            if video_path.exists():
                if target_webm.exists():
                    target_webm.unlink()
                video_path.rename(target_webm)
                print(f"Saved cinematic recording: {target_webm} ({round(target_webm.stat().st_size / 1024, 1)} KB)")
    finally:
        srv.terminate()


if __name__ == "__main__":
    main()
