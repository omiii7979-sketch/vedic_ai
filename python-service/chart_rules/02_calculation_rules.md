# 02 — Vedic Chart Calculation Rules

**Audience:** Python FastAPI chart-generation microservice (`python-service`).
**Status:** Research spec — implementation-agnostic; codifiable rules in the final section.
**Confidence legend:** **CONFIRMED** = corroborated by 3+ authoritative sources; **COMMON** = mainstream convention with broad agreement; **VARIANT** = source disagreement / school-specific.

---

## 0. Motivating problem

Real-world bug: a chart API returned **Ascendant = 29.14° Gemini** (Lahiri sidereal). The client's astrologer's chart showed **Ascendant = Cancer**. This is a *boundary case*: at 29.14° of any sign, even a small ayanamsa difference, an extra 1–2 minutes of birth-time uncertainty, or a different house system (Whole Sign vs. Bhava Chalit) can flip the Lagna sign — and with it, every house lord, dasha rashi context, and predictive narrative.

This document defines the calculation rules so the service can:
1. Be explicit about which ayanamsa, house system, and node type it used.
2. Surface a warning when an output falls within ~0.5° of a sign boundary.
3. Match the conventions of the astrologer's reference software (typically Lahiri + Whole Sign + Mean Node, the Indian mainstream default).

---

## 1. Ayanamsa systems

The **ayanamsa** is the angular offset between the tropical zodiac (Sayana, fixed to the vernal equinox) and the sidereal zodiac (Nirayana, fixed to the stars). It increases by roughly **50.29 arcseconds per year** due to the precession of the equinoxes.

### 1.1 Conversion formula
```
Sidereal_longitude = Tropical_longitude − Ayanamsa
(wrap into [0°, 360°))
```

### 1.2 Major systems — numerical comparison (approx. 2026)

| System | 2026 value | Δ from Lahiri | Year of zero ayanamsa | Origin |
|---|---|---|---|---|
| Lahiri (Chitrapaksha) | 24° 10′ 48″ (≈ 24.180°) | 0 | 285 CE | Govt. of India Calendar Reform Committee 1956 |
| Raman | 22° 40′ (≈ 22.667°) | −1.5° | ~397 CE | B. V. Raman |
| Krishnamurti (KP) | 24° 04′ (≈ 24.067°) | −6′ (~0.1°) | 291 CE | K. S. Krishnamurti |
| Yukteshwar | ≈ 22° 50′ | ≈ −1° 21′ | ~499 CE | Sri Yukteswar Giri |
| Pushya Paksha | ≈ 23° 03′ | ≈ −1° 07′ | ~547 CE | PVR Narasimha Rao |
| Suryasiddhanta | ≈ 22° 22′ | ≈ −1° 49′ | ~499 CE | Surya Siddhanta text |
| Fagan/Bradley (Western sidereal) | ≈ 24° 56′ | +0° 46′ | 221 CE | Fagan, Bradley |

**Confidence:** Lahiri / Raman / KP **CONFIRMED**; Yukteshwar / Pushya / Suryasiddhanta **COMMON** (exact 2026 figures **VARIANT**).

### 1.3 Default ayanamsa per major software

| Software | Default |
|---|---|
| Jagannath Hora | Lahiri (PVR personally prefers Pushya Paksha) |
| Parashara's Light | Lahiri |
| Kala (Ernst Wilhelm) | User-selectable (9 options) |
| AstroSage | Lahiri |
| Astro-Seek | Lahiri |
| Swiss Ephemeris | No default; `SE_SIDM_LAHIRI` conventional |
| ProKerala | Lahiri |

### 1.4 Boundary-case worked example — Asc 29.14° Gemini (Lahiri)

Implied tropical: 60° + 29.14° + 24.18° = 113.32° (23.32° Cancer tropical).

