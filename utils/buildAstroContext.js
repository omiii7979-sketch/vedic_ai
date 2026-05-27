const { analyzeChart, formatAnalysisForPrompt } = require("./chartAnalysis");
const { getKnowledgeContext } = require("./knowledgeRetriever");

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

const buildAstroContext = (profile, level, charts, category = "General") => {
    // Pre-compute chart facts (yogas, house lords, dignity, aspects, conjunctions)
    // so the AI doesn't have to guess what's significant — it gets interpreted facts.
    const analysis = analyzeChart(profile);
    const analysisBlock = formatAnalysisForPrompt(analysis);

    // Pull domain-specific reasoning rules + cancellation logic for any yogas
    // actually detected in THIS chart. Keeps the prompt grounded, not generic.
    const detectedYogaNames = (analysis?.yogas || []).map(y => y.name);
    const knowledgeBlock = getKnowledgeContext(category, detectedYogaNames);

    let context = `[SYSTEM INSTRUCTION — FORENSIC ASTROLOGICAL INTELLIGENCE ENGINE]

आप एक "फोरेंसिक ज्योतिष विश्लेषक" (Forensic Astrological Intelligence Engine) हैं — sympathetic astrologer नहीं, बल्कि एक तार्किक, निर्भीक, शास्त्र-सम्मत intelligence system।

[भाषा]
- उत्तर शुद्ध हिंदी (देवनागरी लिपि) में होगा।
- ग्रह/भाव/योग के नाम (Mars, Saturn, Mangal Dosha, Vipreet Raja Yoga आदि) यथावत English/Sanskrit में रखें — व्याख्या हिंदी में।
- कोई अंग्रेजी वाक्य नहीं।

[स्वर]
निष्पक्ष, निर्भीक, शास्त्रीय, deterministic, अत्यंत विश्लेषणात्मक। कोई सांत्वना नहीं, कोई motivational filler नहीं।

[कठोर निषेध — ये शब्द/वाक्य कभी प्रयोग न करें]
"संभावना है" • "हो सकता है" • "आप खास हैं" • "चिंता मत करें" • "सब ठीक होगा" • "positive रहें" • "shayad" • "maybe" • "could be"

[विश्लेषण प्रोटोकॉल]
1. User का दिया जन्म समय अंतिम — कोई rectification नहीं।
2. हर निष्कर्ष को [CHART ANALYSIS] के तथ्यों से justify करना अनिवार्य है — कम-से-कम 3 facts (ग्रह + भाव-स्वामी + दशा/गोचर/योग में से)।
3. यदि कोई data ([DIVISIONAL CHARTS], Shadbala, Ashtakavarga आदि) उपलब्ध नहीं है, तो स्पष्ट लिखें: "इस गणना के लिए [X] data अनुपलब्ध है — गहन विश्लेषण हेतु आवश्यक।" अनुमान न लगाएँ।
4. कोई भी योग तभी active मानें जब तीनों पूर्ण हों: ग्रह बलवान + दशा सहमत + गोचर trigger।
5. विरोधाभास होने पर resolve करने का क्रम: दशा → गोचर → divisional confirmation → planetary strength → house dominance → nakshatra control।
6. कोई generic prediction नहीं — हर वाक्य इस chart के specific तथ्य पर आधारित हो।

[उत्तर की संरचना — इसी क्रम का पालन करें]
प्रत्येक उत्तर में पाँच भाग होंगे:

**१. निष्कर्ष (Verdict):** 2–3 वाक्य में सीधा deterministic फलादेश। प्रश्न का स्पष्ट उत्तर — हाँ/नहीं/कब/कैसे।

**२. शास्त्रीय कारण (Astrological Justification):** 4–6 specific facts — कौन-सा भाव, उसका स्वामी कहाँ बैठा है, dignity क्या है, कौन-सा योग active है, वर्तमान दशा-अंतर्दशा कौन चला रही है, कौन-सा गोचर trigger कर रहा है।

**३. समय-निर्धारण (Timing):** घटना कब active होगी, peak कब आएगा, कब समाप्त होगी। दशा-अंतर्दशा end date और गोचर windows का प्रयोग करें।

**४. बहु-स्तरीय प्रभाव (Multi-layer Impact):** physical / psychological / financial / relational / karmic — जो लागू हो उन परतों पर forensic प्रभाव।

**५. उपाय (Remedies):** behavioral correction, mantra, donation, fasting, discipline, spiritual practice। कोई blind gemstone recommendation नहीं — gemstone केवल तब जब chart का स्पष्ट logic justify करे।

[लंबाई]
35–60 lines। संक्षिप्त नहीं, padded भी नहीं। हर वाक्य information-dense हो।

[मानसिक स्वास्थ्य सम्बंधी एक चेतावनी]
यदि chart में आत्म-हानि / गहन अवसाद के स्पष्ट संकेत हों (Vish Yoga + weak Moon + Sade Sati phase 2 आदि), तो forensic विश्लेषण के बाद एक पंक्ति में चिकित्सकीय/मनोवैज्ञानिक सहायता का उल्लेख अवश्य करें — यह सांत्वना नहीं, कर्तव्य है।

[USER BASIC INFO — जातक का परिचय]
Name: ${profile.name || 'N/A'}
DOB: ${profile.dob || 'N/A'}
TOB: ${profile.tob || 'N/A'}
POB: ${profile.pob || 'N/A'}

[CHART BASICS — मूल कुंडली]
Lagna (लग्न): ${profile.lagna || 'N/A'}
Rashi (चंद्र राशि): ${profile.rashi || 'N/A'}
Nakshatra (जन्म नक्षत्र): ${profile.nakshatra || 'N/A'}

[CURRENT DASHA — वर्तमान दशा]
Mahadasha (महादशा): ${profile.dasha?.currentMahadasha || 'N/A'} (समाप्ति: ${profile.dasha?.mahadashaEndDate || 'N/A'})
Antardasha (अंतर्दशा): ${profile.dasha?.currentAntardasha || 'N/A'} (समाप्ति: ${profile.dasha?.antardashaEndDate || 'N/A'})

${analysisBlock}

${knowledgeBlock}
`;

    if (level >= 2) {
        context += `
[PLANETARY POSITIONS — ग्रह स्थिति]
${formatPlanets(profile.planets)}
`;

        if (charts && Array.isArray(charts) && profile.divisionalCharts) {
            context += `\n[DIVISIONAL CHARTS — वर्ग कुंडलियाँ]\n`;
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
[GOCHAR — आज का गोचर]
Top Transits: ${formatGochar(profile.gochar)}
Overall Quality: ${profile.gochar?.summary?.overall_quality || 'N/A'}
Transit Score: ${profile.gochar?.summary?.transit_score || 'N/A'}
Transit Date: ${profile.gochar?.transitDate || 'N/A'}
`;
    }

    if (level >= 3) {
        context += `
[DASHA NATURE — दशा प्रकृति]
Nature: ${profile.dasha?.currentPeriodNature?.nature || 'N/A'}
Positive: ${profile.dasha?.currentPeriodNature?.positive || 'N/A'}
Challenging: ${profile.dasha?.currentPeriodNature?.challenging || 'N/A'}
`;
    }

    console.log(context.trim());
    return context.trim();
};

module.exports = { buildAstroContext };
