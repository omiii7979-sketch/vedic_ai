// ── GUNA MILAN - 8 KOOTA ALGORITHM ───────────────────────

// Nakshatra Lord (Dasha planet)
const NAKSHATRA_LORD = [
    "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
    "Rahu", "Guru", "Shani", "Budha",
    "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
    "Rahu", "Guru", "Shani", "Budha",
    "Ketu", "Shukra", "Surya", "Chandra", "Mangal",
    "Rahu", "Guru", "Shani", "Budha",
];

// Nakshatra → Rashi index (0-11)
const NAKSHATRA_RASHI = [
    0, 0, 0, 1, 1, 2, 2, 3, 3,
    4, 4, 5, 5, 5, 6, 6, 7, 7,
    8, 8, 9, 9, 10, 10, 11, 11, 11
];

// Varna (1 point)
const VARNA = {
    "Mesh": 3, "Vrishabh": 2, "Mithun": 4, "Kark": 4,
    "Simha": 3, "Kanya": 2, "Tula": 2, "Vrischik": 3,
    "Dhanu": 1, "Makar": 1, "Kumbh": 1, "Meen": 1
};

// Vashya groups
const VASHYA = {
    "Mesh": "Chatushpad", "Vrishabh": "Chatushpad",
    "Mithun": "Manav", "Kark": "Jalchar",
    "Simha": "Vanchar", "Kanya": "Manav",
    "Tula": "Manav", "Vrischik": "Keeta",
    "Dhanu": "Manav", "Makar": "Jalchar",
    "Kumbh": "Manav", "Meen": "Jalchar"
};

// Yoni (14 animals)
const YONI = [
    "Ashwa", "Gaja", "Mesh", "Sarpa", "Shwan",
    "Marjar", "Mushak", "Gau", "Mahish", "Vyaghra",
    "Mrig", "Vanara", "Nakul", "Simha",
    "Ashwa", "Gaja", "Mesh", "Sarpa", "Shwan",
    "Marjar", "Mushak", "Gau", "Mahish", "Vyaghra",
    "Mrig", "Vanara"
];

// Yoni enemies
const YONI_ENEMY = {
    "Ashwa": "Mahish", "Mahish": "Ashwa",
    "Gaja": "Simha", "Simha": "Gaja",
    "Mesh": "Vanara", "Vanara": "Mesh",
    "Sarpa": "Nakul", "Nakul": "Sarpa",
    "Shwan": "Mrig", "Mrig": "Shwan",
    "Marjar": "Mushak", "Mushak": "Marjar",
    "Gau": "Vyaghra", "Vyaghra": "Gau",
    "Mahish": "Ashwa",
};

// Gana
const GANA = [
    "Deva", "Manav", "Rakshasa", "Deva", "Deva",
    "Manav", "Deva", "Deva", "Rakshasa",
    "Rakshasa", "Manav", "Manav", "Manav", "Rakshasa",
    "Rakshasa", "Rakshasa", "Deva", "Manav", "Rakshasa",
    "Manav", "Manav", "Deva", "Deva", "Manav",
    "Deva", "Deva", "Deva"
];

// Nadi
const NADI = [
    "Aadi", "Madhya", "Antya", "Antya", "Madhya",
    "Aadi", "Aadi", "Madhya", "Antya",
    "Antya", "Madhya", "Aadi", "Aadi", "Madhya",
    "Antya", "Antya", "Madhya", "Aadi",
    "Aadi", "Madhya", "Antya", "Antya", "Madhya",
    "Aadi", "Aadi", "Madhya", "Antya"
];

// Planet friendship
const PLANET_FRIENDS = {
    "Surya": { friends: ["Chandra", "Mangal", "Guru"], enemies: ["Shukra", "Shani"], neutral: ["Budha"] },
    "Chandra": { friends: ["Surya", "Budha"], enemies: [], neutral: ["Mangal", "Guru", "Shukra", "Shani"] },
    "Mangal": { friends: ["Surya", "Chandra", "Guru"], enemies: ["Budha"], neutral: ["Shukra", "Shani"] },
    "Budha": { friends: ["Surya", "Shukra"], enemies: ["Chandra"], neutral: ["Mangal", "Guru", "Shani"] },
    "Guru": { friends: ["Surya", "Chandra", "Mangal"], enemies: ["Budha", "Shukra"], neutral: ["Shani"] },
    "Shukra": { friends: ["Budha", "Shani"], enemies: ["Surya", "Chandra"], neutral: ["Mangal", "Guru"] },
    "Shani": { friends: ["Budha", "Shukra"], enemies: ["Surya", "Chandra", "Mangal"], neutral: ["Guru"] },
    "Rahu": { friends: ["Shukra", "Shani"], enemies: ["Surya", "Chandra", "Mangal"], neutral: ["Budha", "Guru"] },
    "Ketu": { friends: ["Mangal", "Shukra"], enemies: ["Surya", "Chandra"], neutral: ["Budha", "Guru", "Shani"] },
};

