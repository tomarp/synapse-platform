"""Browser storage taken by one complete SYNAPSE session.

Runs the built-in SYNAPSE protocol to the end in Chromium (fixation and pauses shortened to 10 ms, baseline to 1 s,
no time limits, no practice, no audio; every trial and questionnaire answered) and records the length of the stored
session record (characters of its localStorage value), with its numbers of trials, answers and events.
Writes paper/output/storage.json (or SYNAPSE_PAPER_OUT/storage.json).

Usage:  python paper/measure_storage.py          (needs: pip install playwright; playwright install chromium)
"""
from __future__ import annotations

import copy
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PLATFORM = HERE.parent
OUT = Path(os.environ.get("SYNAPSE_PAPER_OUT", HERE / "output")).resolve()
sys.path.insert(0, str(PLATFORM / "tests"))
import e2e_test as E  # noqa: E402  (local server and helpers of the platform's own tests)


def fast_protocol() -> dict:
    p = copy.deepcopy(json.loads((PLATFORM / "protocols" / "synapse_full_session.json").read_text()))
    p["id"], p["name"] = "synapse_fast", "SYNAPSE fast"
    for s in p["steps"]:
        for k in ("fixation_ms", "iti_ms"):
            if k in s:
                s[k] = 10
        if "time_limit_s" in s:
            s["time_limit_s"] = 0
        if s["type"] == "baseline":
            s["duration_s"] = 1
        s.pop("practice_trials", None)
    p["settings"]["play_audio"] = False
    return p


def main() -> None:
    url = E.serve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 860})
        page.goto(url)
        page.evaluate("p => localStorage.setItem('synapse.protocols', JSON.stringify([p]))", fast_protocol())
        page.goto(url + "#/start")
        E.start_session(page, "SYNAPSE fast", "P01", "A", {"lighting": "cool", "soundscape_order": "babble_first"})

        def tap(sel: str) -> None:
            try:
                page.locator(sel).first.click(force=True, timeout=2000)
            except Exception:                                     # the screen changed under the click; try again
                pass

        for _ in range(20000):
            if page.locator("h1:text-is('Thank You!')").count():
                break
            if page.locator("form.questionnaire").count():
                try:
                    E.answer_questionnaire(page)
                except Exception:
                    pass
            elif page.locator(".count-input").count():
                try:
                    page.fill(".count-input", "5", timeout=1000)
                    page.keyboard.press("Enter")
                except Exception:
                    pass
            elif page.locator("button.response:not([disabled])").count():
                tap("button.response:not([disabled])")
            elif page.locator(".card.center button.btn.primary").count():
                tap(".card.center button.btn.primary")
            else:
                page.wait_for_timeout(20)
        key = page.evaluate("Object.keys(localStorage).find(k => k.startsWith('synapse.session.'))")
        raw = page.evaluate("k => localStorage.getItem(k)", key)
        browser.close()
    s = json.loads(raw)
    if s["status"] != "completed":
        raise SystemExit(f"session did not complete: {s['status']} at step {s['current_step']}")
    out = {"session_chars": len(raw), "trials": len(s["trials"]), "answers": len(s["answers"]), "events": len(s["events"]),
           "app_version": s["app_version"], "browser": "Chromium (Playwright)"}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "storage.json").write_text(json.dumps(out, indent=1) + "\n")
    print(out)


if __name__ == "__main__":
    main()
