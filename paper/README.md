# Scripts of the software paper

Scripts that produce the numbers and screenshots reported in the software paper on SYNAPSE
(Open Research Europe, Software Tool Article). They import or drive the platform in this repository, so they check
exactly the code that runs in the browser. Results go to `paper/output/` (or the folder in `SYNAPSE_PAPER_OUT`).

| Script | What it does | Run (from the repository root) |
|---|---|---|
| `generator_properties.js` | generates the trial lists of the SYNAPSE protocol for 10,000 seeds and counts rule violations, balance and reproducibility | `deno run --allow-read --allow-write --allow-env paper/generator_properties.js` |
| `measure_storage.py` | runs the built-in SYNAPSE protocol to the end (shortened timings) and measures the stored session | `python paper/measure_storage.py` |
| `take_screenshots.py` | screenshots for the paper (designer, start page, running task, Data page); `--readme` also refreshes `docs/screenshots/` | `python paper/take_screenshots.py` |

The Python scripts need `pip install playwright pillow` and `python -m playwright install chromium`; they reuse the local
server and helpers of `tests/e2e_test.py`.
