# 01 — Vedic Chart Visual Conventions

**Audience:** Python FastAPI chart-generation microservice (`python-service`).
**Status:** Research spec — visual layout and display rules.
**Confidence legend:** **CONFIRMED** = corroborated by 3+ authoritative sources; **COMMON** = mainstream convention; **VARIANT** = multiple competing styles.

---

## 1. North Indian Kundali (Diamond) — PRIMARY format

### 1.1 Geometric construction **CONFIRMED**

```
       NW ── N ── NE             vertices of OUTER square: NW, NE, SW, SE
        │\   │   /│              vertices of INNER diamond: N, E, S, W
        │ \  │  / │                (midpoints of outer square's sides)
        │  \ │ /  │              two corner-to-corner diagonals: NW↔SE, NE↔SW
        │   \│/   │
        W────X────E              X = chart center (where diagonals cross)
        │   /│\   │
        │  / │ \  │              The inner diamond is divided by the X into
        │ /  │  \ │              4 kite-shaped quadrants.
        │/   │   \│              The 4 outer corners are each split into 2
       SW ── S ── SE             triangles by the diagonals.
                                 Total: 4 + 8 = 12 regions = 12 houses.
```

- Outer square + inner diamond (vertices on midpoints of outer square sides) + 2 corner diagonals.
- Yields exactly 12 cells: 4 inner kites + 8 outer triangles.

### 1.2 Fixed house positions **CONFIRMED**

Houses are **fixed** to chart positions; **rashis rotate** based on Ascendant.

```
              ┌────────────────────────────┐
              │\         1          /│         ← Top inner kite
              │ \      (TOP)      /  │
              │  ╲      ─────    ╱   │
              │ 2 ╲     ─────   ╱ 12 │         ← Top-left/right small triangles
              │    ╲   ─────   ╱     │
              │     ╲ ─────   ╱      │
              │  3   ╲─────  ╱   11  │         ← Upper-left/right triangles
              │       ╲    ╱         │
              │        ╲  ╱          │
              │   4    ╲╱    10      │         ← Left/right inner kites
              │   (LEFT)  (RIGHT)    │           (Kendras)
              │        ╱╲            │
              │       ╱  ╲           │
              │  5   ╱    ╲   9      │         ← Lower-left/right triangles
              │     ╱ ──── ╲         │
              │    ╱─────── ╲        │
              │ 6 ╱─────────  ╲ 8    │         ← Bottom-left/right triangles
              │  ╱─────────    ╲     │
              │ ╱       7       ╲    │         ← Bottom inner kite
              │/      (BOTTOM)    \  │
              └────────────────────────────┘
```

**The four Kendras (cardinal/quadrant houses):**
- House **1** → TOP inner kite (Lagna/Ascendant always here)
- House **4** → LEFT inner kite (Sukha sthana)
- House **7** → BOTTOM inner kite (Kalatra sthana)
- House **10** → RIGHT inner kite (Karma sthana)

**The eight outer triangles, numbered counter-clockwise from house 1:**
- House 2 → top-left small triangle (just CCW of house 1)
- House 3 → upper-left triangle (above house 4)
- House 5 → lower-left triangle (below house 4)
- House 6 → bottom-left small triangle (just CCW of house 7)
- House 8 → bottom-right small triangle (just CW of house 7)
- House 9 → lower-right triangle (below house 10)
- House 11 → upper-right triangle (above house 10)
- House 12 → top-right small triangle (just CW of house 1)

### 1.3 Direction of numbering **CONFIRMED**

**Counter-clockwise** from house 1 (top). Sources: Wikipedia, AstrologyNow, AstroPower, VAMA, vedic-planet.com, astrologyexperts.in, Edith Hathaway.

(One outlier source — AstroPower blog — describes CW from a "bottom-left ascendant" but this contradicts all other sources, including its own description of CCW reading. Treat as a poorly-written page.)

### 1.4 Rashi assignment **CONFIRMED**

The rashi (zodiac sign) for each house is computed from the Ascendant rashi:

```
house_rashi[1]   = ascendant_rashi
house_rashi[N+1] = (house_rashi[N] + 1) mod 12        # next sign in zodiac order
```

