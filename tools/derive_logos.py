"""Derive the website's logo files from the master SYNAPSE logo, so that the identity is the same everywhere.

Master: SYNAPSE_logo.svg of the project repository (github.com/tomarp/synapse-project, assets/), also used on
protocols.io. It holds the mark (four coloured arcs and the brain) and the lettering converted to outlines (Avenir Next),
so the derived files need no fonts.

Writes
  media/logos/synapse_icon.svg          mark on its tile: favicon, header, footer, app icon
  media/logos/synapse_wordmark.svg      SYNAPSE lettering, white (dark backgrounds)
  media/logos/synapse_logo_dark.svg     horizontal logo: tile, SYNAPSE and the project name, for dark backgrounds
  media/logos/synapse_logo_light.svg    the same for light backgrounds
  docs/images/synapse-logo-dark.svg, docs/images/synapse-logo-light.svg   copies for the README

Usage:  python -I tools/derive_logos.py /path/to/synapse-project/assets/SYNAPSE_logo.svg
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Bounding boxes of the master's lettering (user units of the 1200 x 1200 master), measured with getBBox().
WORD = (97.1, 790.9, 1002.1, 135.4)          # "SYNAPSE"
TEXT_BLOCK = (97.1, 790.9, 1002.1, 292.4)    # "SYNAPSE" and the two lines of the project name
NAME = "SYNAPSE: Synergistic Neurophysiological Assessment of Perception in Sensory Environments"


def path_d(svg: str, pid: str) -> str:
    m = re.search(rf'<path\s+d="([^"]+)"\s+id="{pid}"', svg)
    if not m:
        raise SystemExit(f"path {pid} not found in the master")
    return m.group(1)


def mark_group(svg: str) -> str:
    """Arcs and brain of the master, in the master's 200-unit mark coordinates (brain centred on the arcs)."""
    g = svg[svg.index('<g\n     transform="translate(255.0,78.4) scale(3.45)"'):]
    g = g[g.index('>') + 1:]
    depth, i = 1, 0
    while depth:
        nxt_open, nxt_close = g.find('<g', i), g.find('</g>', i)
        if nxt_open != -1 and nxt_open < nxt_close:
            depth, i = depth + 1, nxt_open + 2
        else:
            depth, i = depth - 1, nxt_close + 4
    inner = g[:i - 4]
    inner = re.sub(r'\s+id="[^"]*"', '', inner)
    return re.sub(r'\s+', ' ', inner).strip()


def tile(mark: str, ids: str) -> str:
    """The mark on its navy tile, in a 200 x 200 box (same colours and border as the master's tile)."""
    return (f'<defs><radialGradient id="{ids}bg" cx="0.5" cy="0.33" r="0.85"><stop offset="0" stop-color="#25386A"/>'
            f'<stop offset="1" stop-color="#0D152C"/></radialGradient></defs>'
            f'<rect x="1.5" y="1.5" width="197" height="197" rx="44" fill="url(#{ids}bg)" stroke="#33477A" stroke-width="3"/>'
            f'<g transform="translate(100,100) scale(0.95) translate(-100,-100)">{mark}</g>')


def main(master_path: str) -> None:
    master = Path(master_path).read_text()
    if 'translate(100,100) scale(1.1) translate(-100,-98.03)' not in master:
        raise SystemExit("the master's brain is not centred (expected translate(100,100) scale(1.1) translate(-100,-98.03))")
    mark = mark_group(master)
    word, line1, line2 = path_d(master, 'text19'), path_d(master, 'text20'), path_d(master, 'text21')
    out = ROOT / 'media' / 'logos'

    (out / 'synapse_icon.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="SYNAPSE">{tile(mark, "i")}</svg>\n')

    x, y, w, h = WORD
    (out / 'synapse_wordmark.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.1f} {y:.1f} {w:.1f} {h:.1f}" role="img" aria-label="SYNAPSE">'
        f'<path d="{word}" fill="#ffffff"/></svg>\n')

    # Horizontal logo: tile as tall as the lettering block, then the lettering as laid out in the master.
    bx, by, bw, bh = TEXT_BLOCK
    gap, pad = 0.26 * bh, 0.06 * bh
    s = bh / 200
    width, height = bh + gap + bw + 2 * pad, bh + 2 * pad
    for theme, word_fill, name_fill in (('dark', '#ffffff', '#bac5de'), ('light', '#0d152c', '#3a4766')):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.1f} {height:.1f}" role="img" aria-label="{NAME}">'
               f'<title>{NAME}</title>'
               f'<g transform="translate({pad:.1f} {pad:.1f}) scale({s:.4f})">{tile(mark, theme[0])}</g>'
               f'<g transform="translate({pad + bh + gap - bx:.1f} {pad - by:.1f})">'
               f'<path d="{word}" fill="{word_fill}"/><path d="{line1}" fill="{name_fill}"/><path d="{line2}" fill="{name_fill}"/></g></svg>\n')
        (out / f'synapse_logo_{theme}.svg').write_text(svg)
        (ROOT / 'docs' / 'images' / f'synapse-logo-{theme}.svg').write_text(svg)
    print('written:', *sorted(p.name for p in out.glob('synapse_*.svg')))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
