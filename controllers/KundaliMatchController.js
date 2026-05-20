


const AstroProfile = require("../models/AstroProfile");
const KundaliMatch = require("../models/KundaliMatch");
const { calculateGunaMilan } = require("../utils/gunaMilan");
const { calculateNakshatraAndRashi } = require("../utils/nakshatraCalculator");

// ── NAKSHATRA name → index map ─────────────────────────────
const NAKSHATRA_LIST = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira",
  "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati",
  "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishtha", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const getNakshatraIndex = (name) => {
  const idx = NAKSHATRA_LIST.findIndex(
    (n) => n.toLowerCase() === (name || "").toLowerCase()
  );
  return idx >= 0 ? idx : 0; // default 0 if not found
};

// ─────────────────────────────────────────────────────────────
// POST /api/kundali-match/calculate
// Body: { girlName, girlDob, girlTob, girlPob, girlNakshatraIdx? }
// ─────────────────────────────────────────────────────────────
exports.calculateMatch = async (req, res) => {

  console.log("➡️ calculateMatch called!", JSON.stringify(req.body));
  try {
    const userId = req.user._id;

    // 1. Fetch logged-in user's astro profile
    const profile = await AstroProfile.findOne({ user: userId });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Your astro profile not found. Please complete your profile first.",
      });
    }

    const {
      girlName, girlDob, girlTob, girlPob,
      girlCountryCode, girlNakshatraIdx
    } = req.body;

    if (!girlName || !girlDob) {
      return res.status(400).json({
        success: false,
        message: "Partner name and date of birth are required.",
      });
    }

    // 2. Parse girl's birth data
    const [girlYear, girlMonth, girlDay] = girlDob.split("-").map(Number);
    let girlHour = 0, girlMinute = 0;

    if (girlTob && girlTob !== "Unknown") {
      if (girlTob.includes("AM") || girlTob.includes("PM")) {
        const [time, period] = girlTob.trim().split(" ");
        let [h, m] = time.split(":").map(Number);
        if (period === "PM" && h !== 12) h += 12;
        if (period === "AM" && h === 12) h = 0;
        girlHour = h; girlMinute = m;
      } else {
        const [h, m] = girlTob.split(":").map(Number);
        girlHour = h; girlMinute = m;
      }
    }

    // 3. Parse boy's birth data from profile
    const boyDob = profile.dob;
    const boyTob = profile.tob;
    const [boyYear, boyMonth, boyDay] = new Date(boyDob)
      .toISOString().split("T")[0].split("-").map(Number);
    let boyHour = 0, boyMinute = 0;

    if (boyTob && boyTob !== "Unknown") {
      if (boyTob.includes("AM") || boyTob.includes("PM")) {
        const [time, period] = boyTob.trim().split(" ");
        let [h, m] = time.split(":").map(Number);
        if (period === "PM" && h !== 12) h += 12;
        if (period === "AM" && h === 12) h = 0;
        boyHour = h; boyMinute = m;
      } else {
        const [h, m] = boyTob.split(":").map(Number);
        boyHour = h; boyMinute = m;
      }
    }

    // 4. Call astrology-api.io Kundli Matching API
    const axios = require("axios");
    const payload = {
      groom: {
        name: profile.name,
        birth_data: {
          year: boyYear, month: boyMonth, day: boyDay,
          hour: boyHour, minute: boyMinute,
          city: profile.pob || "Delhi",
          country_code: profile.calculation_info?.location?.country_code || "IN"
        }
      },
      bride: {
        name: girlName,
        birth_data: {
          year: girlYear, month: girlMonth, day: girlDay,
          hour: girlHour, minute: girlMinute,
          city: girlPob || "Delhi",
          country_code: girlCountryCode || "IN"
        }
      },
      options: { ayanamsa: "lahiri" },
      include_manglik: true
    };

    const apiResponse = await axios.post(
      "https://api.astrology-api.io/api/v3/vedic/kundli-matching",
      payload,
      {
        headers: {
          "Authorization": `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
          "Content-Type": "application/json"
        },
        timeout: 15000
      }
    );

    const data = apiResponse.data.data;

    // 5. Map API response to our format
    const gunas = (data.kutas || []).map(k => ({
      name: k.name,
      score: k.score,
      max: k.max,
      status: k.score === k.max ? "Good" : k.score === 0 ? "Poor" : "Average",
      description: k.description,
      aspect: k.aspect,
    }));

    const nadiDosh = (data.kutas || []).find(k => k.name === "Nadi")?.score === 0;
    const manglikAnalysis = data.manglik_analysis || {};
    let manglik = "No";
    if (manglikAnalysis.groom?.is_manglik && manglikAnalysis.bride?.is_manglik) {
      manglik = manglikAnalysis.compatible ? "No" : "Both Manglik";
    } else if (manglikAnalysis.groom?.is_manglik || manglikAnalysis.bride?.is_manglik) {
      manglik = "Moderate";
    }

    // Build strengths and challenges
    const strengths = [];
    const challenges = [];
    (data.kutas || []).forEach(k => {
      if (k.score === k.max) {
        if (k.name === "Nadi") strengths.push("Excellent health compatibility");
        if (k.name === "Bhakoot") strengths.push("Strong emotional bond");
        if (k.name === "Gana") strengths.push("Compatible temperament");
        if (k.name === "Graha Maitri") strengths.push("Strong mental compatibility");
        if (k.name === "Yoni") strengths.push("Excellent physical attraction");
        if (k.name === "Tara") strengths.push("Mutual health and longevity support");
      }
      if (k.score === 0) {
        if (k.name === "Nadi") challenges.push("Nadi Dosh - health concerns");
        if (k.name === "Bhakoot") challenges.push("Emotional compatibility issues");
        if (k.name === "Graha Maitri") challenges.push("Mental compatibility gaps");
        if (k.name === "Gana") challenges.push("Temperament differences");
      }
    });

    if (strengths.length === 0) strengths.push("Shared values", "Compatible lifestyle");
    if (challenges.length === 0) challenges.push("Communication needs attention");

    // 6. Return result (don't save yet — user will call /save)
    return res.status(200).json({
      success: true,
      data: {
        // Existing fields
        boyName: profile.name,
        boyNakshatra: profile.nakshatra,
        boyNakshatraIdx: getNakshatraIndex(profile.nakshatra),
        girlName,
        girlDob,
        girlTob: girlTob || "",
        girlPob: girlPob || "",
        girlNakshatra: data.bride_details?.nakshatra || "N/A",
        girlNakshatraIdx: girlNakshatraIdx || 0,
        girlCountryCode: girlCountryCode || "IN",
        score: data.total_score,
        maxScore: data.max_score,
        resultText: data.verdict,
        gunas,
        doshas: { manglik, nadiDosh },
        strengths,
        challenges,

        // NEW fields from API
        percentage: data.percentage,
        verdict: data.verdict,
        verdictDetail: data.verdict_detail,
        groomDetails: data.groom_details,
        brideDetails: data.bride_details,
        manglikAnalysis: data.manglik_analysis,
        apiDoshas: data.doshas || [],
      },
    });

  } catch (error) {
    console.error("calculateMatch error:", error);

    // Fallback to local Guna Milan
    try {
      const userId = req.user._id;
      const profile = await AstroProfile.findOne({ user: userId });
      const { girlName, girlDob, girlTob, girlPob, girlNakshatraIdx } = req.body;

      const boyNakshatraIdx = getNakshatraIndex(profile.nakshatra);
      let partnerNakshatraIdx = girlNakshatraIdx || 0;

      if (!girlNakshatraIdx && girlDob && girlTob) {
        const calculated = calculateNakshatraAndRashi(girlDob, girlTob);
        partnerNakshatraIdx = getNakshatraIndex(calculated.nakshatra);
      }

      const result = calculateGunaMilan(boyNakshatraIdx, partnerNakshatraIdx);

      return res.status(200).json({
        success: true,
        data: {
          boyName: profile.name,
          boyNakshatra: profile.nakshatra,
          boyNakshatraIdx,
          girlName, girlDob,
          girlTob: girlTob || "",
          girlPob: girlPob || "",
          girlNakshatra: NAKSHATRA_LIST[partnerNakshatraIdx],
          girlNakshatraIdx: partnerNakshatraIdx,
          ...result,
        },
      });
    } catch (fallbackError) {
      return res.status(500).json({
        success: false,
        message: "Error calculating kundali match",
        error: error.message,
      });
    }
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/kundali-match/save
// Body: full match result object returned from /calculate
// ─────────────────────────────────────────────────────────────
exports.saveMatch = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      boyName, boyNakshatra, boyNakshatraIdx,
      girlName, girlDob, girlTob, girlPob,
      girlNakshatra, girlNakshatraIdx, girlCountryCode,
      score, maxScore, resultText, gunas, doshas,
      strengths, challenges,
      // NEW fields
      percentage, verdict, verdictDetail,
      groomDetails, brideDetails,
      manglikAnalysis, apiDoshas,
    } = req.body;

    if (!boyName || !girlName || score === undefined) {
      return res.status(400).json({
        success: false,
        message: "Incomplete match data.",
      });
    }

    const match = new KundaliMatch({
      user: userId,
      boyName, boyNakshatra, boyNakshatraIdx,
      girlName, girlDob, girlTob, girlPob,
      girlNakshatra, girlNakshatraIdx,
      girlCountryCode: girlCountryCode || "IN",
      score, maxScore: maxScore || 36,
      resultText, gunas, doshas, strengths, challenges,
      // NEW fields
      percentage,
      verdict,
      verdictDetail,
      groomDetails,
      brideDetails,
      manglikAnalysis,
      apiDoshas: apiDoshas || [],
    });

    await match.save();

    return res.status(201).json({
      success: true,
      message: "Match saved successfully.",
      match,
    });

  } catch (error) {
    console.error("saveMatch error:", error);
    res.status(500).json({
      success: false,
      message: "Error saving match",
      error: error.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/kundali-match/history
// ─────────────────────────────────────────────────────────────
exports.getHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const matches = await KundaliMatch.find({ user: userId })
      .sort({ createdAt: -1 })
      .select("_id boyName girlName score maxScore resultText doshas createdAt");

    return res.status(200).json({
      success: true,
      history: matches.map((m) => ({
        id: m._id,
        name: `${m.boyName} & ${m.girlName}`,
        score: `${m.score} / ${m.maxScore}`,
        resultText: m.resultText,
        doshas: m.doshas,
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    console.error("getHistory error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching match history",
      error: error.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/kundali-match/:id
// ─────────────────────────────────────────────────────────────
exports.getMatchById = async (req, res) => {
  try {
    const match = await KundaliMatch.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!match) {
      return res.status(404).json({ success: false, message: "Match not found." });
    }
    return res.status(200).json({ success: true, match });
  } catch (error) {
    console.error("getMatchById error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching match",
      error: error.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/kundali-match/:id
// ─────────────────────────────────────────────────────────────
exports.deleteMatch = async (req, res) => {
  try {
    const match = await KundaliMatch.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!match) {
      return res.status(404).json({ success: false, message: "Match not found." });
    }
    return res.status(200).json({
      success: true,
      message: "Match deleted successfully.",
    });
  } catch (error) {
    console.error("deleteMatch error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting match",
      error: error.message,
    });
  }
};
