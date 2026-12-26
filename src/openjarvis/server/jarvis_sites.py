"""Produce multi-page sites from inert, validated design data."""

from __future__ import annotations

import asyncio
import base64
import html
import io
import json
import re
import secrets
import time
import zipfile

from fastapi import HTTPException

from openjarvis.server.jarvis_queue import root

VIEWER = "https://jarvis-website-studio.sapphirebat128.chatgpt.site"
# Public Pexels photo IDs, grouped by subject. User photos take priority.
PHOTOS = {
    "golf": [
        5644647,
        6572962,
        114972,
        1409004,
        15376280,
        41708339,
        17769342,
        35320701,
        32031154,
    ],
    "botanical": [
        9707245,
        9707260,
        9707240,
        9707258,
        37484231,
        4505144,
        35655272,
        9707464,
        35920772,
    ],
    "coffee": [
        30707443,
        31523243,
        36851768,
        31360955,
        31771906,
        36643338,
        27405284,
        2159093,
        34676617,
    ],
    "dining": [
        35176581,
        4237243,
        6223235,
        37305714,
        6223226,
        37274226,
        29039082,
        36752249,
        36430310,
    ],
    "fitness": [
        6740821,
        16513604,
        10483707,
        6740822,
        19025674,
        31015145,
        4959808,
        37887283,
        15713034,
    ],
    "homes": [
        7031618,
        27822509,
        34188579,
        40808233,
        28652349,
        27165068,
        34277650,
        8082314,
        34277690,
    ],
    "tech": [
        6044929,
        35697247,
        18293808,
        29238152,
        34804016,
        4506938,
        4070215,
        6279965,
        36781594,
    ],
    "learning": [
        5905437,
        6281016,
        5905435,
        6283211,
        16504588,
        8423073,
        6958531,
        9490246,
        8617945,
    ],
    "apparel": [
        13532889,
        5698856,
        12299947,
        8311879,
        4940756,
        3735633,
        8306359,
        5531540,
        8306370,
    ],
    "outdoors": [
        33021053,
        35433112,
        34380999,
        31443779,
        2405100,
        35746721,
        35579727,
        35579725,
        28848520,
    ],
    "travel": [
        5007465,
        12004337,
        14013221,
        14013215,
        18262639,
        36569679,
        27099924,
        8356092,
        14013191,
    ],
    "salon": [
        5584458,
        12464847,
        12464845,
        7447152,
        19664876,
        1319458,
        4969866,
        7697280,
        5568409,
    ],
    "auto": [
        14231669,
        4876643,
        4876641,
        4876648,
        6873174,
        28467938,
        14231683,
        4876652,
        6872173,
    ],
    "landscape": [
        4162011,
        6728933,
        5163424,
        28180214,
        12087398,
        15252153,
        6728926,
        14505857,
        13630739,
    ],
    "cleaning": [
        3616746,
        4792773,
        12167648,
        12585524,
        9462141,
        9462149,
        3616735,
        9462132,
        9462148,
    ],
    "dogs": [
        8498857,
        8498547,
        19145877,
        6131159,
        19145874,
        6816846,
        3361739,
        19145888,
        14321891,
    ],
    "studio": [
        26292002,
        37180032,
        37952639,
        34516682,
        8852716,
        34560601,
        17368557,
        24017791,
        26292001,
    ],
    "bakery": [
        18058319,
        36342088,
        37020184,
        7140434,
        15115648,
        19288569,
        29850845,
        30359495,
        30176147,
    ],
    "design": [
        12277202,
        12277214,
        38899466,
        12277015,
        17840537,
        6615806,
        11142103,
        8490259,
        29078961,
    ],
    "music": [
        7586656,
        39726646,
        10933702,
        37355068,
        37237136,
        16725687,
        37033702,
        31575853,
        8132785,
    ],
    "wellness": [
        35884502,
        208504,
        34478574,
        7432859,
        6724414,
        35884499,
        8789623,
        34479205,
        6724588,
    ],
    "florist": [
        37309568,
        5250208,
        16625671,
        4612210,
        20375409,
        6913160,
        4022210,
        19053142,
        17109159,
    ],
    "creative": [
        36303995,
        30676752,
        31711603,
        32065175,
        29960800,
        14225926,
        14919112,
        29860370,
        33706969,
    ],
    "sports": [
        35160371,
        30585331,
        30956958,
        3794764,
        9468611,
        16146912,
        11644798,
        13770551,
        38185214,
    ],
    "construction": [
        8830265,
        8961526,
        8829878,
        8830259,
        8830257,
        8817847,
        16368372,
        8829875,
        5493656,
    ],
    "dental": [
        6812476,
        3845730,
        31786502,
        15771806,
        15771812,
        13207321,
        6812548,
        30265740,
        3881237,
    ],
    "shoes": [
        6050915,
        8858124,
        1580267,
        8473482,
        6726159,
        18946640,
        6050921,
        5310888,
        36429576,
    ],
    "jewelry": [
        32797482,
        6438667,
        30541188,
        17368715,
        9838994,
        29502924,
        29193424,
        12194374,
        19647003,
    ],
    "wedding": [
        19894373,
        35985217,
        19408255,
        16120212,
        19869791,
        35985206,
        16120237,
        38102497,
        7938122,
    ],
    "events": [
        2263435,
        3727148,
        35593189,
        34766196,
        1179581,
        154147,
        13073249,
        1692695,
        20407014,
    ],
    "boats": [
        13675814,
        13763511,
        12026506,
        20478203,
        3067516,
        3098874,
        6525507,
        15698527,
        6750217,
    ],
    "science": [
        19601165,
        7233250,
        5217227,
        17662493,
        26384108,
        17981965,
        7649105,
        17662489,
        17505899,
    ],
    "food": [
        7140335,
        8755075,
        5639356,
        38647388,
        9465995,
        18063425,
        31300955,
        15175586,
        5566616,
    ],
    "beauty": [
        29044029,
        31251033,
        29675497,
        34939747,
        10822130,
        10825668,
        6958428,
        4119559,
        33538456,
    ],
    "garden": [
        29465508,
        12215558,
        4894631,
        6231826,
        10972834,
        8543400,
        8543137,
        6231868,
        24709307,
    ],
    "office": [
        7710083,
        4344116,
        8134161,
        8068833,
        8837557,
        7993954,
        8518660,
        36733363,
        7989132,
    ],
    "cycling": [
        17699258,
        9899555,
        19704539,
        16135515,
        12795694,
        8471258,
        16650751,
        5312233,
        8317874,
    ],
    "kids": [
        6942657,
        10498532,
        6941080,
        8535626,
        8435761,
        27661880,
        7869784,
        5789780,
        7869798,
    ],
    "games": [
        12877814,
        9072313,
        9072378,
        37878824,
        7858745,
        17784701,
        3722752,
        12380741,
        37607989,
    ],
    "arts": [
        37827254,
        37827261,
        33912318,
        32212371,
        37827259,
        37042744,
        7221116,
        15440780,
        37827323,
    ],
}
THEMES = ("editorial", "cover", "showcase", "lookbook", "index")
FONTS = {
    "serif": "Georgia,'Times New Roman',serif",
    "modern": "system-ui,sans-serif",
    "bold": "Impact,'Arial Narrow',system-ui,sans-serif",
    "mono": "ui-monospace,monospace",
}
PAGES = ("index", "collection", "pricing", "story", "faq")
CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data: https://images.pexels.com; base-uri 'none'; form-action 'none'"
DAY = 86400


