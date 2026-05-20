// =============================================================================
// Chart Analysis — transforms raw chart data into INTERPRETED FACTS for the AI.
//
// Why this exists:
//   The AI was being fed raw positions ("Sun:Tul, Moon:Tul, ...") and asked to
//   guess everything. Vedic predictions need house lords, dignity, aspects,
//   yogas, conjunctions — pre-computed. This file does that math once, deterministically,
//   so the AI's job becomes WRITING about facts instead of DEDUCING them.
//
// Output of analyzeChart(profile) feeds straight into buildAstroContext.js.
// =============================================================================

// ── ZODIAC SIGNS ──────────────────────────────────────────────────────────
const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];
const SIGN_VEDIC = [
  "Mesh", "Vrishabh", "Mithun", "Kark", "Simha", "Kanya",
  "Tula", "Vrischik", "Dhanu", "Makar", "Kumbh", "Meen",
];
const SIGN_LORDS = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
];

// Build a robust sign → index map (accepts Vedic, English, and 3-letter codes)
const SIGN_INDEX = {};
SIGN_NAMES.forEach((n, i) => { SIGN_INDEX[n] = i; SIGN_INDEX[n.substring(0, 3)] = i; });
SIGN_VEDIC.forEach((n, i) => { SIGN_INDEX[n] = i; SIGN_INDEX[n.substring(0, 3)] = i; });

const signIdx = (s) => {
  if (s == null) return -1;
  const t = String(s).trim();
  return SIGN_INDEX[t] != null ? SIGN_INDEX[t] : SIGN_INDEX[t.substring(0, 3)] ?? -1;
};

const houseFromSign = (planetSignIdx, lagnaIdx) =>
  ((planetSignIdx - lagnaIdx + 12) % 12) + 1;

const housesAway = (fromSignIdx, toSignIdx) =>
  ((toSignIdx - fromSignIdx + 12) % 12) + 1;

// ── PLANETARY DIGNITY ─────────────────────────────────────────────────────
const EXALTATION = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const DEBILITATION = { Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0 };
const OWN_SIGNS = {
  Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5],
  Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10],
};

const dignityOf = (planet, signIndex) => {
  if (signIndex < 0) return "unknown";
  if (EXALTATION[planet] === signIndex) return "exalted";
  if (DEBILITATION[planet] === signIndex) return "debilitated";
  if ((OWN_SIGNS[planet] || []).includes(signIndex)) return "own sign";
  return "neutral";
};

// ── ASPECTS (Drishti) ─────────────────────────────────────────────────────
// All planets aspect the 7th house from themselves. Special aspects:
//   Mars   → 4th, 7th, 8th
//   Jupiter→ 5th, 7th, 9th
//   Saturn → 3rd, 7th, 10th
// Rahu/Ketu aspects vary by tradition — using 5/7/9 (most common).
const SPECIAL_ASPECTS = {
  Mars:    [4, 7, 8],
  Jupiter: [5, 7, 9],
  Saturn:  [3, 7, 10],
  Rahu:    [5, 7, 9],
  Ketu:    [5, 7, 9],
};

// ── HELPERS ───────────────────────────────────────────────────────────────
// Extract planet → sign-index map from profile.planets (handles missing keys)
const extractPlanetPositions = (profile) => {
  const positions = {};
  const planets = profile.planets || {};
  for (const [name, sign] of Object.entries(planets)) {
    if (!sign) continue;
    const capitalized = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    const idx = signIdx(sign);
    if (idx >= 0) positions[capitalized] = idx;
  }
  return positions;
};

// ── YOGA DETECTORS ────────────────────────────────────────────────────────
// Each detector returns either null (yoga not present) or { name, description }
const detectGajakesari = (planetSigns) => {
  const moon = planetSigns.Moon, jup = planetSigns.Jupiter;
  if (moon == null || jup == null) return null;
  const dist = housesAway(moon, jup);  // 1-indexed; 1 = same sign
  if ([1, 4, 7, 10].includes(dist)) {
    return {
      name: "Gajakesari Yoga",
      description: "Moon and Jupiter in Kendra (1/4/7/10) from each other — wealth, wisdom, fame.",
    };
  }
  return null;
};

