"""Build the claude.ai artifact bundle into dist-artifact/ from the regular site.

The artifact host wraps the page in its own <html>/<head>/<body> skeleton, blocks service
workers and downloads, and only passes #hash links. So this script:
  * keeps only the <body> content of index.html and adds <title>, stylesheet link and the
    FABCHAIN_EMBED flag,
  * drops the ?v=N cache-busting queries (published files are addressed by plain path),
  * converts every file to pure ASCII (JS \\u escapes, CSS hex escapes, HTML entities) so the
    bundle renders correctly no matter which charset the host declares.

Usage:  python tools/build_artifact.py [share_base_url]
"""
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist-artifact'
JS_FILES = ['js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js', 'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js', 'js/icons.js', 'js/art.js', 'js/engine.js',
            'js/fx.js', 'js/meta.js', 'js/guide.js', 'js/terms.js', 'js/tour.js', 'js/learn.js', 'js/explain.js', 'js/charts.js', 'js/fab3d-inside.js', 'js/fab3d.js', 'js/ui.js']


def js_ascii(s):
    out = []
    for ch in s:
        c = ord(ch)
        if c < 128:
            out.append(ch)
        elif c <= 0xFFFF:
            out.append('\\u%04x' % c)
        else:  # astral plane: surrogate pair
            c -= 0x10000
            out.append('\\u%04x\\u%04x' % (0xD800 + (c >> 10), 0xDC00 + (c & 0x3FF)))
    return ''.join(out)


def css_ascii(s):
    return ''.join(ch if ord(ch) < 128 else '\\%06x' % ord(ch) for ch in s)


def html_ascii(s):
    return ''.join(ch if ord(ch) < 128 else '&#x%x;' % ord(ch) for ch in s)


def main():
    share_base = sys.argv[1] if len(sys.argv) > 1 else ''
    if not re.fullmatch(r'(https://[\w./-]+)?', share_base):
        sys.exit('share base must be an https URL without query or hash')

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'js').mkdir(parents=True)
    (OUT / 'css').mkdir()
    (OUT / 'data').mkdir()

    src = (ROOT / 'index.html').read_text(encoding='utf-8')
    body = re.search(r'<body>(.*)</body>', src, re.S).group(1)
    body = re.sub(r'\?v=\d+', '', body).strip()
    head = (
        '<title>FabChain</title>\n'
        '<link rel="stylesheet" href="css/style.css">\n'
        '<script>window.FABCHAIN_EMBED = true; window.FABCHAIN_SHARE_BASE = ' + repr(share_base) + ';</script>\n'
    )
    (OUT / 'artifact.html').write_text(html_ascii(head + body) + '\n', encoding='ascii')

    for rel in JS_FILES:
        (OUT / rel).write_text(js_ascii((ROOT / rel).read_text(encoding='utf-8')), encoding='ascii')
    (OUT / 'css/style.css').write_text(css_ascii((ROOT / 'css/style.css').read_text(encoding='utf-8')), encoding='ascii')
    shutil.copy(ROOT / 'data/market.json', OUT / 'data/market.json')
    print('built', OUT)


if __name__ == '__main__':
    main()