def clean(s, n=500):
    return s.strip()[:n] if isinstance(s, str) else ""


def escape(s, n=500):
    return html.escape(clean(s, n), quote=True)


def color(s, fallback):
    return s if isinstance(s, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", s) else fallback


def ink(bg):
    rgb = [int(bg[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    y = sum(
        w * (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
        for w, v in zip((0.2126, 0.7152, 0.0722), rgb)
    )
    return "#101414" if y > 0.195 else "#ffffff"


def user_photos(values):
    if not isinstance(values, list) or len(values) > 5:
        raise HTTPException(400, "Choose up to five photos")
    files = []
    for s in values:
        try:
            data = base64.b64decode(s, validate=True) if isinstance(s, str) else b""
        except ValueError:
            data = b""
        if not (
            len(data) <= 550000
            and data.startswith(b"\xff\xd8\xff")
            and data.endswith(b"\xff\xd9")
        ):
            raise HTTPException(400, "One of your photos could not be read")
        files.append("data:image/jpeg;base64," + s)
    return files


def choose_images(spec, photos):
    categories = [spec.get("subject"), spec.get("secondary")]
    ids = []
    for k in categories:
        if isinstance(k, str) and k in PHOTOS:
            options = list(PHOTOS[k])
            secrets.SystemRandom().shuffle(options)
            ids.extend(
                options[:4] if k == categories[0] and k != categories[1] else options
            )
    if not ids:
        ids = PHOTOS["creative"]
    urls = [
        f"https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&w=1500&q=82"
        for i in dict.fromkeys(ids)
    ]
    return photos + urls


def prompt(theme):
    return f"""Design a bespoke complete multi-page business website for the visitor described in this brief. Respond with only a JSON object. Use the brief's language. Do not include code, links, instructions, personal profile information, made-up endorsements, awards, credentials or false claims. Do not depict nudity or sexualized subjects. Keep it suitable for teens. Never assist restricted activities. Do not invent contact details. No simulated booking or transactional promises. Include all supplied prices, units, names and concrete details accurately. Where prices are missing propose realistic illustrative prices, mark each sample=true. Use business-specific terminology and concise original copy. Avoid generic superlatives and vague marketing copy.
Fields:
name, headline (a short distinctive 3-8 word hero), tagline (one sentence), eyebrow (short specific descriptor), cta (links to collection), subject, secondary (select two relevant image topics from {", ".join(PHOTOS)}, use same if best), background and accent (six-digit hex), font (serif,modern,mono,bold), layout (editorial for a refined split spread, cover for cinematic full-bleed, showcase for shop or product focus, lookbook for a photographic grid, index for a typographic service menu). Prefer {theme} for variety if suitable, respect requested style.
collection (short label such as Lessons, Services, Menu or Shop), pricing (short navigation label), storyLabel (short navigation label), storyTitle, story (specific paragraph), intro (customer guidance), offerings (array of 3-6 distinct services or products, each with name, description, detailed inclusions as a string called detail, price as a formatted string, sample as boolean), faq (array of 3-5 useful question and answer objects using q and a), email (only when explicitly given).
The first service and story appear on Home. Match the individual site to this brief. Do not repeat the same copy across sections."""


def validate(spec, brief, theme, photos):
    if not isinstance(spec, dict):
        raise ValueError()
    required = ["name", "headline", "tagline", "story", "offerings", "faq"]
    if any(not spec.get(k) for k in required) or any(
        not clean(spec[k]) for k in required[:4]
    ):
        raise ValueError()
    for key, fields in [
        ("offerings", ("name", "price", "description")),
        ("faq", ("q", "a")),
    ]:
        if not isinstance(spec[key], list):
            raise ValueError()
        spec[key] = [
            d
            for d in spec[key][:6]
            if isinstance(d, dict) and all(clean(d.get(k)) for k in fields)
        ]
        if len(spec[key]) < 2:
            raise ValueError()
    for offer in spec["offerings"]:
        amount = re.search(r"\d+(?:[.,]\d+)*", offer["price"])
        offer["sample"] = (
            offer.get("sample") is not False
            or not amount
            or not re.search(r"(?<!\d)" + re.escape(amount.group()) + r"(?!\d)", brief)
        )
    addr = clean(spec.get("email"), 120)
    spec["email"] = (
        addr
        if addr in brief and re.fullmatch(r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}", addr)
        else ""
    )
    spec["layout"] = spec.get("layout") if spec.get("layout") in THEMES else theme
    spec["images"] = choose_images(spec, photos)
    return spec


def store(spec, token):
    path = root() / "previews"
    path.mkdir(exist_ok=True)
    old = sorted(path.glob("*.json"), key=lambda p: p.stat().st_mtime)
    for p in old:
        if p.stat().st_mtime < time.time() - DAY or p in old[:-23]:
            p.unlink(missing_ok=True)
    dest = path / (token + ".json")
    temp = dest.with_suffix(".tmp")
    temp.write_text(json.dumps(spec), encoding="utf8")
    temp.replace(dest)


def load(token):
    if not isinstance(token, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{32}", token):
        raise HTTPException(404, "Preview not found")
    p = root() / "previews" / (token + ".json")
    try:
        if p.stat().st_mtime > time.time() - DAY:
            return json.loads(p.read_text(encoding="utf8"))
        p.unlink(missing_ok=True)
    except FileNotFoundError:
        pass
    raise HTTPException(404, "Preview expired. Build a fresh copy in Jarvis.")


_last_theme = None


async def build_site(brief, photos=None):
    from openjarvis.server.jarvis_v4 import reason

    global _last_theme
    if not isinstance(brief, str) or not 1 <= len(brief.strip()) <= 3000:
        raise HTTPException(400, "Describe the website in 1–3000 characters")
    images = user_photos([] if photos is None else photos)
    theme = secrets.choice([t for t in THEMES if t != _last_theme])
    raw = await reason(brief, prompt(theme), tokens=5200, website=True)
    try:
        spec = validate(
            json.loads(raw[raw.index("{") : raw.rindex("}") + 1]), brief, theme, images
        )
    except (ValueError, TypeError, KeyError, IndexError):
        raise HTTPException(
            502,
            "The design was incomplete. Try rebuilding with the business name and services.",
        ) from None
    if spec["layout"] == _last_theme and not any(k in brief.lower() for k in THEMES):
        spec["layout"] = theme
    _last_theme = spec["layout"]
    token = secrets.token_urlsafe(24)
    await asyncio.to_thread(store, spec, token)
    local = "/dashboard/jarvis/preview/" + token
    return {
        "status": "preview_ready",
        "preview": VIEWER + "/p/" + token + "/index.html",
        "local": local + "/index.html",
        "download": local + "?download=1",
        "note": "Five pages ready. Private previews last 24 hours or until replaced by 24 newer designs. Save the ZIP to keep a copy.",
    }


def archive(spec):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for page in PAGES:
            z.writestr(page + ".html", render(spec, page))
    return out.getvalue()


STYLE = """*{box-sizing:border-box}body{margin:0;overflow-x:clip;background:var(--bg);color:var(--ink);font:16px/1.58 system-ui,sans-serif;overflow-wrap:anywhere}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:.25em}
header,footer,main{width:min(90%,1400px);margin:auto}header,footer,nav,.row,.split,.brand,.tags{display:flex;align-items:center;gap:1.5rem;flex-wrap:wrap}
header,footer,.row{justify-content:space-between}header,footer{padding:1.5rem 0}footer{border-top:1px solid var(--edge);margin-top:6rem}
.brand{font:700 1.5rem/1 var(--face);letter-spacing:-.045em;gap:.65rem}
.mark{width:1em;aspect-ratio:1;display:inline-block;background:var(--accent);border-radius:50% 50% 50% 0;transform:rotate(-30deg);border:1px solid var(--edge)}
nav{font-size:.94rem;font-weight:500}nav [aria-current]{border-bottom:2px solid currentColor}
h1,h2,h3,p{margin:0}h1,h2,h3{font-family:var(--face);line-height:1.03;letter-spacing:-.045em;text-wrap:balance}
h1{font-size:clamp(3.25rem,6.6vw,7.2rem);font-weight:var(--weight)}h2{font-size:clamp(2.2rem,4.7vw,5rem);font-weight:var(--weight)}
h3{font-size:clamp(1.45rem,2.1vw,2.35rem);font-weight:var(--weight)}p{max-width:55ch;line-height:1.65}
.kicker,small{display:block;font:650 .79rem/1.5 system-ui;letter-spacing:.13em;text-transform:uppercase}
.btn{display:inline-block;padding:.95rem 1.45rem;background:var(--accent);color:var(--contrast);border-radius:var(--radius);font-weight:650}
.stack>*+*{margin-top:1.3rem}.stack>p{font-size:clamp(1.05rem,1.45vw,1.25rem)}
.hero,.story,.feature,.tile,.pair{display:grid;grid-template-columns:1fr 1fr;gap:5vw;align-items:center}
figure{margin:0;position:relative;overflow:hidden;background:var(--edge);height:100%;min-width:0;border-radius:var(--radius)}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .65s ease}
.tiles a:hover img{transform:scale(1.045)}.hero{min-height:min(70vh,820px);margin-top:1rem}.hero>figure{min-height:31rem}
.hero .stack{padding:3rem 0}.story,.feature,.block,.heading{margin-top:clamp(3rem,7vw,7rem)}
.heading{margin-bottom:3rem}.story>figure,.feature>figure{min-height:clamp(20rem,35vw,36rem)}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5vw;margin-top:2.2rem}
.tiles figure{aspect-ratio:1.12;height:auto;margin-bottom:1.3rem}.tiles p{margin:.65rem 0}
.price{font-weight:650;font-size:1.12rem}.sample{font-size:.84rem;font-weight:400;letter-spacing:0}
.listing{padding:2rem 0;border-top:1px solid var(--edge);display:grid;grid-template-columns:1fr 1.4fr auto;align-items:start;gap:2rem}
article[id]{scroll-margin-top:1rem}details{border-block-start:1px solid var(--edge);padding:1.65rem 0}
summary{cursor:pointer;font-size:1.2rem;font-weight:600}details p{margin-top:1rem}
.cover .hero{display:flex;align-items:end;position:relative;isolation:isolate;color:white;min-height:78vh;width:100vw;margin:0 calc(50% - 50vw);padding:5vw}
.cover .hero>figure,.cover .hero:before{position:absolute;inset:0;z-index:-2;border-radius:0;min-height:0}
.cover .hero:before{content:"";background:linear-gradient(15deg,#070e10ed,#09182014);z-index:-1}
.cover .hero .stack{max-width:56rem;padding:1.5rem 0}.cover h1{font-size:clamp(3.3rem,8.5vw,9rem)}
.editorial .hero>figure{border-radius:46% 46% 0 0}.editorial .tiles article:nth-child(2){margin-top:4rem}
.showcase .hero{padding:clamp(1.2rem,4vw,4.5rem);background:var(--accent);color:var(--contrast);border-radius:1.4rem}
.showcase .hero .btn{background:var(--contrast);color:var(--accent)}.showcase .hero>figure{order:-1;min-height:25rem}
.showcase .tiles figure{aspect-ratio:1}.index header{border-bottom:2px solid}.index .hero{display:block}
.index .hero .stack{display:grid;grid-template-columns:1.4fr 1fr;column-gap:5vw;align-items:center}
.index h1{grid-column:1;grid-row:2/4}.index .hero .btn{justify-self:start}.index .hero>figure{height:42vh;min-height:17rem}
.lookbook .hero{display:block;text-align:center}.lookbook .hero p{margin-inline:auto}
.lookbook .pair{grid-template-columns:1.4fr 1fr;gap:1rem;height:53vh}.lookbook .pair figure:first-child{border-radius:40vw 0 0 40vw}
.lookbook .tiles{grid-template-columns:repeat(2,1fr)}.lookbook .tiles figure{aspect-ratio:1.5}
@media(max-width:760px){header,footer{gap:1rem}nav{gap:.95rem;font-size:.88rem}
.hero,.story,.feature,.tile,.tiles,.lookbook .tiles,.listing{grid-template-columns:1fr;gap:1.6rem}
.listing{gap:.8rem}.hero{min-height:0}.hero .stack,.index .hero .stack{display:block;padding:1.8rem 0}
.hero>figure,.showcase .hero>figure{min-height:21rem}.showcase .hero>figure{order:1}.lookbook .pair{height:35vh}
.editorial .tiles article:nth-child(2){margin:0}.tiles article+article{padding-top:1rem}.row{gap:.9rem}
.feature>.stack{order:1}.cover .hero{min-height:72svh}.cover .hero>figure{min-height:0}
footer{margin-top:3rem}.brand{font-size:1.4rem}.stack>*+*{margin-top:1rem}}
@media(prefers-reduced-motion:reduce){img{transition:none!important}}"""


def render(spec, page):
    if page not in PAGES:
        raise HTTPException(404, "Page not found")

    def field(k, default="", n=180):
        return escape(spec.get(k), n) or default

    name = field("name", "Studio", 80)
    labels = dict(
        zip(
            PAGES,
            [
                "Home",
                field("collection", "Services", 24),
                field("pricing", "Pricing", 24),
                field("storyLabel", "Our story", 24),
                "FAQ",
            ],
        )
    )
    layout = spec["layout"]
    offers = spec["offerings"]
    photos = spec["images"]
    bg = color(spec.get("background"), "#f8faf4")
    accent = color(spec.get("accent"), "#aaf17c")
    if accent == bg:
        accent = ink(bg)
    face = FONTS.get(clean(spec.get("font")), FONTS["modern"])
    radius = {
        "editorial": "0",
        "showcase": "1.15rem",
        "cover": ".2rem",
        "lookbook": "1rem",
        "index": "0",
    }[layout]
    weight = 400 if face == FONTS["serif"] else 750
    tokens = f":root{{--bg:{bg};--ink:{ink(bg)};--edge:{ink(bg)}33;--accent:{accent};--contrast:{ink(accent)};--face:{face};--weight:{weight};--radius:{radius}}}"

    def photo(n, priority=False):
        src = html.escape(photos[n % len(photos)], quote=True)
        load = 'fetchpriority="high"' if priority else 'loading="lazy"'
        return f'<figure><img alt="" {load} referrerpolicy="no-referrer" src="{src}"></figure>'

    def button(link, txt):
        return f'<a class="btn" href="{link}">{txt}</a>'

    def price(item):
        label = ' <span class="sample">· sample</span>' if item["sample"] else ""
        return f'<span class="price">{escape(item["price"], 80)}{label}</span>'

    def text_block(tag, title, txt, link="", level="h2"):
        return f'<div class="stack"><span class="kicker">{tag}</span><{level}>{title}</{level}><p>{txt}</p>{link}</div>'

    def intro(title, subtitle):
        return (
            '<section class="heading">'
            + text_block(name, title, subtitle, level="h1")
            + "</section>"
        )

    def menu(key, label):
        current = ' aria-current="page"' if page == key else ""
        return f'<a href="{key}.html"{current}>{label}</a>'

    def cards():
        tiles = []
        for i, o in enumerate(offers[: 4 if layout == "lookbook" else 3]):
            tiles.append(
                f'<article><a href="collection.html#item{i}">{photo(i + 1)}<h3>{escape(o["name"], 90)}</h3></a><p>{escape(o["description"])}</p>{price(o)}</article>'
            )
        return '<div class="tiles">' + "".join(tiles) + "</div>"

    def prices():
        return "".join(
            f'<article class="listing"><h3><a href="collection.html#item{i}">{escape(o["name"], 90)}</a></h3><p>{escape(o["detail"] if o.get("detail") else o.get("description"))}</p>{price(o)}</article>'
            for i, o in enumerate(offers)
        )

    def block(label, link, content):
        return f'<section class="block"><div class="row"><h2>{label}</h2>{link}</div>{content}</section>'

    def questions():
        return "".join(
            f"<details><summary>{escape(q['q'], 180)}</summary><p>{escape(q['a'])}</p></details>"
            for q in spec["faq"]
        )

    brand = f'<a class="brand" href="index.html"><span class="mark"></span>{name}</a>'
    nav = "<nav>" + "".join(menu(k, v) for k, v in labels.items()) + "</nav>"
    contact = button("mailto:" + spec["email"], "Get in touch") if spec["email"] else ""
    more = button("collection.html", field("cta", "Browse " + labels["collection"], 44))
    compare = button("pricing.html", labels["pricing"])
    story = text_block(
        labels["story"],
        field("storyTitle", name),
        field("story", "", 950),
        contact or more,
        level="h1" if page == "story" else "h2",
    )
    about = '<section class="story">' + photo(4) + story + "</section>"
    if page == "index":
        art = photo(0, True)
        if layout == "lookbook":
            art = '<div class="pair">' + art + photo(2) + "</div>"
        hero = text_block(
            field("eyebrow", name, 70),
            field("headline", name, 95),
            field("tagline", "", 260),
            more,
            "h1",
        )
        body = f'<section class="hero">{hero}{art}</section>'
        if layout == "index":
            body += block(labels["pricing"], more, "<br>" + prices()) + about
        elif layout == "editorial":
            body += about + block(labels["collection"], compare, cards())
        elif layout == "lookbook":
            body += block(labels["collection"], compare, cards()) + block(
                "Questions", menu("faq", "All questions"), questions()
            )
        else:
            body += block(labels["collection"], compare, cards()) + about
    elif page == "collection":
        body = intro(labels[page], field("intro", n=400))
        for i, o in enumerate(offers):
            info = text_block(
                price(o),
                escape(o["name"], 90),
                escape(o["description"]),
                f"<p>{escape(o.get('detail'))}</p>" + (contact or compare),
            )
            art = photo(i + 1, i == 0)
            body += (
                f'<article class="feature" id="item{i}">'
                + (info + art if i % 2 else art + info)
                + "</article>"
            )
    elif page == "pricing":
        samples = any(o["sample"] for o in offers)
        body = (
            intro(
                labels[page],
                "Prices marked sample are illustrative estimates."
                if samples
                else field("intro", n=400),
            )
            + prices()
            + (contact or more)
        )
    elif page == "story":
        body = about + block(labels["collection"], compare, cards())
    else:
        body = (
            intro("Frequently asked questions", field("eyebrow"))
            + questions()
            + (contact or more)
        )
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="{CSP}"><title>{name} · {labels[page]}</title><style>{tokens}{STYLE}</style></head><body class="{layout}"><header>{brand}{nav}</header><main>{body}</main><footer>{brand}{contact}{nav}</footer></body></html>"""


def recent():
    path = root() / "previews"
    if not path.exists():
        return []
    records = []
    for file in path.glob("*.json"):
        try:
            expiry = file.stat().st_mtime + DAY
            if expiry <= time.time():
                file.unlink(missing_ok=True)
                continue
            token = file.stem
            spec = load(token)
            local = "/dashboard/jarvis/preview/" + token
            records.append(
                {
                    "title": clean(spec.get("name"), 80),
                    "expiry": expiry,
                    "preview": VIEWER + "/p/" + token + "/index.html",
                    "local": local + "/index.html",
                    "download": local + "?download=1",
                }
            )
        except (OSError, ValueError, HTTPException):
            continue
    return sorted(records, key=lambda r: -r["expiry"])