Zodiac order (0-indexed): Aries(0) → Taurus(1) → Gemini(2) → Cancer(3) → Leo(4) → Virgo(5) → Libra(6) → Scorpio(7) → Sagittarius(8) → Capricorn(9) → Aquarius(10) → Pisces(11) → wrap.

### 1.5 Planet placement **CONFIRMED**

Each planet is placed in the **house whose rashi matches the planet's rashi** (Whole Sign convention; see `02_calculation_rules.md` §3).

### 1.6 What is displayed in each cell **VARIANT** (style depends on software)

Three valid display patterns observed across major software:

| Element | AstroSage | Jagannatha Hora | Client's reference (provided astrologer chart) |
|---|---|---|---|
| House number | Yes — small, at vertex/edge | Yes — at inner vertex of region | Yes — at INNER VERTEX of inner diamond |
| Rashi name (e.g. "Mesh") | Yes — inside cell | No (numbers only) | **No** |
| Rashi number (1-12) | Optional | Yes | Yes |
| Planet abbreviations | Yes — inside cell | Yes — inside cell | Yes |
| Sign lord | No | Optional | No |
| Degrees | No on main chart | Optional (toggle) | No |

**The client's astrologer-generated chart uses the JHora style**: numbers at inner vertices, no rashi names, only planet abbreviations with retrograde markers. Our service should mirror this convention.

### 1.7 House number placement: vertex vs centroid **VARIANT**

- **JHora / classical** → Number at the **inner-diamond vertex** (where multiple regions meet). One number visible per vertex; multiple numbers cluster near center.
- **AstroSage / modern** → Number at the **centroid** (center of each region). One number per cell; easier for beginners.

**Both are widely used.** The Python service should support both, with **centroid as default** (clearer for non-experts) and **vertex as opt-in** for astrologer customers.

---

## 2. South Indian Kundali (Fixed grid) — SECONDARY format

### 2.1 Geometric construction **CONFIRMED**

A 4×4 outer grid with the **inner 2×2** left blank (for notes/Lagna marker). The 12 outer cells correspond to the 12 fixed zodiac signs.

### 2.2 Fixed sign positions **CONFIRMED**

Signs are **fixed**; houses rotate based on Ascendant. Going **clockwise** starting from Aries at the top row, second cell from left:

```
┌──────────┬──────────┬──────────┬──────────┐
│  Pisces  │  Aries   │  Taurus  │  Gemini  │       ← top row
│  (12)    │  (1)     │  (2)     │  (3)     │
├──────────┼──────────┴──────────┼──────────┤
│ Aquarius │                     │  Cancer  │
│  (11)    │      [inner 2×2     │  (4)     │
├──────────┤       blank area]   ├──────────┤
│ Capricorn│                     │   Leo    │
│  (10)    │                     │  (5)     │
├──────────┼──────────┬──────────┼──────────┤
│ Sagit-   │ Scorpio  │  Libra   │  Virgo   │       ← bottom row
│ tarius(9)│   (8)    │  (7)     │  (6)     │
└──────────┴──────────┴──────────┴──────────┘
```

### 2.3 Ascendant marking **CONFIRMED**

The Lagna (1st house) is marked inside its sign cell with one of:
- A **diagonal line** across the cell (most common in classical software)
- The **label "AS"** or **"Lg"** (modern software)
- A **special border** (colored or thicker)

House 2 is then the **next cell clockwise**, house 3 the cell after that, and so on.

### 2.4 House numbering direction **CONFIRMED**

**Clockwise** from Ascendant. This is the opposite of North Indian (CCW).

### 2.5 When to prefer South Indian

- South Indian states (Tamil Nadu, Kerala, Andhra Pradesh, Karnataka) **COMMON**.
- For users who want to see **sign positions at a glance** (signs are fixed).
- For dasha/timing analysis where rashi matters more than house.

---

## 3. East Indian (Bengali) — TERTIARY format

A square chart with horizontal and vertical lines and one diagonal. Less commonly used; out of scope for this service unless explicitly requested.

---

## 4. Planet abbreviations **CONFIRMED**

Standard 2-letter abbreviations used across all Vedic software:

