const { moonposition, julian, solar, planetposition } = require("astronomia");

// ── NAKSHATRAS ────────────────────────────────────────────
const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira",
  "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati",
  "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishtha", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

// ── 12 RASHIS ─────────────────────────────────────────────
const RASHIS = [
  "Mesh", "Vrishabh", "Mithun", "Kark",
  "Simha", "Kanya", "Tula", "Vrischik",
  "Dhanu", "Makar", "Kumbh", "Meen"
];

// ── DASHA ORDER ───────────────────────────────────────────
const DASHA_ORDER = [
  { planet: "Ketu", years: 7 },
  { planet: "Shukra", years: 20 },
  { planet: "Surya", years: 6 },
  { planet: "Chandra", years: 10 },
  { planet: "Mangal", years: 7 },
  { planet: "Rahu", years: 18 },
  { planet: "Guru", years: 16 },
  { planet: "Shani", years: 19 },
  { planet: "Budha", years: 17 },
];

// ── NAKSHATRA → DASHA PLANET ──────────────────────────────
const NAKSHATRA_DASHA = [
  "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
  "Rahu", "Guru", "Shani", "Budha",
  "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
  "Rahu", "Guru", "Shani", "Budha",
  "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
  "Rahu", "Guru", "Shani", "Budha",
];

// ── AYANAMSA ──────────────────────────────────────────────
const AYANAMSA = 23.85;

// ── DATE HELPER ───────────────────────────────────────────
const addYearsToDate = (date, years) => {
  const totalDays = Math.round(years * 365.25);
  const result = new Date(date);
  result.setDate(result.getDate() + totalDays);
  return result;
};

// ── TOB PARSE ─────────────────────────────────────────────
const parseTime = (tob) => {
  let hours, minutes;
  
  // Handle "Unknown" time by defaulting to 12:00 PM (Noon)
  if (!tob || tob === "Unknown") {
    return { hours: 12, minutes: 0 };
  }

  if (tob.includes("PM") || tob.includes("AM")) {
    let [time, period] = tob.trim().split(" ");
    if (!time || !period) {
       // Fallback for cases like "10:30PM" (no space)
       period = tob.slice(-2);
       time = tob.slice(0, -2);
    }
    [hours, minutes] = time.split(":").map(Number);
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  } else {
    [hours, minutes] = tob.split(":").map(Number);
  }
  
  // Final fallback if parsing failed
  if (isNaN(hours)) hours = 12;
  if (isNaN(minutes)) minutes = 0;
  
  return { hours, minutes };
};

// ── LONGITUDE → RASHI ─────────────────────────────────────
const longitudeToRashi = (longitude) => {
  const normalized = ((longitude % 360) + 360) % 360;
  const vedicLon = (normalized - AYANAMSA + 360) % 360;
  return RASHIS[Math.floor(vedicLon / 30)];
};

// ── NAKSHATRA + RASHI MAPPING ─────────────────────────────
const getNakshatraRashi = (nakshatraIndex, pada) => {
  switch (nakshatraIndex) {
    case 2: return pada === 1 ? "Mesh" : "Vrishabh";
    case 4: return pada <= 2 ? "Vrishabh" : "Mithun";
    case 6: return pada === 4 ? "Kark" : "Mithun";
    case 11: return pada === 1 ? "Simha" : "Kanya";
    case 13: return pada <= 2 ? "Kanya" : "Tula";
    case 15: return pada === 4 ? "Vrischik" : "Tula";
    case 20: return pada === 1 ? "Dhanu" : "Makar";
    case 22: return pada <= 2 ? "Makar" : "Kumbh";
    case 24: return pada === 4 ? "Meen" : "Kumbh";
    default: return [
      "Mesh", "Mesh", "Mesh",
      "Vrishabh", "Vrishabh",
      "Mithun", "Mithun",
      "Kark", "Kark",
      "Simha", "Simha", "Kanya",
      "Kanya", "Kanya",
      "Tula", "Tula",
      "Vrischik", "Vrischik",
      "Dhanu", "Dhanu", "Makar",
      "Makar", "Kumbh",
      "Kumbh", "Meen",
      "Meen", "Meen",
    ][nakshatraIndex];
  }
};

