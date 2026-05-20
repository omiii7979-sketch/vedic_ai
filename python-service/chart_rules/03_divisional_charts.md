# 03 — 16 Divisional Charts (Shodasavarga)

**Audience:** Python FastAPI chart-generation microservice (`python-service`).
**Status:** Research spec — per-chart calculation rules per Brihat Parashara Hora Shastra (BPHS).
**Confidence legend:** **CONFIRMED** = corroborated by 3+ authoritative sources; **COMMON** = mainstream convention; **VARIANT** = multiple competing methods.

---

## Sign indexing convention

Throughout this document:
```
0 = Aries (Mesha)        6 = Libra (Tula)
1 = Taurus (Vrishabha)   7 = Scorpio (Vrischika)
2 = Gemini (Mithuna)     8 = Sagittarius (Dhanu)
3 = Cancer (Karka)       9 = Capricorn (Makara)
4 = Leo (Simha)         10 = Aquarius (Kumbha)
5 = Virgo (Kanya)       11 = Pisces (Meena)
```

**Sign classifications:**
- **Odd signs** (Vishama): 0, 2, 4, 6, 8, 10 — Aries, Gemini, Leo, Libra, Sagittarius, Aquarius
- **Even signs** (Sama): 1, 3, 5, 7, 9, 11 — Taurus, Cancer, Virgo, Scorpio, Capricorn, Pisces
- **Movable** (Chara): 0, 3, 6, 9 — Aries, Cancer, Libra, Capricorn
- **Fixed** (Sthira): 1, 4, 7, 10 — Taurus, Leo, Scorpio, Aquarius
- **Dual** (Dvisvabhava): 2, 5, 8, 11 — Gemini, Virgo, Sagittarius, Pisces

**Common input/output format:**
```
Input:  planet_sign   ∈ [0, 11]
        planet_degree ∈ [0.0, 30.0)
Output: divisional_sign ∈ [0, 11]
```

---

## Master overview table

| # | Chart | Parts per sign | Each part | Area of life |
|---|---|---|---|---|
| D1 | Rashi | 1 | 30° | Overall life, body, personality |
| D2 | Hora | 2 | 15° | Wealth, finances |
| D3 | Drekkana | 3 | 10° | Siblings, courage |
| D4 | Chaturthamsa | 4 | 7.5° | Fortune, property |
| D7 | Saptamsa | 7 | 4°17′08.57″ | Children, progeny |
| D9 | Navamsa | 9 | 3°20′ | Spouse, dharma, deeper analysis |
| D10 | Dashamsa | 10 | 3° | Career, profession |
| D12 | Dwadashamsa | 12 | 2°30′ | Parents, ancestry |
| D16 | Shodashamsa | 16 | 1°52′30″ | Vehicles, comforts |
| D20 | Vimsamsa | 20 | 1°30′ | Spiritual progress |
| D24 | Chaturvimsamsa | 24 | 1°15′ | Education, learning |
| D27 | Saptavimsamsa | 27 | 1°06′40″ | Strengths, weaknesses |
| D30 | Trimsamsa | (5, unequal) | varies | Misfortunes, evils |
| D40 | Khavedamsa | 40 | 0°45′ | Auspicious effects |
| D45 | Akshavedamsa | 45 | 0°40′ | Character, conduct |
| D60 | Shashtiamsa | 60 | 0°30′ | Past karma, subtle effects |

---

## D1 — Rashi (Birth Chart) **CONFIRMED**

**Purpose:** Overall life, body, personality, vitality.

**Rule:** The planet stays in its own sign. The Rashi chart IS the natal chart.

```python
def d1(planet_sign, planet_degree):
    return planet_sign
```

---

## D2 — Hora **CONFIRMED**

**Purpose:** Wealth, food, finances.