// ── 1. VARNA ──────────────────────────────────────────────
const calculateVarna = (boyRashi, girlRashi) => {
    const boyVarna = VARNA[boyRashi] || 1;
    const girlVarna = VARNA[girlRashi] || 1;
    const score = boyVarna >= girlVarna ? 1 : 0;
    return {
        name: "Varna",
        score,
        max: 1,
        status: score === 1 ? "Excellent" : "Poor",
    };
};

// ── 2. VASHYA ─────────────────────────────────────────────
const calculateVashya = (boyRashi, girlRashi) => {
    const boyGroup = VASHYA[boyRashi];
    const girlGroup = VASHYA[girlRashi];
    let score = 0;
    if (boyGroup === girlGroup) score = 2;
    else if (
        (boyGroup === "Manav" && girlGroup === "Chatushpad") ||
        (boyGroup === "Jalchar" && girlGroup === "Manav")
    ) score = 1;
    return {
        name: "Vashya",
        score,
        max: 2,
        status: score === 2 ? "Good" : score === 1 ? "Average" : "Poor",
    };
};

// ── 3. TARA ───────────────────────────────────────────────
const calculateTara = (boyNakshatra, girlNakshatra) => {
    const count = ((girlNakshatra - boyNakshatra + 27) % 27) + 1;
    const tara = ((count - 1) % 9) + 1;
    const goodTaras = [2, 4, 6, 8, 9];
    const score = goodTaras.includes(tara) ? 3 : 0;
    return {
        name: "Tara",
        score,
        max: 3,
        status: score === 3 ? "Good" : "Average",
    };
};

// ── 4. YONI ───────────────────────────────────────────────
const calculateYoni = (boyNakshatra, girlNakshatra) => {
    const boyYoni = YONI[boyNakshatra];
    const girlYoni = YONI[girlNakshatra];
    let score = 0;
    if (boyYoni === girlYoni) score = 4;
    else if (YONI_ENEMY[boyYoni] === girlYoni) score = 0;
    else score = 2;
    return {
        name: "Yoni",
        score,
        max: 4,
        status: score === 4 ? "Good" : score === 2 ? "Average" : "Poor",
    };
};

// ── 5. GRAHA MAITRI ───────────────────────────────────────
const calculateMaitri = (boyNakshatra, girlNakshatra) => {
    const boyLord = NAKSHATRA_LORD[boyNakshatra];
    const girlLord = NAKSHATRA_LORD[girlNakshatra];

    const boyRel = PLANET_FRIENDS[boyLord] || { friends: [], enemies: [], neutral: [] };
    const girlRel = PLANET_FRIENDS[girlLord] || { friends: [], enemies: [], neutral: [] };

    const boyToGirl = boyRel.friends.includes(girlLord) ? "friend" :
        boyRel.enemies.includes(girlLord) ? "enemy" : "neutral";
    const girlToBoy = girlRel.friends.includes(boyLord) ? "friend" :
        girlRel.enemies.includes(boyLord) ? "enemy" : "neutral";

    let score = 0;
    if (boyToGirl === "friend" && girlToBoy === "friend") score = 5;
    else if (boyToGirl === "friend" && girlToBoy === "neutral") score = 4;
    else if (boyToGirl === "neutral" && girlToBoy === "friend") score = 4;
    else if (boyToGirl === "neutral" && girlToBoy === "neutral") score = 3;
    else if (boyToGirl === "friend" && girlToBoy === "enemy") score = 2;
    else if (boyToGirl === "enemy" && girlToBoy === "friend") score = 1;
    else score = 0;

    return {
        name: "Maitri",
        score,
        max: 5,
        status: score >= 4 ? "Good" : score >= 2 ? "Average" : "Critical",
    };
};

// ── 6. GANA ───────────────────────────────────────────────
const calculateGana = (boyNakshatra, girlNakshatra) => {
    const boyGana = GANA[boyNakshatra];
    const girlGana = GANA[girlNakshatra];

    let score = 0;
    if (boyGana === girlGana) score = 6;
    else if (boyGana === "Deva" && girlGana === "Manav") score = 5;
    else if (boyGana === "Manav" && girlGana === "Deva") score = 4;
    else if (boyGana === "Deva" && girlGana === "Rakshasa") score = 1;
    else if (boyGana === "Rakshasa" && girlGana === "Deva") score = 1;
    else score = 0;

    return {
        name: "Gana",
        score,
        max: 6,
        status: score >= 5 ? "Good" : score >= 3 ? "Average" : "Critical",
    };
};

