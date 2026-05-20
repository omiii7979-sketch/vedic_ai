from fastapi import FastAPI   #type:ignore
from pydantic import BaseModel #type:ignore
from typing import List, Optional, Dict, Any
import cloudinary #type:ignore
import cloudinary.uploader #type:ignore
from PIL import Image, ImageDraw, ImageFont #type:ignore
import io #type:ignore
import os #type:ignore
import asyncio
import time
import yaml #type:ignore
from pathlib import Path

from dotenv import load_dotenv #type:ignore

load_dotenv()

# Cloudinary config
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
)

app = FastAPI()


# =============================================================================
# Load chart rules config at startup.
# All rules — sign maps, planet abbreviations, display flags, colors, markers —
# live in chart_rules/chart_rules.yaml. Edit that file (not this one) to change
# chart behavior. See chart_rules/*.md for the research behind each rule.
# =============================================================================

_RULES_PATH = Path(__file__).parent / "chart_rules" / "chart_rules.yaml"

with open(_RULES_PATH, "r") as f:
    CONFIG = yaml.safe_load(f)

# Derived lookups built from CONFIG
_SIGNS = CONFIG["signs"]
SIGN_NAMES_EN     = _SIGNS["order"]            # ["Aries", ..., "Pisces"]
SIGN_NAMES_VEDIC  = _SIGNS["vedic_names"]      # ["Mesh", ..., "Meen"]
SIGN_SHORT_CODES  = _SIGNS["short_codes"]      # ["Ari", ..., "Pis"]

# short code "Ari" → index 0; full name "Aries" → 0; vedic "Mesh" → 0
SIGN_INDEX = {}
for i, code in enumerate(SIGN_SHORT_CODES):
    SIGN_INDEX[code] = i
    SIGN_INDEX[SIGN_NAMES_EN[i]] = i
    SIGN_INDEX[SIGN_NAMES_VEDIC[i]] = i

PLANET_SHORT = CONFIG["planets"]["abbreviations"]
RETRO_MARKER = CONFIG["display"]["markers"]["retrograde"]
ALWAYS_RETROGRADE = set(CONFIG["planets"]["retrograde"]["always"])

COLORS = CONFIG["display"]["colors"]
FONT_SCALES = CONFIG["display"]["fonts"]
SHOW_HOUSE_NUMBER = CONFIG["display"]["show_house_number"]
SHOW_RASHI_NAME   = CONFIG["display"]["show_rashi_name"]
SHOW_RASHI_NUMBER = CONFIG["display"].get("show_rashi_number", False)
NUMBER_MODE       = CONFIG["display"].get("number_mode", "house_number")
NUMBER_PLACEMENT  = CONFIG["display"].get("number_placement", "centroid")
HEADER_SHOW       = CONFIG["display"]["header"]["show"]
TITLE_FORMAT      = CONFIG["display"]["header"]["title_format"]
SUBTITLE_FORMAT   = CONFIG["display"]["header"]["subtitle_format"]

# Geometric house positions stay in code — tied to the drawing logic.
# Each (x, y) is the centroid of the house region; offset is added at draw time.
# PLANETS render at these positions (single column or 2-col grid).
HOUSE_POSITIONS = {
    1:  (250, 130),   # TOP inner kite
    2:  (130, 50),    # NW upper outer (top-left near house 1)
    3:  (50,  130),   # NW lower outer
    4:  (130, 250),   # LEFT inner kite
    5:  (50,  370),   # SW upper outer
    6:  (130, 450),   # SW lower outer (bottom-left near house 7)
    7:  (250, 370),   # BOTTOM inner kite
    8:  (370, 450),   # SE lower outer (bottom-right near house 7)
    9:  (450, 370),   # SE upper outer
    10: (370, 250),   # RIGHT inner kite
    11: (450, 130),   # NE lower outer
    12: (370, 50),    # NE upper outer (top-right near house 1)
}