| Astrologer's ayanamsa | Sidereal | Sign |
|---|---|---|
| Lahiri (24.18°) | 89.14° | 29° 08′ Gemini |
| KP (24.07°) | 89.25° | 29° 15′ Gemini (still Gemini) |
| Raman (22.67°) | 90.65° | **0° 39′ Cancer** (flips) |
| Yukteshwar (~22.83°) | 90.49° | **0° 29′ Cancer** (flips) |
| Pushya Paksha (~23.05°) | 90.27° | **0° 16′ Cancer** (flips) |
| Suryasiddhanta (~22.36°) | 90.96° | **0° 58′ Cancer** (flips) |

So Raman / Yukteshwar / Pushya / Suryasiddhanta all flip the sign; KP does not. Birth-time precision (≈1°/4 min) and Bhava-Chalit-vs-Rashi confusion can also produce the same observed discrepancy.

---

## 2. Ascendant (Lagna) calculation

### 2.1 Inputs
UT, lat φ, lon λ, obliquity ε, Local Sidereal Time, ayanamsa.

### 2.2 Formula concept
```
λ_asc = atan2( cos(LST), −sin(LST)·cos(ε) − tan(φ)·sin(ε) )
λ_asc_sidereal = (λ_asc − Ayanamsa) mod 360
```

### 2.3 Boundary handling
- Never round before sign assignment; report ≥2 decimal places.
- Warn if `deg_in_sign < 0.5` or `> 29.5`.

### 2.4 Sensitivity
- **Time:** 1 min ≈ 0.25° asc drift.
- **Latitude:** affects the `tan(φ)·sin(ε)` term; singular at poles.
- **Timezone/DST:** 1 hr error ≈ 15° shift — usually changes sign.

---

## 3. House systems

### 3.1 Five systems in scope
- **Whole Sign:** 1 sign = 1 house.
- **Equal House:** 1st cusp = asc degree, each house 30°.
- **Sripati (= Porphyry):** trisect each quadrant; cusp = bhava midpoint.
- **KP (Placidus-based):** time-based quadrant division.
- **Porphyry:** Western name for the same math as Sripati.

### 3.2 Default house system per major software
- Parashara's Light / Jagannath Hora / Kala / AstroSage / ProKerala: **Whole Sign** for D1.
- KP software (Kanak, KPStarOne): **Placidus**.
- Western (astro.com default): **Placidus**.

### 3.3 BPHS recommendation
BPHS equates **1 Rashi = 1 Bhava** for the rashi chart — i.e. **Whole Sign**. Sripati is described separately for Bhava Chalit.

### 3.4 "Planet in 5th house" — what's meant?
Indian Parashari mainstream → Whole Sign. KP astrologer → Placidus sub-lord. North-Indian Bhava-Chalit-aware → states "rashi" vs "bhava" explicitly. **Always emit both charts.**

---

## 4. Rashi chart vs Bhava Chalit chart

### 4.1 Definitions
- **Rashi (D1, Lagna Chart, Janma Kundali):** Whole Sign. Used for dignity, lordship, dasha rashi.
- **Bhava Chalit (Chalit Kundali, Bhav Chart):** Unequal-house (Sripati default). Used for effective bhava activation.

### 4.2 Use cases
- Dignity, lordship, dasha → Rashi.
- Effective house topic, cusp aspects, near-boundary planets → Bhava Chalit.

### 4.3 Primary
Rashi primary; Chalit consulted.

### 4.4 Aliases
D1, Lagna Chart, Rashi Chakra ≡ Rashi. Bhava Chalit Chakra, Chalit Kundali, Chalit Chakra, Bhav Chart ≡ Bhava Chalit.

---

## 5. Retrograde planets

### 5.1 Which graha can be retrograde
- Sun, Moon: **never**.
- Mars, Mercury, Jupiter, Venus, Saturn: yes.
- Rahu, Ketu: **always retrograde** (mean node by convention).

### 5.2 Determination
`dλ/dt < 0` → retrograde (Swiss Ephemeris speed field).