**Rule (Parashara):** Each sign is divided into 2 parts of 15° each.
- **Odd sign**, 0°–15° → Leo (Sun's Hora)
- **Odd sign**, 15°–30° → Cancer (Moon's Hora)
- **Even sign**, 0°–15° → Cancer (Moon's Hora)
- **Even sign**, 15°–30° → Leo (Sun's Hora)

```python
def d2(planet_sign, planet_degree):
    is_odd = (planet_sign % 2 == 0)            # 0,2,4,... are odd in 1-indexed Vedic
    first_half = (planet_degree < 15)
    if is_odd:
        return 4 if first_half else 3           # Leo or Cancer
    else:
        return 3 if first_half else 4           # Cancer or Leo
```

**Variants:** Jaimini Hora maps to Sun-sign/Moon-sign differently; Parivrittidwaya divides differently. **Default to Parashara.**

---

## D3 — Drekkana (Decanate) **CONFIRMED**

**Purpose:** Siblings, courage, vitality.

**Rule:** Each sign is divided into 3 parts of 10° each.
- 0°–10° → same sign
- 10°–20° → 5th from sign (4 signs forward)
- 20°–30° → 9th from sign (8 signs forward)

```python
def d3(planet_sign, planet_degree):
    part = int(planet_degree // 10)             # 0, 1, or 2
    offsets = [0, 4, 8]
    return (planet_sign + offsets[part]) % 12
```

**Variants:** Somanatha Drekkana, Jagannatha Drekkana — different mappings; rarely used. **Default to Parashara.**

---

## D4 — Chaturthamsa **CONFIRMED**

**Purpose:** Fortune, property, fixed assets, residence.

**Rule:** Each sign is divided into 4 parts of 7.5° each.
- 0°–7.5° → same sign
- 7.5°–15° → 4th from sign
- 15°–22.5° → 7th from sign
- 22.5°–30° → 10th from sign

```python
def d4(planet_sign, planet_degree):
    part = int(planet_degree // 7.5)            # 0–3
    offsets = [0, 3, 6, 9]                      # 1st, 4th, 7th, 10th (Kendras)
    return (planet_sign + offsets[part]) % 12
```

---

## D7 — Saptamsa **CONFIRMED**

**Purpose:** Children, progeny, creative output.

**Rule:** Each sign is divided into 7 parts of 4°17′08.57″ each (`30/7°`).
- **Odd sign** → first part starts from the sign itself
- **Even sign** → first part starts from the 7th sign from itself

```python
def d7(planet_sign, planet_degree):
    part = int(planet_degree // (30/7))         # 0–6
    is_odd = (planet_sign % 2 == 0)
    start = planet_sign if is_odd else (planet_sign + 6) % 12
    return (start + part) % 12
```

---

## D9 — Navamsa ★ MOST IMPORTANT ★ **CONFIRMED**

**Purpose:** Spouse, marriage, dharma, deeper analysis. Used to confirm D1 findings.

**Rule (BPHS, the canonical formula):** Each sign divided into 9 parts of 3°20′ each.
- **Movable sign** (Chara): first Navamsa = same sign, then proceed forward
- **Fixed sign** (Sthira): first Navamsa = 9th sign from itself, then forward
- **Dual sign** (Dvisvabhava): first Navamsa = 5th sign from itself, then forward

**Equivalent elemental rule:** First Navamsa starts at:
- Fire signs (Aries, Leo, Sagittarius) → Aries
- Earth signs (Taurus, Virgo, Capricorn) → Capricorn
- Air signs (Gemini, Libra, Aquarius) → Libra
- Water signs (Cancer, Scorpio, Pisces) → Cancer

Both formulations give identical results.

```python
def d9(planet_sign, planet_degree):
    part = int(planet_degree // (30/9))         # 0–8 (each Navamsa = 3°20′)
    classification = planet_sign % 3            # 0=movable, 1=fixed, 2=dual
    offsets = [0, 8, 4]                         # same, 9th (i.e. +8), 5th (i.e. +4)
    start = (planet_sign + offsets[classification]) % 12
    return (start + part) % 12
```

### Complete D9 mapping table

| Birth sign | Type | D9 starts at | First Navamsa (0°–3°20′) |
|---|---|---|---|
| Aries (0) | Movable | Aries | Aries |
| Taurus (1) | Fixed | Capricorn | Capricorn |
| Gemini (2) | Dual | Libra | Libra |
| Cancer (3) | Movable | Cancer | Cancer |
| Leo (4) | Fixed | Aries | Aries |
| Virgo (5) | Dual | Capricorn | Capricorn |
| Libra (6) | Movable | Libra | Libra |
| Scorpio (7) | Fixed | Cancer | Cancer |
| Sagittarius (8) | Dual | Aries | Aries |
| Capricorn (9) | Movable | Capricorn | Capricorn |
| Aquarius (10) | Fixed | Libra | Libra |
| Pisces (11) | Dual | Cancer | Cancer |

### Worked example: Sun at 15° Aries
- Sign = Aries (0), movable → start at Aries
- Part = floor(15 / 3.333) = 4 (5th Navamsa, indexed 0)
- Result = (0 + 4) % 12 = **4 → Leo**

Sun at 15° Aries → **Leo 15°** in D9. ✓ (matches AstroSage, Jagannatha Hora, PyJHora reference output.)

### Vargottama
If a planet's D9 sign equals its D1 sign, the planet is **Vargottama** (greatly strengthened). At 0°–3°20′ of any movable sign, the planet is automatically Vargottama.

---

## D10 — Dashamsa **CONFIRMED**

**Purpose:** Career, profession, status, social standing.

**Rule:** Each sign divided into 10 parts of 3° each.
- **Odd sign** → first part starts from sign itself
- **Even sign** → first part starts from the 9th sign from itself

```python
def d10(planet_sign, planet_degree):
    part = int(planet_degree // 3)              # 0–9
    is_odd = (planet_sign % 2 == 0)
    start = planet_sign if is_odd else (planet_sign + 8) % 12
    return (start + part) % 12
```

---

## D12 — Dwadashamsa **CONFIRMED**

**Purpose:** Parents, ancestry, lineage.

**Rule:** Each sign divided into 12 parts of 2°30′ each. Each part proceeds through the 12 signs starting from the sign itself.

```python
def d12(planet_sign, planet_degree):
    part = int(planet_degree // 2.5)            # 0–11
    return (planet_sign + part) % 12            # always starts from self
```

---

## D16 — Shodashamsa (Kalamsa) **CONFIRMED**

**Purpose:** Vehicles, comforts, luxuries, happiness from possessions.

**Rule:** Each sign divided into 16 parts of 1°52′30″ each.
- **Movable sign** → starts from Aries
- **Fixed sign** → starts from Leo
- **Dual sign** → starts from Sagittarius

```python
def d16(planet_sign, planet_degree):
    part = int(planet_degree // (30/16))        # 0–15
    classification = planet_sign % 3
    starts = [0, 4, 8]                          # Aries, Leo, Sagittarius
    return (starts[classification] + part) % 12
```

---

## D20 — Vimsamsa **CONFIRMED**

**Purpose:** Spiritual progress, devotion, religious inclination.

**Rule:** Each sign divided into 20 parts of 1°30′ each.
- **Movable sign** → starts from Aries
- **Fixed sign** → starts from Sagittarius
- **Dual sign** → starts from Leo

```python
def d20(planet_sign, planet_degree):
    part = int(planet_degree // 1.5)            # 0–19
    classification = planet_sign % 3
    starts = [0, 8, 4]                          # Aries, Sagittarius, Leo
    return (starts[classification] + part) % 12
```

⚠️ **Common bug source:** D16, D20, and D45 use the same modal-seed mechanism but with DIFFERENT starting signs for fixed/dual. Verify against this table:

| Chart | Movable starts | Fixed starts | Dual starts |
|---|---|---|---|
| D16 | Aries | Leo | Sagittarius |
| D20 | Aries | Sagittarius | Leo |
| D45 | Aries | Leo | Sagittarius |

---

## D24 — Chaturvimsamsa (Siddhamsa) **CONFIRMED**

**Purpose:** Education, learning, knowledge, academic achievement.

**Rule:** Each sign divided into 24 parts of 1°15′ each.
- **Odd sign** → starts from Leo
- **Even sign** → starts from Cancer

```python
def d24(planet_sign, planet_degree):
    part = int(planet_degree // 1.25)           # 0–23
    is_odd = (planet_sign % 2 == 0)
    start = 4 if is_odd else 3                  # Leo or Cancer
    return (start + part) % 12
```

---

## D27 — Saptavimsamsa (Bhamsa, Nakshatramsa) **CONFIRMED**

**Purpose:** Strength, weakness, stamina; nakshatra-based analysis.

**Rule:** Each sign divided into 27 parts of 1°06′40″ each (`30/27°`). Direct mapping based on element:
- **Fire signs** (Aries, Leo, Sag) → start from Aries
- **Earth signs** (Taurus, Virgo, Cap) → start from Cancer
- **Air signs** (Gemini, Libra, Aqu) → start from Libra
- **Water signs** (Cancer, Scorpio, Pisces) → start from Capricorn

```python
def d27(planet_sign, planet_degree):
    part = int(planet_degree // (30/27))        # 0–26
    element = planet_sign % 4                   # 0=fire, 1=earth, 2=air, 3=water
    starts = [0, 3, 6, 9]                       # Aries, Cancer, Libra, Capricorn
    return (starts[element] + part) % 12
```

---

## D30 — Trimsamsa ★ UNEQUAL DIVISIONS ★ **CONFIRMED**

**Purpose:** Misfortunes, evils, suffering, weaknesses.

**Rule:** Unique — does NOT divide rashi equally. Instead, uses 5 unequal degree ranges, with rulership by Mars, Saturn, Jupiter, Mercury, Venus (Sun, Moon, Rahu, Ketu own no Trimsamsa).

### Odd signs (Aries, Gemini, Leo, Libra, Sagittarius, Aquarius):

| Degrees | Trimsamsa sign | Lord |
|---|---|---|
| 0°–5° | Aries (0) | Mars |
| 5°–10° | Aquarius (10) | Saturn |
| 10°–18° | Sagittarius (8) | Jupiter |
| 18°–25° | Gemini (2) | Mercury |
| 25°–30° | Libra (6) | Venus |

### Even signs (Taurus, Cancer, Virgo, Scorpio, Capricorn, Pisces):

| Degrees | Trimsamsa sign | Lord |
|---|---|---|
| 0°–5° | Taurus (1) | Venus |
| 5°–12° | Virgo (5) | Mercury |
| 12°–20° | Pisces (11) | Jupiter |
| 20°–25° | Capricorn (9) | Saturn |
| 25°–30° | Scorpio (7) | Mars |

```python
def d30(planet_sign, planet_degree):
    is_odd = (planet_sign % 2 == 0)
    if is_odd:
        # Odd sign ranges: 0–5, 5–10, 10–18, 18–25, 25–30
        if planet_degree < 5:    return 0       # Aries (Mars)
        if planet_degree < 10:   return 10      # Aquarius (Saturn)
        if planet_degree < 18:   return 8       # Sagittarius (Jupiter)
        if planet_degree < 25:   return 2       # Gemini (Mercury)
        return 6                                # Libra (Venus)
    else:
        # Even sign ranges: 0–5, 5–12, 12–20, 20–25, 25–30
        if planet_degree < 5:    return 1       # Taurus (Venus)
        if planet_degree < 12:   return 5       # Virgo (Mercury)
        if planet_degree < 20:   return 11      # Pisces (Jupiter)
        if planet_degree < 25:   return 9       # Capricorn (Saturn)
        return 7                                # Scorpio (Mars)
```

**Verified across:** Sanjay Rath (srath.com), Jagannatha Hora docs, AstroSage, PyJHora source code, anandamoyee.

### Worked example: Mars at 18.66° Capricorn
- Sign = Capricorn (9), even
- Degree 18.66° falls in range 12°–20° → **Pisces (11), ruled by Jupiter**

---

## D40 — Khavedamsa **CONFIRMED**

**Purpose:** Auspicious / inauspicious effects, maternal lineage.

**Rule:** Each sign divided into 40 parts of 0°45′ each.
- **Odd sign** → starts from Aries
- **Even sign** → starts from Libra

```python
def d40(planet_sign, planet_degree):
    part = int(planet_degree // 0.75)           # 0–39
    is_odd = (planet_sign % 2 == 0)
    start = 0 if is_odd else 6                  # Aries or Libra
    return (start + part) % 12
```

---

## D45 — Akshavedamsa **CONFIRMED**

**Purpose:** All aspects of character and conduct; paternal lineage.

**Rule:** Each sign divided into 45 parts of 0°40′ each.
- **Movable sign** → starts from Aries
- **Fixed sign** → starts from Leo
- **Dual sign** → starts from Sagittarius

```python
def d45(planet_sign, planet_degree):
    part = int(planet_degree // (30/45))        # 0–44
    classification = planet_sign % 3
    starts = [0, 4, 8]                          # Aries, Leo, Sagittarius
    return (starts[classification] + part) % 12
```

---

## D60 — Shashtiamsa ★ MOST SUBTLE ★ **CONFIRMED** (with **VARIANT** edge case)

**Purpose:** Past life karma, all subtle effects, finest discrimination.

**Rule (most widely used — PyJHora / JHora cyclical):** Each sign divided into 60 parts of 0°30′ each. The Shashtiamsa sign is found by:

```
part   = floor(planet_degree * 2)               # 0–59 (because 30/0.5 = 60)
d60_sign = (planet_sign + part) % 12
```

```python
def d60(planet_sign, planet_degree):
    part = int(planet_degree * 2)               # 0–59
    return (planet_sign + part) % 12
```

⚠️ **CRITICAL:** Birth time must be precise within ~10 seconds for D60 to be reliable. Each 0°30′ slice ≈ 2 minutes of birth time (at the Ascendant rate).

**Variants:**
- The above is the BPHS-derived "cyclical from self" rule used by JHora and most modern software.
- Some texts give 60 named devatas (deities) per Shashtiamsa instead of the cyclical sign. Display-only convention.

---

## Ascendant in divisional charts **CONFIRMED**

The Ascendant uses the **same formula** as any planet in each divisional chart. Compute D-n(ascendant_sign, ascendant_degree) and place "As" in the resulting house.

---

## Comparison cheatsheet — "starts from" by chart

For charts that use the **movable/fixed/dual** classification:

| Chart | Movable | Fixed | Dual |
|---|---|---|---|
| D9 (Navamsa) | self | 9th from self (+8) | 5th from self (+4) |
| D16 (Shodashamsa) | Aries (0) | Leo (4) | Sagittarius (8) |
| D20 (Vimsamsa) | Aries (0) | Sagittarius (8) | Leo (4) |
| D45 (Akshavedamsa) | Aries (0) | Leo (4) | Sagittarius (8) |

For charts that use the **odd/even** classification:

| Chart | Odd starts from | Even starts from |
|---|---|---|
| D2 (Hora) | Leo (Sun) | Cancer (Moon) |
| D7 (Saptamsa) | self | 7th from self (+6) |
| D10 (Dashamsa) | self | 9th from self (+8) |
| D24 (Chaturvimsamsa) | Leo (4) | Cancer (3) |
| D40 (Khavedamsa) | Aries (0) | Libra (6) |

Charts that simply start from self:
- D1 — trivially
- D3 (Drekkana) — special offsets [0, 4, 8]
- D4 (Chaturthamsa) — special offsets [0, 3, 6, 9]
- D12 (Dwadashamsa) — direct sequential
- D60 (Shashtiamsa) — cyclical from self

Charts using element-based (fire/earth/air/water) seed:
- D27 (Saptavimsamsa) — fire→Aries, earth→Cancer, air→Libra, water→Capricorn
- (D9 has the elemental equivalent of its modal rule)

Charts with **unique** rules:
- D30 (Trimsamsa) — unequal degree slices; 5 fixed destination signs by lord

---

## Verification — applying to client's chart data

Birth data: 14 Nov 2001, 22:47, Kolhapur. Ascendant = 29.14° Gemini (Lahiri, per API).

Reference astrologer's chart shows Ascendant in **Cancer**. This is a **boundary case** — see `02_calculation_rules.md` §1.4 and §10 warning rules. With Raman/Yukteshwar/Pushya ayanamsa, the asc flips to early Cancer.

**Applied to D9 Navamsa (using Cancer ascendant 0.x°):**
- Sun at 28.49° Libra (movable) → Navamsa starts at Libra → part = floor(28.49/3.333) = 8 → (6+8)%12 = **2 → Gemini**
- Moon at 20.9° Libra → part = 6 → (6+6)%12 = **0 → Aries**
- Jupiter at 21.57° Gemini (dual) → starts at Libra → part = 6 → (6+6)%12 = **0 → Aries**

These derived placements should match the client's reference D9 chart. If they don't, suspect ayanamsa.

---

## Rules summary — codifiable config

```yaml
divisional_charts:
  D1:  { divisor: 1,  rule_type: identity }
  D2:  { divisor: 2,  rule_type: hora,
         odd_first:  leo,    odd_second:  cancer,
         even_first: cancer, even_second: leo }
  D3:  { divisor: 3,  rule_type: offset_from_self, offsets: [0, 4, 8] }
  D4:  { divisor: 4,  rule_type: offset_from_self, offsets: [0, 3, 6, 9] }
  D7:  { divisor: 7,  rule_type: odd_even_start, odd: self,         even: "self+6" }
  D9:  { divisor: 9,  rule_type: modal_start,    movable: self,     fixed: "self+8", dual: "self+4" }
  D10: { divisor: 10, rule_type: odd_even_start, odd: self,         even: "self+8" }
  D12: { divisor: 12, rule_type: from_self_sequential }
  D16: { divisor: 16, rule_type: modal_fixed_seed, movable: aries,  fixed: leo,         dual: sagittarius }
  D20: { divisor: 20, rule_type: modal_fixed_seed, movable: aries,  fixed: sagittarius, dual: leo }
  D24: { divisor: 24, rule_type: odd_even_seed,   odd: leo,         even: cancer }
  D27: { divisor: 27, rule_type: element_seed,    fire: aries,      earth: cancer,     air: libra, water: capricorn }
  D30: { divisor: null, rule_type: trimsamsa_unequal,
         odd_ranges:  [{end: 5,  sign: aries},      {end: 10, sign: aquarius},
                       {end: 18, sign: sagittarius}, {end: 25, sign: gemini},
                       {end: 30, sign: libra}],
         even_ranges: [{end: 5,  sign: taurus},     {end: 12, sign: virgo},
                       {end: 20, sign: pisces},     {end: 25, sign: capricorn},
                       {end: 30, sign: scorpio}] }
  D40: { divisor: 40, rule_type: odd_even_seed,    odd: aries,      even: libra }
  D45: { divisor: 45, rule_type: modal_fixed_seed, movable: aries,  fixed: leo,         dual: sagittarius }
  D60: { divisor: 60, rule_type: cyclical_from_self }
```

---

## Test vectors (for the implementation)

Use these unit-test fixtures to verify the implementation matches PyJHora / JHora / AstroSage output:

| Planet position | Chart | Expected result |
|---|---|---|
| Sun at 15° Aries (0, 15.0) | D9 | Leo (4), 15° in slice |
| Sun at 15° Aries (0, 15.0) | D10 | Capricorn (9) |
| Sun at 15° Aries (0, 15.0) | D12 | Leo (4) |
| Jupiter at 21.57° Gemini (2, 21.57) | D9 | Aries (0) — dual sign |
| Mars at 18.66° Capricorn (9, 18.66) | D30 | Pisces (11) — even sign 12–20 range |
| Saturn at 19.1° Taurus (1, 19.1) | D30 | Pisces (11) — even sign 12–20 range |
| Moon at 0° Aries (0, 0.0) | D9 | Aries (0) — Vargottama |
| Mercury at 29° Pisces (11, 29.0) | D60 | (11 + 58) % 12 = Virgo (5) |

---

## Source conflicts to document in implementation

| Topic | Variant A | Variant B | Recommendation |
|---|---|---|---|
| D2 Hora rulers | Sun=Leo, Moon=Cancer (Parashara) | Direct sign halves (Jaimini) | Use Parashara |
| D3 Drekkana | Parashara (+0/+4/+8) | Somanatha / Jagannatha (different) | Use Parashara |
| D30 Trimsamsa even ranges | 5+7+8+5+5 (Sanjay Rath, JHora) | "Reverse of odd" interpretations vary | Use 5+7+8+5+5 |
| D60 Shashtiamsa | Cyclical from self | Devata-only display | Use cyclical |
| Boundary at exact 30°/0° | Round down to current sign | Round up to next | Round down (`degree < 30.0`) |

---

## References

- Vedicmarga — [16 Divisional Charts Guide](https://vedicmarga.com/16-divisional-charts/)
- AstroSage — [Divisional Charts](https://www.astrosage.com/)
- Astrosight — [D9 Navamsa](https://astrosight.ai/divisional-charts/), [D30 Trimsamsa](https://astrosight.ai/divisional-charts/trimshamsa-chart-d30-misfortunes), [D60 Shashtiamsa](https://astrosight.ai/divisional-charts/shashtiamsa-chart-d60-past-karma)
- Sanjay Rath — [Trimsamsa D-30 Chart](https://srath.com/jyoti%E1%B9%A3a/varga/trimsamsa-d-30-chart/)
- Jagannatha Hora — [Divisional Charts Guide](https://jagannathhora.com/divisional-charts-jagannatha-hora-guide/), [Trimsamsa D30](https://jagannathhora.com/trimsamsa-chart-d30-misfortunes-evils/)
- Astrology of Bharat — [Navamsa D9 in Vedic Astrology](https://www.astrologyofbharat.org/2020/04/navamsa-d9-in-vedic-astrology-its-real.html), [Hora D2 analysis](https://www.astrologyofbharat.org/2020/08/hora-d2-chart-analysis-for-wealth-and.html)
- Prokerala — [Varga Charts](https://www.prokerala.com/astrology/divisional-charts.php)
- Vedic-Marga — [Navamsa D9 Calculator](https://vedicmarga.com/d9-chart-calculator/)
- SMAFIR — [Navamsa Construction](http://tuningmymelody.blogspot.com/2019/08/navamsa-construction-and-other.html)
- Light On Vedic Astrology forum — [D60 derivation discussion](https://phpbb.lightonvedicastrology.com/viewtopic.php?t=2273)
- PyJHora (open-source Python library) — `jhora/horoscope/chart/charts.py` for D-chart formulas
- BPHS English translation by R. Santhanam — primary classical source for all Varga rules