# Inner-vertex positions for rashi-number labels.
# Each position = midpoint between cell centroid and the cell's "inner vertex"
# (chart center for inner kites; inner diamond vertex for outer triangles).
# This makes numbers cluster toward chart center, matching JHora / astrologer convention.
NUMBER_VERTEX_POSITIONS = {
    1:  (250, 190),   # below "As", in top kite
    2:  (130, 90),    # top-left small triangle, near inner vertex
    3:  (90,  130),   # NW outer, near inner vertex
    4:  (190, 250),   # left inner kite, toward center
    5:  (90,  370),   # SW upper outer, near inner vertex
    6:  (130, 410),   # SW lower outer, near inner vertex
    7:  (250, 310),   # bottom inner kite, toward center (above "Ma")
    8:  (370, 410),   # SE lower outer, near inner vertex
    9:  (410, 370),   # SE upper outer, near inner vertex
    10: (310, 250),   # right inner kite, toward center
    11: (410, 130),   # NE outer, near inner vertex
    12: (370, 90),    # NE upper small triangle, near inner vertex
}


# =============================================================================
# Font loading — TrueType with multi-path fallback for production safety.
# =============================================================================

_FONT_REGULAR_PATHS = [
    os.path.join(os.path.dirname(__file__), "fonts", "DejaVuSans.ttf"),
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
]

_FONT_BOLD_PATHS = [
    os.path.join(os.path.dirname(__file__), "fonts", "DejaVuSans-Bold.ttf"),
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
]


def load_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    paths = _FONT_BOLD_PATHS if bold else _FONT_REGULAR_PATHS
    for p in paths:
        try:
            return ImageFont.truetype(p, size)
        except (OSError, IOError):
            continue
    return ImageFont.load_default()


# =============================================================================
# North Indian chart drawing.
# Placement rule: rashi-based (Whole Sign) — planet goes in the house whose
# rashi equals the planet's rashi. Retrograde is marked with config marker
# (default "*") only when position dict explicitly includes retrograde=true,
# OR planet is in the "always retrograde" list (Rahu, Ketu).
# =============================================================================