const detectManglik = (planetSigns, lagnaIdx) => {
  const mars = planetSigns.Mars;
  if (mars == null || lagnaIdx < 0) return null;
  const houseFromLagna = houseFromSign(mars, lagnaIdx);
  const moonIdx = planetSigns.Moon;
  const houseFromMoon = moonIdx != null ? houseFromSign(mars, moonIdx) : null;
  const manglikHouses = [1, 4, 7, 8, 12];
  if (manglikHouses.includes(houseFromLagna)) {
    return {
      name: "Manglik (Mangal Dosha)",
      description: `Mars in ${houseFromLagna}th from Lagna — affects marriage; remedy or compatible match required.`,
    };
  }
  if (houseFromMoon && manglikHouses.includes(houseFromMoon)) {
    return {
      name: "Manglik (from Moon)",
      description: `Mars in ${houseFromMoon}th from Moon — weaker manglik, but still considered.`,
    };
  }
  return null;
};

// Pancha Mahapurusha — Mars/Mercury/Jupiter/Venus/Saturn in own OR exalted sign AND in Kendra
const PANCHA_NAMES = {
  Mars: "Ruchaka Yoga", Mercury: "Bhadra Yoga", Jupiter: "Hamsa Yoga",
  Venus: "Malavya Yoga", Saturn: "Shasha Yoga",
};
const detectPanchaMahapurusha = (planetSigns, lagnaIdx) => {
  const found = [];
  for (const planet of ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"]) {
    const sIdx = planetSigns[planet];
    if (sIdx == null || lagnaIdx < 0) continue;
    const dig = dignityOf(planet, sIdx);
    const house = houseFromSign(sIdx, lagnaIdx);
    const inKendra = [1, 4, 7, 10].includes(house);
    if ((dig === "exalted" || dig === "own sign") && inKendra) {
      found.push({
        name: PANCHA_NAMES[planet],
        description: `${planet} ${dig} in ${house}th house (Kendra) — Pancha Mahapurusha Yoga, exceptional life-defining quality.`,
      });
    }
  }
  return found;
};

// Vipreet Raja Yoga — lord of 6th/8th/12th sitting in another dushtana (6/8/12)
const detectVipreetRajYoga = (houseLords, planetHouses) => {
  const found = [];
  for (const dustana of [6, 8, 12]) {
    const lord = houseLords[dustana]?.planet;
    if (!lord) continue;
    const lordsHouse = planetHouses[lord];
    if (lordsHouse && [6, 8, 12].includes(lordsHouse) && lordsHouse !== dustana) {
      found.push({
        name: "Vipreet Raja Yoga",
        description: `${dustana}th lord ${lord} placed in ${lordsHouse}th (also dushtana) — adversity converts to success.`,
      });
    }
  }
  return found;
};

// ── MAIN: analyzeChart ────────────────────────────────────────────────────
const analyzeChart = (profile) => {
  const lagnaIdx = signIdx(profile.lagna);
  if (lagnaIdx < 0) {
    return { error: "Lagna not recognized", lagna: profile.lagna };
  }

  const planetSigns = extractPlanetPositions(profile);

  // planet → house map
  const planetHouses = {};
  for (const [planet, sIdx] of Object.entries(planetSigns)) {
    planetHouses[planet] = houseFromSign(sIdx, lagnaIdx);
  }

  // dignity per planet
  const dignities = {};
  for (const [planet, sIdx] of Object.entries(planetSigns)) {
    dignities[planet] = {
      sign: SIGN_NAMES[sIdx],
      signVedic: SIGN_VEDIC[sIdx],
      house: planetHouses[planet],
      dignity: dignityOf(planet, sIdx),
    };
  }

  // house lords (which planet rules each house, where it sits)
  const houseLords = {};
  for (let h = 1; h <= 12; h++) {
    const houseSignIdx = (lagnaIdx + h - 1) % 12;
    const lord = SIGN_LORDS[houseSignIdx];
    houseLords[h] = {
      house: h,
      signOfHouse: SIGN_NAMES[houseSignIdx],
      planet: lord,
      placedInHouse: planetHouses[lord] || null,
      placedInSign: planetSigns[lord] != null ? SIGN_NAMES[planetSigns[lord]] : null,
      dignity: planetSigns[lord] != null ? dignityOf(lord, planetSigns[lord]) : null,
    };
  }

  // conjunctions — planets sharing a sign
  const bySign = {};
  for (const [planet, sIdx] of Object.entries(planetSigns)) {
    if (!bySign[sIdx]) bySign[sIdx] = [];
    bySign[sIdx].push(planet);
  }
  const conjunctions = Object.entries(bySign)
    .filter(([_, planets]) => planets.length >= 2)
    .map(([sIdx, planets]) => ({
      sign: SIGN_NAMES[+sIdx],
      house: houseFromSign(+sIdx, lagnaIdx),
      planets,
    }));

  // aspects — each planet's aspect targets (by house from its position)
  const aspects = [];
  for (const [planet, fromHouse] of Object.entries(planetHouses)) {
    const aspectsFromPlanet = SPECIAL_ASPECTS[planet] || [7];
    for (const offset of aspectsFromPlanet) {
      const targetHouse = ((fromHouse - 1 + (offset - 1)) % 12) + 1;
      // Find any planet sitting in that target house
      const occupants = Object.entries(planetHouses)
        .filter(([p, h]) => p !== planet && h === targetHouse)
        .map(([p]) => p);
      aspects.push({
        from: planet,
        fromHouse,
        offset,
        targetHouse,
        occupants,
      });
    }
  }

  // yogas
  const yogas = [];
  const gk = detectGajakesari(planetSigns); if (gk) yogas.push(gk);
  const mg = detectManglik(planetSigns, lagnaIdx); if (mg) yogas.push(mg);
  yogas.push(...detectPanchaMahapurusha(planetSigns, lagnaIdx));
  yogas.push(...detectVipreetRajYoga(houseLords, planetHouses));

  // current dasha lord analysis
  const dashaLord = profile.dasha?.currentMahadasha;
  const dashaLordInfo = dashaLord && dignities[dashaLord] ? {
    planet: dashaLord,
    ...dignities[dashaLord],
    aspectsCast: aspects
      .filter((a) => a.from === dashaLord)
      .map((a) => `${a.targetHouse}H${a.occupants.length ? ` (with ${a.occupants.join(", ")})` : ""}`),
  } : null;

  return {
    lagna: SIGN_NAMES[lagnaIdx],
    lagnaVedic: SIGN_VEDIC[lagnaIdx],
    planetSigns,
    planetHouses,
    dignities,
    houseLords,
    conjunctions,
    aspects,
    yogas,
    dashaLordInfo,
  };
};

