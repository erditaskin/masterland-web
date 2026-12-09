"""Render the shared static site navigation, including the active route."""
from html import escape
from pathlib import Path
import argparse
import json
import re

ROOT = Path(__file__).resolve().parents[1] / "public"
ROUTES = [
    ("/", "Ana sayfa", "Home"),
    ("/game/", "Oyun", "Game"),
    ("/atlas/", "Atlas", "Atlas"),
    ("/patch-notes/", "Yama notları", "Patch notes"),
    ("/support/", "Destek", "Support"),
    ("/privacy/", "Gizlilik", "Privacy"),
]
FOOTER_ROUTES = [*ROUTES, ("/delete-account/", "Hesap silme", "Delete account"),
                 ("/terms/", "Kullanım koşulları", "Terms of use")]
GUIDELINES = ("/terms/#community-guidelines", "Topluluk kuralları", "Community guidelines")
ORIGIN = "https://masterland.app"
PUBLIC_ROUTES = {href for href, _, _ in FOOTER_ROUTES}


def localized(route, lang):
    return f"/tr{route}" if lang == "tr" else route


def links(routes, current, lang):
    result = []
    for href, tr, en in routes:
        active = ' aria-current="page"' if href == current else ""
        label = tr if lang == "tr" else en
        result.append(f'<a href="{localized(href, lang)}"{active}>{escape(label)}</a>')
    return "\n".join(result)


def header(current, lang):
    languages = []
    for code, label in (("tr", "Türkçe"), ("en", "English")):
        active = ' aria-current="page"' if code == lang else ""
        languages.append(
            f'<a href="{localized(current, code)}" hreflang="{code}" lang="{code}"'
            f' aria-label="{label}"{active}>{code.upper()}</a>'
        )
    switcher = "\n".join(languages)
    nav_label = "Ana menü" if lang == "tr" else "Main navigation"
    language_label = "Dil" if lang == "tr" else "Language"
    return f"""<header class="site-header">
<div class="site-header-inner">
<a class="site-brand" href="{localized("/", lang)}"><img src="/assets/icon.png?v=castle-m" width="33" height="33" alt="">Masterland</a>
<nav class="site-nav" aria-label="{nav_label}">{links([*ROUTES, GUIDELINES], current, lang)}</nav>
<div class="site-languages" role="group" aria-label="{language_label}">
{switcher}
</div>
</div>
</header>"""


def footer(current, lang):
    nav_label = "Alt menü" if lang == "tr" else "Footer navigation"
    return f"""<footer class="site-footer">
<div class="site-footer-inner">
<a class="site-brand" href="{localized("/", lang)}"><img src="/assets/icon.png?v=castle-m" width="33" height="33" alt="">Masterland</a>
<nav class="site-footer-nav" aria-label="{nav_label}">{links([*FOOTER_ROUTES, GUIDELINES], current, lang)}</nav>
<small>© 2026 Masterland</small>
</div>
</footer>"""