def draw_north_indian_chart(
    chart_code: str,
    chart_name: str,
    chart_purpose: str,
    positions: List[Dict],
    size: int = 500,
) -> bytes:

    img = Image.new("RGB", (size, size + 60), color=COLORS["background"])
    draw = ImageDraw.Draw(img)

    # Fonts scaled to chart size
    font_title  = load_font(int(size * FONT_SCALES["title_scale"]),    bold=True)
    font_sub    = load_font(int(size * FONT_SCALES["subtitle_scale"]))
    font_house  = load_font(int(size * FONT_SCALES["house_scale"]),    bold=True)
    font_rashi  = load_font(int(size * FONT_SCALES["rashi_scale"]),    bold=True)
    font_planet = load_font(int(size * FONT_SCALES["planet_scale"]),   bold=True)

    offset = 55 if HEADER_SHOW else 10

    # ── HEADER ──────────────────────────────────────────────
    if HEADER_SHOW:
        draw.rectangle([0, 0, size, 55], fill=COLORS["header_bg"])
        draw.line([(0, 55), (size, 55)], fill=COLORS["lines"], width=2)
        title = TITLE_FORMAT.format(
            chart_code=chart_code, chart_name=chart_name,
        )
        subtitle = SUBTITLE_FORMAT.format(chart_purpose=chart_purpose)
        draw.text((size // 2, 18), title,
                  fill=COLORS["rashi_text"], anchor="mm", font=font_title)
        draw.text((size // 2, 42), subtitle,
                  fill=COLORS["rashi_text"], anchor="mm", font=font_sub)

    # ── OUTER BORDER ────────────────────────────────────────
    draw.rectangle(
        [10, offset + 10, size - 10, size + offset - 10],
        outline=COLORS["lines"], width=2,
    )

    cx = size // 2
    cy = offset + size // 2

    # Inner diamond (connects midpoints of outer square)
    draw.polygon([
        (cx, offset + 10),                # N
        (10, cy),                         # W
        (cx, size + offset - 10),         # S
        (size - 10, cy),                  # E
    ], outline=COLORS["lines"], width=2)

    # Two corner-to-corner diagonals — divide each corner into 2 triangular
    # houses and form an X inside the diamond → 12 regions total.
    top_left     = (10, offset + 10)
    top_right    = (size - 10, offset + 10)
    bottom_left  = (10, size + offset - 10)
    bottom_right = (size - 10, size + offset - 10)
    draw.line([top_left, bottom_right],  fill=COLORS["lines"], width=2)
    draw.line([top_right, bottom_left],  fill=COLORS["lines"], width=2)

    # ── ASCENDANT ───────────────────────────────────────────
    asc_sign_raw = "Ari"
    for p in positions:
        if p.get("planet") == "Ascendant":
            asc_sign_raw = p.get("sign", "Ari")
            break

    asc_idx = SIGN_INDEX.get(asc_sign_raw, 0)

    # House → rashi (rotates with ascendant)
    house_rashis_vedic = {
        i + 1: SIGN_NAMES_VEDIC[(asc_idx + i) % 12] for i in range(12)
    }
    # Rashi → house (reverse lookup, by vedic name)
    rashi_to_house = {v: k for k, v in house_rashis_vedic.items()}

    # ── PLANET → HOUSE (rashi-based Whole Sign) ─────────────
    house_planets = {i: [] for i in range(1, 13)}
    for p in positions:
        name = p.get("planet", "")
        if name == "Ascendant":
            house_planets[1].insert(0, PLANET_SHORT.get("Ascendant", "As"))
            continue

        p_sign_raw = p.get("sign", "")
        p_idx = SIGN_INDEX.get(p_sign_raw)
        if p_idx is None:
            continue
        p_rashi = SIGN_NAMES_VEDIC[p_idx]
        house_num = rashi_to_house.get(p_rashi, 1)

        short = PLANET_SHORT.get(name, name[:2])

        # Retrograde marker: explicit flag from data, OR always-retrograde planet
        is_retro = bool(p.get("retrograde")) or (name in ALWAYS_RETROGRADE)
        if is_retro:
            short += RETRO_MARKER

        house_planets[house_num].append(short)

    # ── DRAW HOUSE LABELS + PLANETS ─────────────────────────
    # Pick label positions based on config: rashi-number at vertex (JHora style)
    # or house-number at centroid (developer-friendly mode).
    use_vertex = (NUMBER_PLACEMENT == "inner_vertex")
    use_rashi_num = (NUMBER_MODE == "rashi_number")
    label_positions = NUMBER_VERTEX_POSITIONS if use_vertex else HOUSE_POSITIONS

    for house_num, (px, py) in HOUSE_POSITIONS.items():
        # Planet stack anchor — always at centroid
        py_actual = py + offset

        # Label (number or rashi name) — at vertex or centroid per config
        lx, ly = label_positions[house_num]
        ly_actual = ly + offset

        if SHOW_RASHI_NAME:
            # Rashi-name mode: house number above, rashi name centered
            draw.text((lx, ly_actual - 18), str(house_num),
                      fill=COLORS["house_number"], anchor="mm", font=font_house)
            draw.text((lx, ly_actual), house_rashis_vedic[house_num],
                      fill=COLORS["rashi_text"], anchor="mm", font=font_rashi)
        elif SHOW_RASHI_NUMBER and use_rashi_num:
            # Rashi-number mode: zodiac number (1=Aries..12=Pisces) for this house
            # rashi index for house = (asc_idx + house_num - 1) % 12
            # rashi number to display = index + 1
            rashi_num = ((asc_idx + house_num - 1) % 12) + 1
            draw.text((lx, ly_actual), str(rashi_num),
                      fill=COLORS["house_number"], anchor="mm", font=font_house)
        elif SHOW_HOUSE_NUMBER:
            # Plain house-number mode
            draw.text((lx, ly_actual), str(house_num),
                      fill=COLORS["house_number"], anchor="mm", font=font_house)

        # Planets — single column for 1–2, 2-column grid for 3+
        # Stack anchored at centroid (HOUSE_POSITIONS), independent of label position
        planets = house_planets.get(house_num, [])
        if len(planets) <= 2:
            for i, planet in enumerate(planets):
                draw.text(
                    (px, py_actual + (i * 17)),
                    planet,
                    fill=COLORS["planet_text"], anchor="mm", font=font_planet,
                )
        else:
            col_spacing = int(size * 0.06)
            row_spacing = 17
            for i, planet in enumerate(planets):
                col = i % 2
                row = i // 2
                x_off = (col - 0.5) * col_spacing
                draw.text(
                    (px + x_off, py_actual + (row * row_spacing)),
                    planet,
                    fill=COLORS["planet_text"], anchor="mm", font=font_planet,
                )

    # ── FINAL BORDER ────────────────────────────────────────
    draw.rectangle(
        [0, 0, size - 1, size + offset - 1],
        outline=COLORS["lines"], width=3,
    )

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


# =============================================================================
# Request schemas
# =============================================================================

class ChartPosition(BaseModel):
    planet: str
    sign: str
    degree: Optional[float] = None
    lord: Optional[str] = None
    retrograde: Optional[bool] = None        # optional flag from upstream API

class ChartData(BaseModel):
    chart: str
    name: str
    purpose: str
    positions: List[ChartPosition]

class GenerateChartsRequest(BaseModel):
    userId: str
    charts: List[ChartData]


# =============================================================================
# Endpoints
# =============================================================================

def _render_and_upload(chart: ChartData, user_id: str):
    """Render one chart + upload to Cloudinary. Returns (chart_code, url) or raises."""
    img_bytes = draw_north_indian_chart(
        chart_code=chart.chart,
        chart_name=chart.name,
        chart_purpose=chart.purpose,
        positions=[p.dict() for p in chart.positions],
    )
    result = cloudinary.uploader.upload(
        img_bytes,
        public_id=f"aijyotish/{user_id}/{chart.chart}",
        resource_type="image",
        format="png",
        overwrite=True,
    )
    return chart.chart, result["secure_url"]


@app.post("/generate-charts")
async def generate_charts(request: GenerateChartsRequest):
    """Generate all D-chart images in parallel and upload to Cloudinary.

    Each (render + upload) runs in a thread via asyncio.to_thread, so all 16
    charts upload concurrently instead of sequentially. Typical speedup: 10-15×.
    """
    t0 = time.monotonic()

    async def process(chart: ChartData):
        try:
            code, url = await asyncio.to_thread(
                _render_and_upload, chart, request.userId
            )
            print(f"✅ {code} uploaded")
            return ("ok", code, url)
        except Exception as e:
            print(f"❌ {chart.chart} error: {e}")
            return ("err", chart.chart, str(e))

    results = await asyncio.gather(*(process(c) for c in request.charts))

    chart_urls: Dict[str, str] = {}
    errors: List[Dict[str, str]] = []
    for kind, code, payload in results:
        if kind == "ok":
            chart_urls[code] = payload
        else:
            errors.append({"chart": code, "error": payload})

    elapsed = time.monotonic() - t0
    print(f"⏱  Generated {len(chart_urls)}/{len(request.charts)} charts in {elapsed:.2f}s")

    return {
        "success": True,
        "userId": request.userId,
        "chartUrls": chart_urls,
        "errors": errors,
        "total": len(chart_urls),
        "elapsedSeconds": round(elapsed, 2),
    }


@app.get("/")
def health():
    return {
        "status": "Chart Service Running!",
        "version": "2.0.0",
        "rules_source": str(_RULES_PATH.name),
        "rules_last_reviewed": CONFIG.get("provenance", {}).get("last_reviewed"),
    }


if __name__ == "__main__":
    import uvicorn  #type:ignore
    PORT = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