### 5.3 Mean vs True Node
Indian software defaults to **Mean Node**. True node oscillates ±1.5°, can show brief direct motion. **Use Mean Node by default.**

### 5.4 Display
`R` suffix common in Indian kundalis; `(R)` in Parashara's Light; `℞` in Western; `Vakri` / `वक्री` in Devanagari output. JSON: `"retrograde": true`.

### 5.5 Verification — 2001-11-14
Retrograde grahas: **Jupiter** (stationed Rx 2001-11-02), **Saturn** (stationed Rx 2001-09-27), **Rahu**, **Ketu**. Mercury was Direct (last 2001 retro ended 2001-10-23).

---

## 6. Combust planets (Asta Graha)

### 6.1 Definition
Planet within specified angular distance of Sun's longitude.

### 6.2 Orb thresholds

| Planet | Direct | Retrograde |
|---|---|---|
| Moon | 12° | n/a |
| Mars | 17° | 17° |
| Mercury | 14° | 12° |
| Jupiter | 11° | 11° |
| Venus | 10° | 8° |
| Saturn | 15° | 15° |

(Mercury direct: some KP sources say 12°; default 14°.)

### 6.3 Critical/deep combustion ≈ half the orb. Expose `combust_severity: "normal" | "deep"`.

### 6.4 Display: `C` suffix; JSON `"combust": true, "combust_arc_deg": 6.42`.

---

## 7. Vargottama planets

### 7.1 Definition
Same rashi in D1 AND D9.

D9 first-segment mapping:
- Movable signs → own sign
- Fixed signs → 9th from itself
- Dual signs → 5th from itself

A planet at 0°–3°20′ of a movable sign is automatically Vargottama.

### 7.2 Significance
Stability + amplification; nearly as strong as exalted.

### 7.3 Display
`Vg` or `V` suffix. Lagna can be Vargottama. JSON: `"vargottama": true`.

---

## 8. Exaltation, debilitation, own sign, mulatrikona

### 8.1 Master table (Parashara)

| Planet | Exalt (deep°) | Debil (deep°) | Own (Swakshetra) | Mulatrikona (range) |
|---|---|---|---|---|
| Sun | Aries (10°) | Libra (10°) | Leo | Leo 0°–20° |
| Moon | Taurus (3°) | Scorpio (3°) | Cancer | Taurus 3°–30° |
| Mars | Capricorn (28°) | Cancer (28°) | Aries, Scorpio | Aries 0°–12° |
| Mercury | Virgo (15°) | Pisces (15°) | Gemini, Virgo | Virgo 15°–20° |
| Jupiter | Cancer (5°) | Capricorn (5°) | Sagittarius, Pisces | Sagittarius 0°–10° |
| Venus | Pisces (27°) | Virgo (27°) | Taurus, Libra | Libra 0°–15° |
| Saturn | Libra (20°) | Aries (20°) | Capricorn, Aquarius | Aquarius 0°–20° |
| Rahu | Taurus or Gemini (variant) | Scorpio or Sagittarius | — | — |
| Ketu | Scorpio or Sagittarius (variant) | Taurus or Gemini | — | — |

### 8.2 Display symbols
Exalted `↑`/`E`, Debilitated `↓`/`D`, Own `(Sva)`/`O`, Mulatrikona `(MT)`, Combust `C`, Retrograde `R`, Vargottama `Vg`. Multiple can coexist.

### 8.3 Mulatrikona / Swakshetra interplay
Same sign for both for Sun, Mars, Mercury, Jupiter, Venus, Saturn — early degrees mulatrikona, late degrees own. Moon: 0–3° Taurus exalt, 3–30° mulatrikona; Moon's only own sign is Cancer.

---

## 9. Source conflicts

