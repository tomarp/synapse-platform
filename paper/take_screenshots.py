"""Screenshots of the SYNAPSE platform for the software paper (Fig. 2) and the repository README.

Serves the local platform folder, drives it with Playwright (Chromium) and writes
  paper/output/screens/{designer,start,task,data}.png   (Fig. 2; or SYNAPSE_PAPER_OUT/screens)
  <platform>/docs/screenshots/{home,tasks,designer,task,citation}.jpg   (README; with --readme)

Usage:  python paper/take_screenshots.py [--readme]      (needs: pip install playwright pillow; playwright install chromium)
"""
from __future__ import annotations

import io
import os
import random
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
PLATFORM = HERE.parent
OUT = Path(os.environ.get("SYNAPSE_PAPER_OUT", HERE / "output")).resolve()
SCREENS = OUT / "screens"
sys.path.insert(0, str(PLATFORM / "tests"))
import e2e_test as E  # noqa: E402  (local server and session helpers of the platform's own tests)

SHORT = {
    "format": "synapse-protocol/1", "id": "demo_study", "name": "Lighting study (example)", "description": "Example for the screenshots",
    "settings": {"timer_visible": True, "on_timeout": "show_continue", "keyboard": True, "play_audio": False, "audio_volume": 0.5,
                 "theme": "light"},
    "session_fields": [{"id": "lighting", "label": "Lighting", "options": ["warm", "cool"]}],
    "audio_slots": {},
    "steps": [
        {"id": "nb", "type": "nback", "variant": "letter", "title": "Memory task", "levels": [1, 2], "trials_per_level": 12,
         "target_ratio": 0.3, "fixation_ms": 50, "iti_ms": 50, "time_limit_s": 0},
        {"id": "st", "type": "stroop", "variant": "word", "title": "Colour task", "trials": 16, "congruent_ratio": 0,
         "fixation_ms": 50, "iti_ms": 50, "time_limit_s": 0},
        {"id": "fl", "type": "flanker", "variant": "arrow", "title": "Arrow task", "trials": 18, "fixation_ms": 50, "iti_ms": 50,
         "time_limit_s": 0},
        {"id": "feel", "type": "questionnaire", "title": "How do you feel?", "time_limit_s": 0, "questionnaire": {
            "id": "feel", "title": "How do you feel?", "sections": [{"title": "", "items": [
                {"id": "alert", "text": "How alert do you feel?", "type": "scale", "points": 7, "labels": ["not at all", "very"], "required": True},
                {"id": "comfort", "text": "How comfortable is the lighting?", "type": "scale", "points": 7,
                 "labels": ["very uncomfortable", "very comfortable"], "required": True}]}]}},
        {"id": "end", "type": "message", "title": "Thank You!", "text": "Done", "button": ""},
    ],
}


def shot(page, path: Path, full: bool = False, quality: int | None = None) -> None:
    png = page.screenshot(full_page=full)
    path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(io.BytesIO(png))
    if path.suffix == ".jpg":
        img.convert("RGB").save(path, quality=quality or 88, optimize=True)
    else:
        img.save(path, optimize=True)


RGB = {"rgb(231, 76, 60)": "Red", "rgb(46, 204, 113)": "Green", "rgb(52, 152, 219)": "Blue", "rgb(241, 196, 15)": "Yellow"}


