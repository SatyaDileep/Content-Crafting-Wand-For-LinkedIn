#!/usr/bin/env python3
"""
Capture 2x retina screenshots of every key My LinkedIn Wand screen
into docs/screenshots/ and mirror them into video/public/screenshots/.

Uses simulated local data only (no real Google login, Supabase writes, or API keys).

Usage:
  npm run build   # with no VITE_SUPABASE_* env vars so local session simulation works
  python3 scripts/capture_screenshots.py
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DOCS = ROOT / "docs" / "screenshots"
OUT_VIDEO = ROOT / "video" / "public" / "screenshots"
PORT = 4173
BASE_URL = f"http://localhost:{PORT}"

SAMPLE_POST = (
    "I stopped using 4 paid tools just to write one LinkedIn post.\n\n"
    "All I wanted was a calm place to:\n"
    "• Draft without clutter or pop-ups\n"
    "• Format bold & bullets that actually survive paste\n"
    "• See the exact feed cutoff before hitting Post\n\n"
    "So I built My LinkedIn Wand for myself — and kept the core editor free with zero login required.\n\n"
    "If you write regularly on LinkedIn, what's the most annoying part of your current workflow?"
)

SAMPLE_PROFILE = {
    "name": "Alex Rivera",
    "headline": "Product Manager · Building simple tools in public",
    "avatar": "",
    "linkedinUrl": "https://www.linkedin.com/in/alex-rivera",
}

SAMPLE_USER = {
    "name": "Alex Rivera",
    "email": "alex.rivera@example.com",
    "picture": "",
    "sub": "demo-user-001",
}


def make_sample_drafts() -> list[dict]:
    now = datetime.now(timezone.utc)
    ms = lambda dt: int(dt.timestamp() * 1000)
    return [
        {
            "id": "draft-demo-1",
            "title": "I stopped using 4 paid tools just to write one LinkedIn post",
            "content": SAMPLE_POST,
            "status": "scheduled",
            "scheduledAt": ms(now + timedelta(days=2)),
            "createdAt": ms(now - timedelta(days=1)),
            "updatedAt": ms(now - timedelta(hours=3)),
        },
        {
            "id": "draft-demo-2",
            "title": "3 small UX habits that cut our onboarding drop-off",
            "content": (
                "3 small UX habits that cut our onboarding drop-off:\n\n"
                "1. Show the value before asking for a sign-in\n"
                "2. Hide advanced options until people need them\n"
                "3. Keep one clear primary action per screen\n\n"
                "Simplicity is rarely accidental."
            ),
            "status": "scheduled",
            "scheduledAt": ms(now + timedelta(days=6)),
            "createdAt": ms(now - timedelta(days=3)),
            "updatedAt": ms(now - timedelta(days=1)),
        },
        {
            "id": "draft-demo-3",
            "title": "Notes from shipping v1 of a weekend project",
            "content": (
                "Notes from shipping v1 of a weekend project:\n\n"
                "The hardest part wasn't the code — it was deciding what to leave out."
            ),
            "status": "draft",
            "createdAt": ms(now - timedelta(days=4)),
            "updatedAt": ms(now - timedelta(days=2)),
        },
    ]


def wait_for_server(url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.5):
                return
        except Exception:
            time.sleep(0.25)
    raise RuntimeError(f"Preview server did not start at {url}")


def save_shot(page, filename: str) -> None:
    target = OUT_DOCS / filename
    page.screenshot(path=str(target), full_page=False)
    shutil.copy2(target, OUT_VIDEO / filename)
    print(f"  ✓ {filename} ({target.stat().st_size // 1024} KB)")


def mock_hosted_ai(route) -> None:
    if route.request.method == "GET":
        route.fulfill(
            status=200,
            content_type="application/json",
            body=json.dumps({
                "enabled": True,
                "provider": "gemini",
                "model": "gemini-3.5-flash-lite",
                "limitPerDay": 10,
                "requiresAuth": True,
            }),
        )
    else:
        route.fulfill(status=200, content_type="application/json", body='{"ok":true}')


def seed_page(page, *, signed_in: bool = False, dark: bool = False, draft_text: str = SAMPLE_POST) -> None:
    page.route("**/api/ai", mock_hosted_ai)
    page.route("**/api/telemetry", lambda r: r.fulfill(status=204, body=""))
    init_data = {
        "cc_theme": "dark" if dark else "light",
        "cc_profile": json.dumps(SAMPLE_PROFILE),
        "cc_post": draft_text,
    }
    if signed_in:
        init_data["cc_user"] = json.dumps(SAMPLE_USER)
        init_data["cc_drafts"] = json.dumps(make_sample_drafts())
    js = "const d = " + json.dumps(init_data) + "; for (const [k,v] of Object.entries(d)) localStorage.setItem(k, v);"
    page.add_init_script(js)


def enter_studio(page) -> None:
    btn = page.get_by_role("button", name="Start writing")
    if btn.count() > 0 and btn.first.is_visible():
        btn.first.click()
        page.wait_for_timeout(350)


def main() -> int:
    OUT_DOCS.mkdir(parents=True, exist_ok=True)
    OUT_VIDEO.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env.pop("VITE_SUPABASE_URL", None)
    env.pop("VITE_SUPABASE_ANON_KEY", None)

    print(f"Starting preview server on {BASE_URL}...")
    server = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--strictPort"],
        cwd=str(ROOT),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        wait_for_server(BASE_URL)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # 1) Signed-out desktop shots
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            page = ctx.new_page()
            seed_page(page, signed_in=False, dark=False)
            page.goto(BASE_URL, wait_until="networkidle")
            page.wait_for_timeout(450)
            save_shot(page, "landing.png")

            enter_studio(page)
            page.wait_for_timeout(350)
            save_shot(page, "hero.png")

            # Sign-in modal
            sign_in_btn = page.locator("header").get_by_role("button", name="Sign in")
            if sign_in_btn.count() > 0:
                sign_in_btn.first.click()
                page.wait_for_timeout(300)
                save_shot(page, "signin.png")
                page.keyboard.press("Escape")
                page.wait_for_timeout(200)
                # Close modal if backdrop is still open
                close_btn = page.get_by_role("button", name="Close")
                if close_btn.count() > 0 and close_btn.first.is_visible():
                    close_btn.first.click()
                    page.wait_for_timeout(200)

            # Settings -> Profile
            page.get_by_role("button", name="Profile and settings").click()
            page.wait_for_timeout(300)
            save_shot(page, "settings.png")

            # Settings -> AI (optional) with prompts expanded
            page.get_by_role("tab", name="AI (optional)").click()
            page.wait_for_timeout(250)
            prompts_summary = page.locator("summary", has_text="prompts")
            if prompts_summary.count() > 0:
                prompts_summary.first.click()
                page.wait_for_timeout(250)
            save_shot(page, "settings-ai.png")
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)
            close_dlg = page.locator("[role='dialog'] button[aria-label='Close']")
            if close_dlg.count() > 0 and close_dlg.first.is_visible():
                close_dlg.first.click()
                page.wait_for_timeout(200)

            # Image Card (Content & Style)
            page.get_by_role("tab", name="Image Card").click()
            page.wait_for_timeout(350)
            save_shot(page, "card.png")

            style_tab = page.locator("[aria-label='Card panel']").get_by_role("tab", name="Style")
            if style_tab.count() > 0:
                style_tab.click()
                page.wait_for_timeout(300)
                save_shot(page, "card-style.png")

            # Document / Carousel tab
            page.get_by_role("tab", name="Document").click()
            page.wait_for_timeout(350)
            save_shot(page, "document.png")

            ctx.close()

            # 2) Signed-in desktop shots (AI bar active, Save draft modal, Drafts & Calendar)
            ctx_in = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            page_in = ctx_in.new_page()
            seed_page(page_in, signed_in=True, dark=False)
            page_in.goto(BASE_URL, wait_until="networkidle")
            page_in.wait_for_timeout(450)
            # Fill editor if cc_post didn't hydrate (e.g. different key)
            ta = page_in.locator("textarea").first
            if ta.count() > 0 and not ta.input_value().strip():
                ta.fill(SAMPLE_POST)
                page_in.wait_for_timeout(250)

            # Open AI assist dropdown
            ai_trigger = page_in.get_by_role("button", name="AI assist")
            if ai_trigger.count() > 0 and ai_trigger.first.is_visible():
                ai_trigger.first.click()
                page_in.wait_for_timeout(250)
            save_shot(page_in, "ai-menu.png")
            backdrop = page_in.locator("div.fixed.inset-0.z-30")
            if backdrop.count() > 0:
                backdrop.first.click(position={"x": 800, "y": 500})
                page_in.wait_for_timeout(150)

            # Save draft modal
            save_btn = page_in.get_by_role("button", name="Save draft").first
            if save_btn.count() > 0 and save_btn.is_visible():
                save_btn.click()
                page_in.wait_for_timeout(300)
                save_shot(page_in, "save-draft.png")
                page_in.keyboard.press("Escape")
                page_in.wait_for_timeout(150)
                cancel_btn = page_in.locator("[role='dialog'] button", has_text="Cancel")
                if cancel_btn.count() > 0 and cancel_btn.first.is_visible():
                    cancel_btn.first.click()
                    page_in.wait_for_timeout(200)

            # Drafts drawer (Drafts tab)
            drafts_btn = page_in.locator("header button", has_text="Drafts").first
            drafts_btn.click()
            page_in.wait_for_timeout(350)
            save_shot(page_in, "drafts.png")

            # Drafts drawer (Calendar tab)
            cal_tab = page_in.locator("[aria-label='Drafts view']").get_by_role("tab", name="Calendar")
            if cal_tab.count() > 0:
                cal_tab.first.click()
                page_in.wait_for_timeout(300)
                save_shot(page_in, "calendar.png")
            ctx_in.close()

            # 3) Dark mode studio
            ctx_dark = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            page_dark = ctx_dark.new_page()
            seed_page(page_dark, signed_in=False, dark=True)
            page_dark.goto(BASE_URL, wait_until="networkidle")
            page_dark.wait_for_timeout(350)
            enter_studio(page_dark)
            ta_d = page_dark.locator("textarea").first
            if ta_d.count() > 0 and not ta_d.input_value().strip():
                ta_d.fill(SAMPLE_POST)
                page_dark.wait_for_timeout(250)
            save_shot(page_dark, "dark-mode.png")
            ctx_dark.close()

            # 4) Mobile signed-out
            ctx_m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            page_m = ctx_m.new_page()
            seed_page(page_m, signed_in=False, dark=False)
            page_m.goto(BASE_URL, wait_until="networkidle")
            page_m.wait_for_timeout(350)
            enter_studio(page_m)
            ta_m = page_m.locator("textarea").first
            if ta_m.count() > 0 and not ta_m.input_value().strip():
                ta_m.fill(SAMPLE_POST)
                page_m.wait_for_timeout(250)
            save_shot(page_m, "mobile.png")
            ctx_m.close()

            # 5) Mobile signed-in
            ctx_mi = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            page_mi = ctx_mi.new_page()
            seed_page(page_mi, signed_in=True, dark=False)
            page_mi.goto(BASE_URL, wait_until="networkidle")
            page_mi.wait_for_timeout(350)
            ta_mi = page_mi.locator("textarea").first
            if ta_mi.count() > 0 and not ta_mi.input_value().strip():
                ta_mi.fill(SAMPLE_POST)
                page_mi.wait_for_timeout(250)
            save_shot(page_mi, "mobile-signed-in.png")
            ctx_mi.close()

            browser.close()
        print("Done! All screenshots saved to docs/screenshots/ and video/public/screenshots/.")
        return 0
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    sys.exit(main())