// ── LAGNA CALCULATE ───────────────────────────────────────
const calculateLagna = (jd, hours, minutes) => {
  try {
    const T = (jd - 2451545.0) / 36525;
    const GMST = 280.46061837 + 360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T;
    const LST = ((GMST % 360) + 360) % 360;
    const lagnaLon = (LST + (hours + minutes / 60) * 15) % 360;
    const vedicLagna = (lagnaLon - AYANAMSA + 360) % 360;
    return RASHIS[Math.floor(vedicLagna / 30)];
  } catch (error) {
    console.error("Lagna calculation error:", error);
    return "N/A";
  }
};

// ── PLANETS CALCULATE ─────────────────────────────────────
const calculatePlanets = (jd) => {
  try {
    const moonCoords = moonposition.position(jd);
    let moonDeg = moonCoords.lon * (180 / Math.PI);
    moonDeg = ((moonDeg % 360) + 360) % 360;
    const moonVedic = (moonDeg - AYANAMSA + 360) % 360;

    const sunLon = (280.460 + 0.9856474 * (jd - 2451545.0)) % 360;
    const sunVedic = (sunLon - AYANAMSA + 360) % 360;

    const d = jd - 2451545.0;
    const marsLon = ((355.45 + 0.5240207766 * d) % 360 + 360) % 360;
    const mercLon = ((252.25 + 4.0923344368 * d) % 360 + 360) % 360;
    const jupLon = ((34.40 + 0.0830853001 * d) % 360 + 360) % 360;
    const venLon = ((181.98 + 1.6021302244 * d) % 360 + 360) % 360;
    const satLon = ((50.08 + 0.0334442282 * d) % 360 + 360) % 360;
    const rahuLon = ((125.04 - 0.0529538083 * d) % 360 + 360) % 360;

    return {
      sun: RASHIS[Math.floor((sunVedic) / 30)],
      moon: RASHIS[Math.floor(moonVedic / 30)],
      mars: RASHIS[Math.floor(((marsLon - AYANAMSA + 360) % 360) / 30)],
      mercury: RASHIS[Math.floor(((mercLon - AYANAMSA + 360) % 360) / 30)],
      jupiter: RASHIS[Math.floor(((jupLon - AYANAMSA + 360) % 360) / 30)],
      venus: RASHIS[Math.floor(((venLon - AYANAMSA + 360) % 360) / 30)],
      saturn: RASHIS[Math.floor(((satLon - AYANAMSA + 360) % 360) / 30)],
      rahu: RASHIS[Math.floor(((rahuLon - AYANAMSA + 360) % 360) / 30)],
      ketu: RASHIS[Math.floor((((rahuLon + 180) - AYANAMSA + 360) % 360) / 30)],
    };
  } catch (error) {
    console.error("Planets calculation error:", error);
    return {};
  }
};