| Topic | A | B | Resolution |
|---|---|---|---|
| Mercury combust direct | 14° | 12° (some KP) | Default 14°; config |
| Pushya Paksha 2026 | ~23.05° | not pinned | Use SE_SIDM_TRUE_PUSHYA at runtime |
| JHora default ayanamsa | Lahiri (users) | Pushya (author) | Caller-supplied; Lahiri default |
| Rahu/Ketu exalt | Taurus/Scorpio | Gemini/Sagittarius | Default Taurus/Scorpio |
| Bhava Chalit cusp | Sripati | Placidus (KP) | Default Sripati; KP on request |
| Node type | Mean | True | Default Mean |

---

## 10. Rules summary — codifiable config

```yaml
ayanamsa:
  default: lahiri
  supported: [lahiri, raman, kp, yukteshwar, pushya_paksha, suryasiddhanta]

houses:
  default_rashi_system: whole_sign       # 1 sign = 1 house
  default_bhava_chalit_system: sripati   # cusps = bhava midpoints
  supported: [whole_sign, equal, sripati, kp_placidus, porphyry]

nodes:
  default_type: mean                     # use Mean Node for Rahu/Ketu

retrograde:
  never:    [sun, moon]
  always:   [rahu, ketu]                 # mean node convention
  variable: [mars, mercury, jupiter, venus, saturn]
  display_marker: R

combust:
  orbs_deg:
    moon:     { direct: 12 }
    mars:     { direct: 17, retro: 17 }
    mercury:  { direct: 14, retro: 12 }
    jupiter:  { direct: 11, retro: 11 }
    venus:    { direct: 10, retro: 8  }
    saturn:   { direct: 15, retro: 15 }
  deep_combust_factor: 0.5
  display_marker: C

vargottama:
  rule: same_rashi_in_d1_and_d9
  display_marker: Vg

dignity:
  exaltation:
    sun:     { sign: aries,       deep_deg: 10 }
    moon:    { sign: taurus,      deep_deg: 3  }
    mars:    { sign: capricorn,   deep_deg: 28 }
    mercury: { sign: virgo,       deep_deg: 15 }
    jupiter: { sign: cancer,      deep_deg: 5  }
    venus:   { sign: pisces,      deep_deg: 27 }
    saturn:  { sign: libra,       deep_deg: 20 }
  debilitation:
    sun:     { sign: libra,       deep_deg: 10 }
    moon:    { sign: scorpio,     deep_deg: 3  }
    mars:    { sign: cancer,      deep_deg: 28 }
    mercury: { sign: pisces,      deep_deg: 15 }
    jupiter: { sign: capricorn,   deep_deg: 5  }
    venus:   { sign: virgo,       deep_deg: 27 }
    saturn:  { sign: aries,       deep_deg: 20 }
  own_sign:
    sun:     [leo]
    moon:    [cancer]
    mars:    [aries, scorpio]
    mercury: [gemini, virgo]
    jupiter: [sagittarius, pisces]
    venus:   [taurus, libra]
    saturn:  [capricorn, aquarius]
  mulatrikona:
    sun:     { sign: leo,         range_deg: [0, 20]  }
    moon:    { sign: taurus,      range_deg: [3, 30]  }
    mars:    { sign: aries,       range_deg: [0, 12]  }
    mercury: { sign: virgo,       range_deg: [15, 20] }
    jupiter: { sign: sagittarius, range_deg: [0, 10]  }
    venus:   { sign: libra,       range_deg: [0, 15]  }
    saturn:  { sign: aquarius,    range_deg: [0, 20]  }

warnings:
  emit_when:
    - condition: ascendant.deg_in_sign < 0.5 or > 29.5
      code: ASC_NEAR_SIGN_BOUNDARY
      message: "Ascendant is within 0.5° of a sign boundary. Different ayanamsa may flip the sign."
    - condition: any planet deg_in_sign < 0.5 or > 29.5
      code: PLANET_NEAR_SIGN_BOUNDARY
    - condition: birth_time_precision_min > 4
      code: TIME_PRECISION_LOW
      message: "Birth time imprecise; ascendant accuracy is ±0.25° per minute."
    - condition: ayanamsa not specified in request
      code: AYANAMSA_DEFAULTED
    - condition: rashi_house != bhava_chalit_house for any planet
      code: BHAVA_DIFFERS_FROM_RASHI
```