| Planet | Abbrev | Sanskrit |
|---|---|---|
| Sun | **Su** | Surya |
| Moon | **Mo** | Chandra |
| Mars | **Ma** | Mangal / Kuja |
| Mercury | **Me** | Budha |
| Jupiter | **Ju** | Guru / Brihaspati |
| Venus | **Ve** | Shukra |
| Saturn | **Sa** | Shani |
| Rahu (North Node) | **Ra** | Rahu |
| Ketu (South Node) | **Ke** | Ketu |
| Ascendant | **As** or **Lg** | Lagna |

**Variants:**
- Some software uses 3-letter (`Sun`, `Mon`, `Mar`, `Mer`, `Jup`, `Ven`, `Sat`, `Rah`, `Ket`). Less common in chart cells.
- Devanagari script (सू, चं, मं, बु, गु, शु, श, रा, के) on Hindi-language charts.

**Recommendation:** Use 2-letter Roman as default; offer 3-letter and Devanagari as config options.

---

## 5. Special markers **CONFIRMED**

Suffixed to planet abbreviations:

| State | Marker | Example | Notes |
|---|---|---|---|
| Retrograde | `R` or `*` or `(R)` | `Ju R`, `Ju*`, `Ju(R)` | Sun/Moon never; Rahu/Ketu always |
| Combust | `C` | `Me C` | Within solar orb (see §02.6) |
| Exalted | `↑` or `E` | `Ma↑` | At deep exaltation degree |
| Debilitated | `↓` or `D` | `Ma↓` | At deep debilitation degree |
| Own sign | `O` or `(Sva)` | `Ma O` | In its own rashi |
| Vargottama | `Vg` | `Ju Vg` | Same rashi in D1 and D9 |

The client's reference chart uses **`*` for retrograde** (Ju\*, Ra\*, Sa\*, Ke\* in their example). Adopt this convention.

**Recommendation:** Use `*` suffix for retrograde (compact, fits inside small house cells). Support other markers as future enhancement; do not stack 4+ markers in one cell.

---

## 6. Stacking multiple planets in one house **COMMON**

When a house contains 2+ planets:

- **1–2 planets** → single column, vertical stack below rashi label.
- **3–4 planets** → 2-column grid (2 per row).
- **5+ planets** → 2-column grid with smaller font; consider abbreviating less-important planets first.

Ordering within a cell: by **degree ascending** (planet at 5° listed before planet at 20°) is most common. Some software orders by traditional planet sequence (Su, Mo, Ma, Me, Ju, Ve, Sa, Ra, Ke). Either is acceptable.

---

## 7. Colors & borders **VARIANT**

No universal standard. Common patterns:

- **Background:** off-white/cream (`#FFFCF2`, `#FFF8E7`)
- **Lines/borders:** dark amber/brown (`#8B6914`, `#A0522D`)
- **House numbers:** muted brown/amber, smaller font
- **Rashi names (if shown):** medium brown
- **Planet abbreviations:** dark blue/navy (`#162550`) — high contrast vs background
- **Retrograde marker:** same color as planet (no special color)
- **Special markers (Ex/Deb/Combust):** optional red/orange for emphasis

The current implementation's color palette matches mainstream conventions.

---

## 8. Header / title **COMMON**

Most chart software shows above the chart:
- **Chart name / type** (e.g., "D1 — Rashi", "D9 — Navamsa")
- **Purpose / area of life** (e.g., "Overall life", "Marriage & Dharma")
- Optional: native's name, date, ayanamsa used

Some clients prefer **no header** (minimal style). Make header optional via config.

---

## 9. Cross-check across major Vedic software

| Software | Chart style default | Numbering placement | Rashi names shown | Retrograde marker |
|---|---|---|---|---|
| AstroSage Kundli | North Indian | Centroid | Yes (full name) | (R) |
| Jagannatha Hora | North Indian | Inner vertex | No (numbers only) | R |
| Parashara's Light | North Indian | Centroid | Configurable | (R) |
| Drik Panchang | North Indian | Centroid | Yes | R |
| Prokerala | North Indian | Centroid | Yes | R |
| AstroYogi | North Indian | Centroid | Yes | (R) |
| AstroVision LifeSign | South Indian default | n/a (sign cells) | n/a | R |
| KP software | South Indian usual | n/a | n/a | R |

