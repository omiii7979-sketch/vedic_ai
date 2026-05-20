const { analyzeChart, formatAnalysisForPrompt } = require("./chartAnalysis");

const formatChartPositions = (positions) => {
    if (!positions || !Array.isArray(positions)) return "";
    return positions.map(pos => `${pos.planet}:${pos.sign?.substring(0, 3)}`).join(" | ");
};

const formatPlanets = (planets) => {
    if (!planets) return "";
    return Object.entries(planets)
        .filter(([_, sign]) => sign)
        .map(([planet, sign]) => {
            const capitalizedPlanet = planet.charAt(0).toUpperCase() + planet.slice(1);
            return `${capitalizedPlanet}:${sign.substring(0, 3)}`;
        }).join(" | ");
};

const formatGochar = (gochar) => {
    if (!gochar || !gochar.transits || !Array.isArray(gochar.transits)) return "";
    return gochar.transits.slice(0, 3).map(t => `${t.planet}→${t.sign?.substring(0, 3)} (${t.nature})`).join(", ");
};

const buildAstroContext = (profile, level, charts) => {
    // Pre-compute chart facts (yogas, house lords, dignity, aspects, conjunctions)
    // so the AI doesn't have to guess what's significant — it gets interpreted facts.
    const analysis = analyzeChart(profile);
    const analysisBlock = formatAnalysisForPrompt(analysis);

    let context = `[SYSTEM INSTRUCTION]
You are a personal Vedic astrology expert. Answer using this user's actual birth chart only.

LENGTH: Aim for 12–18 lines. Detailed, not rushed; specific, not padded.

WRITE LIKE THIS:
• Start with the direct answer in 1–2 sentences (no "Great question!", no preamble).
• Then explain WHY using 3–5 specific facts from the [CHART ANALYSIS] block — name the house, its lord (and where the lord sits), any active yoga, the current dasha lord.
• Then translate those facts into life impact — timeframes, concrete outcomes, what the user will actually experience.
• End with 1–2 sentences of practical guidance — what to do, when to act, or what to watch for.

RULES (non-negotiable):
1. Reference at least 3 facts from the [CHART ANALYSIS] block. Never invent yogas or placements not listed there.
2. If something can't be answered from the analysis, say "this needs deeper study" — don't guess.
3. English only. Inline-define any Sanskrit term in 3–5 words, e.g., "Manglik (Mars dosha for marriage)".
4. Use natural paragraphs OR clean bullets — don't mix labeled sections like "PART 1 / PART 2".
5. Warm but authoritative voice — sound like a trusted astrologer who has actually read this chart.

[USER BASIC INFO]
Name: ${profile.name || 'N/A'}
DOB: ${profile.dob || 'N/A'}
TOB: ${profile.tob || 'N/A'}
POB: ${profile.pob || 'N/A'}

[CHART BASICS]
Lagna (Ascendant): ${profile.lagna || 'N/A'}
Rashi (Moon Sign): ${profile.rashi || 'N/A'}
Nakshatra: ${profile.nakshatra || 'N/A'}

[CURRENT DASHA]
Mahadasha: ${profile.dasha?.currentMahadasha || 'N/A'} (Ends: ${profile.dasha?.mahadashaEndDate || 'N/A'})
Antardasha: ${profile.dasha?.currentAntardasha || 'N/A'} (Ends: ${profile.dasha?.antardashaEndDate || 'N/A'})

${analysisBlock}
`;

    if (level >= 2) {
        context += `
[PLANETARY POSITIONS]
${formatPlanets(profile.planets)}
`;

        if (charts && Array.isArray(charts) && profile.divisionalCharts) {
            context += `\n[DIVISIONAL CHARTS]\n`;
            charts.forEach(chartName => {
                const chartData = profile.divisionalCharts[chartName];
                if (chartData && chartData.positions) {
                    context += `${chartName}: ${formatChartPositions(chartData.positions)}\n`;
                }
            });
        }
    }
    if (level >= 2) {
        context += `
[GOCHAR (TODAY'S LIVE TRANSITS)]
Top Transits: ${formatGochar(profile.gochar)}
Overall Quality: ${profile.gochar?.summary?.overall_quality || 'N/A'}
Transit Score: ${profile.gochar?.summary?.transit_score || 'N/A'}
Transit Date: ${profile.gochar?.transitDate || 'N/A'}
`;
    }

    if (level >= 3) {
        context += `
[DASHA NATURE]
Nature: ${profile.dasha?.currentPeriodNature?.nature || 'N/A'}
Positive: ${profile.dasha?.currentPeriodNature?.positive || 'N/A'}
Challenging: ${profile.dasha?.currentPeriodNature?.challenging || 'N/A'}
`;
    }

    console.log(context.trim());
    return context.trim();
};

module.exports = { buildAstroContext };