### Response envelope (recommended)
```json
{
  "metadata": {
    "ayanamsa": "lahiri",
    "ayanamsa_value_deg": 24.18,
    "house_system_rashi": "whole_sign",
    "house_system_bhava_chalit": "sripati",
    "node_type": "mean"
  },
  "ascendant": {
    "sign": "Gemini",
    "deg_in_sign": 29.14,
    "warnings": ["ASC_NEAR_SIGN_BOUNDARY"]
  },
  "planets": [
    {
      "name": "Jupiter",
      "sign": "Gemini",
      "deg_in_sign": 21.57,
      "rashi_house": 1,
      "bhava_chalit_house": 12,
      "retrograde": true,
      "combust": false,
      "vargottama": false,
      "dignity": null,
      "warnings": ["BHAVA_DIFFERS_FROM_RASHI"]
    }
  ]
}
```

### 6-rule boundary-warning checklist
1. Ascendant within 0.5° of sign edge → `ASC_NEAR_SIGN_BOUNDARY`.
2. Any planet within 0.5° of sign edge → `PLANET_NEAR_SIGN_BOUNDARY`.
3. Any planet within 0.5° of pada (3°20′) boundary → `PLANET_NEAR_PADA_BOUNDARY`.
4. Birth time precision > 4 minutes → `TIME_PRECISION_LOW`.
5. Ayanamsa not specified by caller → `AYANAMSA_DEFAULTED`.
6. Rashi house ≠ Bhava Chalit house for any planet → `BHAVA_DIFFERS_FROM_RASHI`.

---

## 11. References

Lahiri & Govt of India: Wikipedia "Ayanamsa"; Astro-Seek "Sidereal Ayanamsas"; Komilla Sutton ayanamsa article. Raman: B. V. Raman "Hindu Predictive Astrology"; AstroSage ayanamsa table; saravali.github.io. KP: K. S. Krishnamurti "Reader" series; Astro-Seek KP entry. Yukteshwar: "The Holy Science"; Calculator Mom ayanamsa explainer. Pushya Paksha: PVR Narasimha Rao "Ayanamsa" article on vedicastrologer.org. Suryasiddhanta: Surya Siddhanta (Burgess translation); Wikipedia. Swiss Ephemeris flags: Astrodienst Swiss Ephemeris docs (SE_SIDM_*).

House systems: Wikipedia "House (astrology)"; Vic DiCara "Whole Sign vs Sripati"; vedicastrologer.org "Bhavas" guide; jagannathhora.com KP setup guide; Hermes Astrology Medium "Bhava Chalit"; Bharati Sripati.

Retrograde / Vakri: Wikipedia "Apparent retrograde motion"; Komilla Sutton "Vakri Grahas"; Astro.com glossary. 2001 stations cross-checked via cafeastrology.com / astro-seek.com retrograde tables.

Combust orbs: BPHS Ch. 51 (Santhanam tr.); Saravali Ch. 6; multiple sources (astrosight.ai, vedicmarga.com, anytimeastro.com) corroborated against Sage Parashara orb table.

Vargottama: BPHS Ch. 7; Saravali Ch. 3; jagannathhora.com vargottama section.

Exaltation/debilitation/own/mulatrikona: BPHS Ch. 3 & 4; Phaladeepika Ch. 2; cross-checked at saravali.github.io, vedicastrologer.org, astrologylover.com, indastro.com, parasharasoftware.com docs.

Software defaults: parasharasoftware.com docs; vedicastrologer.org/jh; astrosage.com FAQ; prokerala.com about; kalavedicastrology.com; astrolada blog on KP software defaults.