---

## 10. Rules summary — codifiable config

```yaml
chart_styles:
  north_indian:
    geometry: outer_square + inner_diamond + 2_diagonals
    direction: counter_clockwise_from_house_1
    house_positions:                    # logical, fixed
      1:  top_inner_kite
      2:  top_left_outer_triangle
      3:  left_upper_outer_triangle
      4:  left_inner_kite
      5:  left_lower_outer_triangle
      6:  bottom_left_outer_triangle
      7:  bottom_inner_kite
      8:  bottom_right_outer_triangle
      9:  right_lower_outer_triangle
      10: right_inner_kite
      11: right_upper_outer_triangle
      12: top_right_outer_triangle
    label_modes:
      number_placement: centroid          # or "inner_vertex" for JHora style
      show_house_number: true
      show_rashi_name:   false            # numbers-only by default (matches client)
      show_rashi_number: false
  south_indian:
    geometry: 4x4_grid_outer_only
    direction: clockwise_from_ascendant
    fixed_sign_positions:
      pisces:      [0, 0]
      aries:       [0, 1]
      taurus:      [0, 2]
      gemini:      [0, 3]
      cancer:      [1, 3]
      leo:         [2, 3]
      virgo:       [3, 3]
      libra:       [3, 2]
      scorpio:     [3, 1]
      sagittarius: [3, 0]
      capricorn:   [2, 0]
      aquarius:    [1, 0]
    ascendant_marker: diagonal_line       # or "AS_label", "thick_border"

planet_abbreviations:
  default_style: roman_2letter
  roman_2letter: { sun: Su, moon: Mo, mars: Ma, mercury: Me,
                   jupiter: Ju, venus: Ve, saturn: Sa,
                   rahu: Ra, ketu: Ke, ascendant: As }

markers:
  retrograde:    "*"                      # client convention; alternative: "R" or "(R)"
  combust:       "C"
  exalted:       "↑"
  debilitated:   "↓"
  own_sign:      "O"
  vargottama:    "Vg"

stacking:
  one_or_two_planets: single_column
  three_or_four:      two_column_grid
  five_plus:          two_column_grid_smaller_font
  order_by:           degree_ascending    # or "traditional_planet_order"

colors:
  background:    "#FFFCF2"
  lines:         "#8B6914"
  house_number:  "#A0522D"
  rashi_text:    "#A0522D"
  planet_text:   "#162550"

header:
  show:           true                    # set false for minimal style
  title_field:    "{chart_name} — {chart_short_name}"
  subtitle_field: "{chart_purpose}"
```

---

## 11. References

- Wikipedia — [Kundali (astrology)](https://en.wikipedia.org/wiki/Kundali_(astrology))
- InnerKnowing — [North Indian Chart guide](https://www.innerknowing.yoga/northindianchart)
- AstroPower — [North Indian vs South Indian Kundali Chart Differences](https://astropower.co.in/blog/north-indian-vs-south-indian-kundali-chart)
- AstroSage — [How to Read a Kundli](https://www.astrosage.com/kundli/how-to-read-kundli.asp)
- Edith Hathaway — [How to read a North Indian chart](https://edithhathaway.com/how-to-read-a-north-indian-chart/)
- AstrologyExperts.in — [Read Your Vedic Astrology Chart North Indian in 12 Steps](https://astrologyexperts.in/blog/read-your-vedic-astrology-chart-north-indian-in-12-steps/)
- VedicPlanet — [Chart formats in Jyotish Astrology](https://www.vedicplanet.com/jyotish/learn-jyotish/chart-formats-in-jyotish-astrology/)
- Jagannatha Hora — [Software features](https://www.vedicastrologer.org/jh/features.htm)
- AstroSage — [Astrology Tutorial: Houses](https://www.astrosage.com/magazine/learn/astrology-tutorial-houses.asp)
- Jothishi — [Different Birth Chart Formats](https://jothishi.com/different-birth-chart-formats/)
- VAMA — [What is Chart Type in Astrology](https://vama.app/blog/what-is-chart-type-in-astrology/)