def render(source, route, lang):
    redesigned = 'data-site-design="masterland"' in source
    if redesigned:
        source = source.replace('href="/assets/site/atlas-baslik.css"', 'href="/assets/site/atlas-baslik.css?v=guidelines"')

        def add_guidelines(match):
            menu = match[0]
            if 'href="/terms/#community-guidelines"' in menu:
                return menu
            link = ('<a class="wood-button" href="/terms/#community-guidelines" '
                    'data-tr="Topluluk kuralları" data-en="Community guidelines">Community guidelines</a>')
            return menu.replace("</nav>", f"  {link}\n  </nav>")

        source = re.sub(r'<nav class="site-links"[^>]*>.*?</nav>', add_guidelines, source, count=1, flags=re.S)
    if route == "/terms/":
        source = re.sub(
            r'<h2 data-guidelines-language="(tr|en)"(?: id="community-guidelines")?>',
            lambda match: match[0].split(" id=")[0].rstrip(">") + (' id="community-guidelines">' if match[1] == lang else ">"),
            source,
        )
    if lang == "tr":
        def local_link(match):
            href = match[1]
            return f'href="{localized(href, lang)}{match[2] or ""}"' if href in PUBLIC_ROUTES else match[0]

        source = re.sub(r'href="(/[^"#]*)(#[^"]*)?"', local_link, source)
    source = re.sub(r'<html lang="(?:tr|en)">', f'<html lang="{lang}">', source)
    source = re.sub(
        r'(<(?:div|article|h1)\b[^>]*? data-language="(tr|en)")(?: hidden)?>',
        lambda match: match[1] + ("" if match[2] == lang else " hidden") + ">",
        source,
    )
    source = re.sub(
        r'(<[\w-]+[^<>]* data-tr="([^"]*)" data-en="([^"]*)"[^<>]*>)[^<]*',
        lambda match: match[1] + match[2 if lang == "tr" else 3], source,
    )
    source = re.sub(
        r'aria-label="[^"]*" data-label-tr="([^"]*)" data-label-en="([^"]*)"',
        lambda match: f'aria-label="{match[1 if lang == "tr" else 2]}" data-label-tr="{match[1]}" data-label-en="{match[2]}"',
        source,
    )
    if redesigned:
        def local_switch(match):
            code = match[3]
            active = ' aria-current="page"' if code == lang else ""
            return f'{match[1]}{localized(route, code)}{match[2]}{active}>'

        source = re.sub(
            r'(<a class="wood-button" href=")[^"]*("[^>]* data-site-language="(tr|en)")(?: aria-current="page")?>',
            local_switch,
            source,
        )
        source = re.sub(
            r'(title)="[^"]*" data-title-tr="([^"]*)" data-title-en="([^"]*)"',
            lambda match: f'{match[1]}="{match[2 if lang == "tr" else 3]}" data-title-tr="{match[2]}" data-title-en="{match[3]}"',
            source,
        )
        source = re.sub(
            r'(alt)="[^"]*" data-alt-tr="([^"]*)" data-alt-en="([^"]*)"',
            lambda match: f'{match[1]}="{match[2 if lang == "tr" else 3]}" data-alt-tr="{match[2]}" data-alt-en="{match[3]}"',
            source,
        )
    description = re.search(r'(<meta name="description" content=")[^"]*" data-content-tr="([^"]*)" data-content-en="([^"]*)">', source)
    title = re.search(r'<title[^>]*>([^<]*)</title>', source)[1]
    summary = description[2 if lang == "tr" else 3]
    source = source.replace(description[0], f'{description[1]}{summary}" data-content-tr="{description[2]}" data-content-en="{description[3]}">')
    url = ORIGIN + localized(route, lang)
    source = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda match: match[1] + url, source)
    for property_name, value in {"url": url, "title": title, "description": summary, "locale": "tr_TR" if lang == "tr" else "en_US"}.items():
        source = re.sub(rf'<meta property="og:{property_name}"[^>]*>\n?', "", source)
        source = source.replace("</head>", f'<meta property="og:{property_name}" content="{value}">\n</head>')
    source = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?', "", source)
    for code in ("en", "tr", "x-default"):
        source = source.replace("</head>", f'<link rel="alternate" hreflang="{code}" href="{ORIGIN}{localized(route, code)}">\n</head>')

    if route == "/":
        source = re.sub(r'<script type="application/ld\+json" id="game-schema">.*?</script>\n?', "", source, flags=re.S)
        game = {
            "@context": "https://schema.org",
            "@type": "VideoGame",
            "@id": f"{ORIGIN}/#game",
            "name": "Masterland",
            "url": url,
            "description": summary,
            "image": f"{ORIGIN}/assets/site/ana-sayfa-kapak.jpg" if redesigned else f"{ORIGIN}/assets/game/castle-splash.jpg",
            "genre": ["Birleştirme", "Bulmaca"] if lang == "tr" else ["Merge", "Puzzle"],
            "gamePlatform": "iOS",
            "inLanguage": ["tr", "en"],
            "sameAs": "https://apps.apple.com/app/id6835346739",
        }
        schema = json.dumps(game, ensure_ascii=False).replace("<", r"\u003c")
        source = source.replace("</head>", f'<script type="application/ld+json" id="game-schema">{schema}</script>\n</head>')

    if redesigned:
        return source

    regions = [("header", header(route, lang))]
    if route != "/atlas/":
        regions.append(("footer", footer(route, lang)))
    for region, block in regions:
        start, end = f"<!-- site:{region} -->", f"<!-- /site:{region} -->"
        source, count = re.subn(f"{start}.*?{end}", lambda _: f"{start}\n{block}\n{end}", source, flags=re.S)
        if count != 1:
            raise ValueError(f"{route} needs one pair of {region} markers")
    return source


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    stale = []

    def update(path, content):
        if path.exists() and path.read_text() == content:
            return
        if args.check:
            stale.append(str(path.relative_to(ROOT)))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content)

    urls = []
    for route, _, _ in FOOTER_ROUTES:
        source = (ROOT / route.lstrip("/") / "index.html").read_text()
        for lang in ("en", "tr"):
            path = localized(route, lang)
            update(ROOT / path.lstrip("/") / "index.html", render(source, route, lang))
            urls.append(f"  <url><loc>{ORIGIN}{path}</loc></url>")
    update(ROOT / "sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + "\n".join(urls) + "\n</urlset>\n")
    if stale:
        raise SystemExit("Outdated generated files: " + ", ".join(stale))


if __name__ == "__main__":
    main()