def answer_all(page, rng: random.Random) -> None:
    """Respond to the trials of the current task like a participant: after 450-900 ms, mostly correctly
    (the script reads the stimulus; about 8 % of the answers are deliberately wrong)."""
    page.click("button.btn.primary >> text=/Start/")
    level, history = 1, []      # the first level starts with the Start button
    while not page.locator("text=Task Complete").count():
        if page.locator("text=/Start Level/").count():
            page.click("text=/Start Level/")
            level, history = level + 1, []
            continue
        btns = page.locator("button.response:not([disabled])")
        if not btns.count():
            page.wait_for_timeout(30)
            continue
        values = [b.get_attribute("data-value") for b in btns.all()]
        stim = page.locator(".stimulus").first
        if "TARGET" in values:
            letter = stim.inner_text().strip()
            right = "TARGET" if len(history) >= level and history[-level] == letter else "NON-TARGET"
            history.append(letter)
        elif "Left" in values:
            text = stim.inner_text().strip()
            right = "Left" if text[len(text) // 2] == "<" else "Right"
        else:
            colour = stim.locator("span").first.evaluate("e => getComputedStyle(e).color")
            right = RGB.get(colour, values[0])
        if rng.random() < 0.08:
            right = rng.choice([v for v in values if v != right])
        page.wait_for_timeout(rng.uniform(450, 900))
        try:
            page.locator(f"button.response[data-value='{right}']:not([disabled])").click(timeout=1500)
        except Exception:
            pass
    page.click(".card.center button.btn.primary")


def main(readme: bool) -> None:
    url = E.serve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1200, "height": 717}, device_scale_factor=1.5, color_scheme="light")
        page = ctx.new_page()
        page.goto(url)
        page.evaluate("localStorage.setItem('synapse.theme', 'light')")
        expect(page.locator(".topnav .brand")).to_contain_text("SYNAPSE", timeout=30000)   # first load can be slow
        page.wait_for_timeout(800)
        if readme:
            shot(page, PLATFORM / "docs" / "screenshots" / "home.jpg")
            page.goto(url + "#/project/tasks")
            page.wait_for_timeout(1500)
            shot(page, PLATFORM / "docs" / "screenshots" / "tasks.jpg")
            page.goto(url + "#/project/outputs")
            page.wait_for_timeout(1500)
            shot(page, PLATFORM / "docs" / "screenshots" / "citation.jpg")

        # designer: Before / after template, step list with random-order badges and questionnaire steps
        page.evaluate("localStorage.removeItem('synapse.pref.draft')")
        page.goto(url + "#/designer")
        page.click(".template:has-text('Before / after')")
        page.wait_for_timeout(500)
        page.evaluate("document.querySelectorAll('details.step[open]').forEach(d => d.open = false)")
        page.evaluate("""() => { const h = [...document.querySelectorAll('details.section h2')].find(e => e.textContent.startsWith('Steps'));
            window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 104); }""")
        page.wait_for_timeout(500)
        shot(page, SCREENS / "designer.png")
        if readme:
            shot(page, PLATFORM / "docs" / "screenshots" / "designer.jpg")

        # start page with the SYNAPSE protocol: conditions, sound check, checklist
        page.goto(url + "#/start")
        expect(page.locator("#console h1")).to_have_text("New session")
        page.select_option("#protocol", label="SYNAPSE full session")
        page.fill("#participant", "P11")
        page.fill("#session", "A")
        page.evaluate("window.scrollTo(0, document.querySelector('#participant').getBoundingClientRect().top + window.scrollY - 170)")
        page.mouse.move(5, 700)
        page.wait_for_timeout(400)
        shot(page, SCREENS / "start.png")

        # running task: word Stroop in the demo of the SYNAPSE session
        page.goto(url + "#/demo")
        expect(page.locator("#console h1")).to_have_text("Demo session")
        page.fill("#participant", "DEMO")
        page.fill("#session", "A")
        page.uncheck("text=Full screen")
        page.click("button.btn.primary.big")
        page.click(".run-bar .ctl:has-text('Steps')")
        page.click(".run-menu .step-item[data-k='5']")
        page.click("button.btn.primary >> text=/Start/")
        page.locator("button.response:not([disabled])").first.wait_for(timeout=5000)
        page.mouse.move(5, 400)
        page.wait_for_timeout(300)
        shot(page, SCREENS / "task.png")
        if readme:
            shot(page, PLATFORM / "docs" / "screenshots" / "task.jpg")
        page.keyboard.press("Escape")
        page.keyboard.press("Escape")

        # Data page after one short session (stored, with the per-task summary)
        page.goto(url)
        page.evaluate("p => localStorage.setItem('synapse.protocols', JSON.stringify([p]))", SHORT)
        page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('synapse.session')).forEach(k => localStorage.removeItem(k))")
        page.goto(url + "#/start")
        expect(page.locator("#console h1")).to_have_text("New session")
        E.start_session(page, "Lighting study (example)", "P01", "1", {"lighting": "warm"})
        rng = random.Random(2025)
        for _ in range(3):
            answer_all(page, rng)
        for item, point in ((0, 4), (1, 5)):                  # the two rating scales of the questionnaire
            page.locator("form.questionnaire .item").nth(item).locator(".likert-point").nth(point).click()
        page.click("form.questionnaire button[type=submit]")
        expect(page.locator("h1")).to_have_text("Thank You!")
        page.click(".run-bar button:has-text('Finish')")
        expect(page.locator("#recordings h2")).to_have_text("Recorded sessions")
        page.wait_for_timeout(800)
        shot(page, SCREENS / "data.png")
        browser.close()
    print("screenshots:", SCREENS, "(README too)" if readme else "")


if __name__ == "__main__":
    main("--readme" in sys.argv)