// ── 7. BHAKOOT ────────────────────────────────────────────
const calculateBhakoot = (boyRashiIdx, girlRashiIdx) => {
    const pos = ((boyRashiIdx - girlRashiIdx + 12) % 12) + 1;
    const badPositions = [2, 5, 6, 8, 9, 12];
    const score = badPositions.includes(pos) ? 0 : 7;
    return {
        name: "Bhakoot",
        score,
        max: 7,
        status: score === 7 ? "Good" : "Poor",
    };
};

// ── 8. NADI ───────────────────────────────────────────────
const calculateNadi = (boyNakshatra, girlNakshatra) => {
    const boyNadi = NADI[boyNakshatra];
    const girlNadi = NADI[girlNakshatra];
    const score = boyNadi !== girlNadi ? 8 : 0;
    return {
        name: "Nadi",
        score,
        max: 8,
        status: score === 8 ? "Good" : "Critical",
        nadiDosh: score === 0,
    };
};

// ── MANGLIK CHECK ─────────────────────────────────────────
const checkManglik = (nakshatraIdx) => {
    // Approximate - Mars in 1,4,7,8,12 houses
    // Based on nakshatra position
    const manglikNakshatras = [0, 3, 8, 11, 17, 20, 23];
    return manglikNakshatras.includes(nakshatraIdx % 27);
};

// ── RESULT STATUS ─────────────────────────────────────────
const getResultText = (totalScore) => {
    if (totalScore >= 33) return "Excellent Match";
    if (totalScore >= 28) return "Very Good Match";
    if (totalScore >= 24) return "Good Match";
    if (totalScore >= 18) return "Average Match";
    return "Poor Match";
};

// ── STRENGTHS & CHALLENGES ────────────────────────────────
const getStrengthsAndChallenges = (gunas) => {
    const strengths = [];
    const challenges = [];

    gunas.forEach(g => {
        if (g.score === g.max) {
            if (g.name === "Nadi") strengths.push("Excellent health compatibility");
            if (g.name === "Bhakoot") strengths.push("Strong emotional bond");
            if (g.name === "Gana") strengths.push("Compatible temperament");
            if (g.name === "Maitri") strengths.push("Strong mental compatibility");
            if (g.name === "Yoni") strengths.push("Excellent physical attraction");
        }
        if (g.score === 0) {
            if (g.name === "Nadi") challenges.push("Nadi Dosh - health concerns");
            if (g.name === "Bhakoot") challenges.push("Emotional compatibility issues");
            if (g.name === "Maitri") challenges.push("Mental compatibility gaps");
            if (g.name === "Gana") challenges.push("Temperament differences");
        }
    });

    if (strengths.length === 0) strengths.push("Shared values", "Compatible lifestyle");
    if (challenges.length === 0) challenges.push("Communication needs attention");

    return { strengths, challenges };
};

// ── MAIN FUNCTION ─────────────────────────────────────────
const calculateGunaMilan = (boyNakshatraIdx, girlNakshatraIdx) => {
    const boyRashiIdx = NAKSHATRA_RASHI[boyNakshatraIdx];
    const girlRashiIdx = NAKSHATRA_RASHI[girlNakshatraIdx];

    const boyRashi = [
        "Mesh", "Vrishabh", "Mithun", "Kark", "Simha", "Kanya",
        "Tula", "Vrischik", "Dhanu", "Makar", "Kumbh", "Meen"
    ][boyRashiIdx];

    const girlRashi = [
        "Mesh", "Vrishabh", "Mithun", "Kark", "Simha", "Kanya",
        "Tula", "Vrischik", "Dhanu", "Makar", "Kumbh", "Meen"
    ][girlRashiIdx];

    const gunas = [
        calculateVarna(boyRashi, girlRashi),
        calculateVashya(boyRashi, girlRashi),
        calculateTara(boyNakshatraIdx, girlNakshatraIdx),
        calculateYoni(boyNakshatraIdx, girlNakshatraIdx),
        calculateMaitri(boyNakshatraIdx, girlNakshatraIdx),
        calculateGana(boyNakshatraIdx, girlNakshatraIdx),
        calculateBhakoot(boyRashiIdx, girlRashiIdx),
        calculateNadi(boyNakshatraIdx, girlNakshatraIdx),
    ];

    const totalScore = gunas.reduce((sum, g) => sum + g.score, 0);
    const nadiDosh = gunas.find(g => g.name === "Nadi")?.nadiDosh || false;

    const boyManglik = checkManglik(boyNakshatraIdx);
    const girlManglik = checkManglik(girlNakshatraIdx);
    let manglik = "No";
    if (boyManglik && girlManglik) manglik = "No"; // cancel
    else if (boyManglik || girlManglik) manglik = "Moderate";

    const { strengths, challenges } = getStrengthsAndChallenges(gunas);

    return {
        score: totalScore,
        maxScore: 36,
        resultText: getResultText(totalScore),
        gunas,
        doshas: { manglik, nadiDosh },
        strengths,
        challenges,
    };
};

module.exports = { calculateGunaMilan };