// ── DASHA CALCULATE ───────────────────────────────────────
const calculateDasha = (dob, nakshatraIndex, moonLongitude) => {
  try {
    const birthDate = new Date(dob);
    const today = new Date();

    const birthDashaPlanet = NAKSHATRA_DASHA[nakshatraIndex];
    const positionInNakshatra = (moonLongitude % 13.333) / 13.333;
    const birthDashaYears = DASHA_ORDER.find(d => d.planet === birthDashaPlanet).years;
    const remainingYears = birthDashaYears * (1 - positionInNakshatra);
    const birthDashaIndex = DASHA_ORDER.findIndex(d => d.planet === birthDashaPlanet);

    let dashaList = [];
    let currentDate = new Date(birthDate);

    // ── Pehla incomplete dasha ────────────────────────────
    const firstEndDate = addYearsToDate(birthDate, remainingYears); // ← FIXED

    dashaList.push({
      planet: birthDashaPlanet,
      startDate: new Date(birthDate),
      endDate: new Date(firstEndDate),
    });

    currentDate = new Date(firstEndDate);

    // ── Bakich 8 dashas ───────────────────────────────────
    for (let i = 1; i < 9; i++) {
      const idx = (birthDashaIndex + i) % 9;
      const years = DASHA_ORDER[idx].years;
      const endDate = addYearsToDate(currentDate, years); // ← FIXED

      dashaList.push({
        planet: DASHA_ORDER[idx].planet,
        startDate: new Date(currentDate),
        endDate: new Date(endDate),
      });

      currentDate = new Date(endDate);
    }

    // ── Current Dasha find karo ───────────────────────────
    const currentDasha = dashaList.find(
      d => today >= d.startDate && today <= d.endDate
    );

    if (!currentDasha) return {
      currentMahadasha: "N/A",
      currentAntardasha: "N/A",
      mahadashaEndDate: "N/A",
      dashaList: [],
      antardashaList: [],
    };

    // ── Antardasha calculate karo ─────────────────────────
    const mahaYears = DASHA_ORDER.find(d => d.planet === currentDasha.planet).years;
    const mahaStart = currentDasha.startDate;
    const mahaEnd = currentDasha.endDate;
    const mahaStartIdx = DASHA_ORDER.findIndex(d => d.planet === currentDasha.planet);

    let antarList = [];
    let antarDate = new Date(mahaStart);

    for (let i = 0; i < 9; i++) {
      const idx = (mahaStartIdx + i) % 9;
      const antarYears = (DASHA_ORDER[idx].years / 120) * mahaYears;
      const antarEnd = addYearsToDate(antarDate, antarYears); // ← FIXED

      antarList.push({
        planet: DASHA_ORDER[idx].planet,
        startDate: new Date(antarDate),
        endDate: new Date(antarEnd),
      });

      antarDate = new Date(antarEnd);
    }

    const currentAntar = antarList.find(
      a => today >= a.startDate && today <= a.endDate
    );

    // ── Format karo ───────────────────────────────────────
    const formattedDashaList = dashaList.map((d) => ({
      planet: d.planet,
      startDate: d.startDate.toISOString().split("T")[0],
      endDate: d.endDate.toISOString().split("T")[0],
      years: DASHA_ORDER.find((o) => o.planet === d.planet)?.years || 0,
      isActive: today >= d.startDate && today <= d.endDate,
    }));

    const formattedAntarList = antarList.map((a) => ({
      planet: a.planet,
      startDate: a.startDate.toISOString().split("T")[0],
      endDate: a.endDate.toISOString().split("T")[0],
      isActive: today >= a.startDate && today <= a.endDate,
    }));

    return {
      currentMahadasha: currentDasha.planet,
      currentAntardasha: currentAntar ? currentAntar.planet : "N/A",
      mahadashaEndDate: mahaEnd.toISOString().split("T")[0],
      dashaList: formattedDashaList,
      antardashaList: formattedAntarList,
    };

  } catch (error) {
    console.error("Dasha calculation error:", error);
    return {
      currentMahadasha: "N/A",
      currentAntardasha: "N/A",
      mahadashaEndDate: "N/A",
      dashaList: [],
      antardashaList: [],
    };
  }
};

// ── MAIN FUNCTION ─────────────────────────────────────────
const calculateNakshatraAndRashi = (dob, tob) => {
  try {
    const { hours, minutes } = parseTime(tob);
    const date = new Date(dob);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = hours + minutes / 60;

    const jd = julian.CalendarGregorianToJD(year, month, day + hour / 24);

    const moonCoords = moonposition.position(jd);
    let moonDeg = moonCoords.lon * (180 / Math.PI);
    moonDeg = ((moonDeg % 360) + 360) % 360;
    const vedicLongitude = (moonDeg - AYANAMSA + 360) % 360;

    const nakshatraIndex = Math.floor(vedicLongitude / 13.333);
    const nakshatra = NAKSHATRAS[nakshatraIndex];

    const positionInNakshatra = vedicLongitude % 13.333;
    const pada = Math.floor(positionInNakshatra / 3.333) + 1;

    const rashi = getNakshatraRashi(nakshatraIndex, pada);
    const lagna = calculateLagna(jd, hours, minutes);
    const planets = calculatePlanets(jd);
    const dasha = calculateDasha(dob, nakshatraIndex, vedicLongitude);

    return { nakshatra, rashi, pada, lagna, planets, dasha };

  } catch (error) {
    console.error("Nakshatra calculation error:", error);
    return {
      nakshatra: "N/A",
      rashi: "N/A",
      pada: null,
      lagna: "N/A",
      planets: {},
      dasha: {
        currentMahadasha: "N/A",
        currentAntardasha: "N/A",
        mahadashaEndDate: "N/A",
        dashaList: [],
        antardashaList: [],
      },
    };
  }
};

module.exports = { calculateNakshatraAndRashi };