// ── FORMAT FOR AI PROMPT ──────────────────────────────────────────────────
// Converts the structured analysis into a human-readable block that goes
// straight into the Gemini/Groq prompt.
const formatAnalysisForPrompt = (a) => {
  if (!a || a.error) return `[CHART ANALYSIS ERROR] ${a?.error || "unknown"}`;

  // House lords summary (only show the 5 "important" houses to keep prompt focused)
  const importantHouses = [1, 4, 5, 7, 9, 10];
  const lordsLines = importantHouses.map((h) => {
    const L = a.houseLords[h];
    return `  ${h}H (${L.signOfHouse}): lord ${L.planet} in ${L.placedInHouse || "?"}H, ${L.placedInSign || "?"} (${L.dignity || "?"})`;
  });

  // Planet placements + dignity
  const planetLines = Object.entries(a.dignities).map(([planet, d]) =>
    `  ${planet}: ${d.house}H ${d.sign} — ${d.dignity}`
  );

  // Conjunctions
  const conjLines = a.conjunctions.length
    ? a.conjunctions.map((c) => `  ${c.planets.join(" + ")} in ${c.house}H (${c.sign})`)
    : ["  (none)"];

  // Aspects — filter to ones with occupants (more relevant)
  const aspectLines = a.aspects
    .filter((x) => x.occupants.length > 0)
    .map((x) => `  ${x.from} (in ${x.fromHouse}H) aspects ${x.targetHouse}H — affects ${x.occupants.join(", ")}`)
    .slice(0, 12);  // cap to keep prompt manageable

  // Yogas
  const yogaLines = a.yogas.length
    ? a.yogas.map((y) => `  • ${y.name}: ${y.description}`)
    : ["  (no major yogas detected)"];

  // Current dasha lord
  const dasha = a.dashaLordInfo
    ? `  ${a.dashaLordInfo.planet} in ${a.dashaLordInfo.house}H (${a.dashaLordInfo.sign}), ${a.dashaLordInfo.dignity}` +
      (a.dashaLordInfo.aspectsCast?.length ? `\n  Casts aspects to: ${a.dashaLordInfo.aspectsCast.join(", ")}` : "")
    : "  (no current Mahadasha info)";

  return `
[CHART ANALYSIS — pre-computed facts]
Lagna: ${a.lagnaVedic} (${a.lagna})

Key House Lords:
${lordsLines.join("\n")}

Planet Placements & Dignity:
${planetLines.join("\n")}

Conjunctions:
${conjLines.join("\n")}

Key Aspects (only those landing on occupied houses):
${aspectLines.length ? aspectLines.join("\n") : "  (none significant)"}

Active Yogas:
${yogaLines.join("\n")}

Current Dasha Lord:
${dasha}
`.trim();
};

module.exports = { analyzeChart, formatAnalysisForPrompt };
