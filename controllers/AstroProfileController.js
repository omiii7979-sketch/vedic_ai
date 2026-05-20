const AstroProfile = require("../models/AstroProfile");
const { calculateNakshatraAndRashi } = require("../utils/nakshatraCalculator");
const { generateChartImages } = require("../utils/generateChartImages");

// Create or Update Astro Profile
exports.createOrUpdateAstroProfile = async (req, res) => {
  try {
    const {
      name,
      gender,
      dob,
      tob,
      pob,
      avatar,
      chartStyle,
      appLanguage,
    } = req.body;

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    const userId = req.user._id;
    const formattedGender = gender ? gender.toLowerCase() : undefined;

    if (dob && isNaN(new Date(dob).getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid Date of Birth format"
      });
    }

    // Fetch existing profile up-front so we can detect whether the
    // birth fields (dob/tob/pob) actually changed. If they haven't, we skip
    // the slow astrology + Python regeneration entirely.
    const existingProfile = await AstroProfile.findOne({ user: userId });

    const isNewProfile = !existingProfile;
    const birthFieldsChanged = !!existingProfile && (
      (dob && new Date(dob).getTime() !== new Date(existingProfile.dob).getTime()) ||
      (tob && tob !== existingProfile.tob) ||
      (pob && pob !== existingProfile.pob)
    );
    const shouldRegenerate = (isNewProfile || birthFieldsChanged) && !!dob && !!tob;

    console.log(`Profile update: isNew=${isNewProfile}, birthChanged=${birthFieldsChanged}, regen=${shouldRegenerate}`);

    // Auto calculate
    let calculated = {
      nakshatra: "N/A",
      rashi: "N/A",
      lagna: "N/A",
      planets: {},
      dasha: {
        currentMahadasha: "N/A",
        currentAntardasha: "N/A",
        mahadashaEndDate: "N/A",
        dashaList: [],
        antardashaList: [],
      }
    };

    if (shouldRegenerate) {
      try {
        const axios = require("axios");
        const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

        const [year, month, day] = dob.split("-").map(Number);
        let hour = 0, minute = 0;

        // Parse time (supports 12hr and 24hr)
        if (tob && tob !== "Unknown") {
          if (tob.includes("AM") || tob.includes("PM")) {
            const [time, period] = tob.trim().split(" ");
            let [h, m] = time.split(":").map(Number);
            if (period === "PM" && h !== 12) h += 12;
            if (period === "AM" && h === 12) h = 0;
            hour = h; minute = m;
          } else {
            const [h, m] = tob.split(":").map(Number);
            hour = h; minute = m;
          }
        }

        const payload = {
          subject: {
            name: name || "User",
            birth_data: {
              year, month, day, hour, minute,
              city: pob || "Delhi",
              country_code: req.body.country_code || "IN"
            }
          },
          options: { ayanamsa: "lahiri", language: "en" }
        };


        //  To avoid API rate limits, 4 API calls are triggered together — 
        // if there’s no delay, it may result in a 429 Too Many Requests error.
        await delay(1000); // 1 second wait

        const apiResponse = await axios.post(
          "https://api.astrology-api.io/api/v3/vedic/birth-details",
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

        // Rashi short → full name mapping (Vedic names)
        const RASHI_MAP = {
          "Ari": "Mesh",
          "Tau": "Vrishabh",
          "Gem": "Mithun",
          "Can": "Kark",
          "Leo": "Simha",
          "Vir": "Kanya",
          "Lib": "Tula",
          "Sco": "Vrischik",
          "Sag": "Dhanu",
          "Cap": "Makar",
          "Aqu": "Kumbh",
          "Pis": "Meen"
        };

        const getRashi = (short) => RASHI_MAP[short] || short || "N/A";

        // Map API response to our format
        const planetsArr = data.planets || [];
        const planetsObj = {};
        planetsArr.forEach(p => {
          planetsObj[p.planet.toLowerCase()] = getRashi(p.rashi) || "N/A";
        });

        // ── DASHAS FIELDS ──
        calculated = {
          nakshatra: data.nakshatra || "N/A",
          rashi: getRashi(data.moon_sign) || "N/A",
          lagna: getRashi(data.ascendant?.rashi) || "N/A",
          planets: {
            sun: planetsObj["sun"] || "N/A",
            moon: planetsObj["moon"] || "N/A",
            mars: planetsObj["mars"] || "N/A",
            mercury: planetsObj["mercury"] || "N/A",
            jupiter: planetsObj["jupiter"] || "N/A",
            venus: planetsObj["venus"] || "N/A",
            saturn: planetsObj["saturn"] || "N/A",
            rahu: planetsObj["rahu"] || "N/A",
            ketu: planetsObj["ketu"] || "N/A",
          },
          // ── DASHA FIELDS (KEEP IF YOU NEED) ──
          dasha: {
            currentMahadasha: "N/A",
            currentAntardasha: "N/A",
            mahadashaEndDate: "N/A",
            dashaList: [],
            antardashaList: [],
          },

          // ── NEW FIELDS FROM API ── 
          planetsDetail: data.planets || [],
          ascendant: data.ascendant || {},
          sun_sign: getRashi(data.sun_sign) || "N/A",
          ayanamsa: data.ayanamsa || "N/A",
          ayanamsa_value: data.ayanamsa_value || 0,
          calculation_info: data.calculation_info || {},
        };

        console.log("Astrology API success:", calculated.nakshatra, calculated.rashi);


        // ── DASHA API CALL ──
        let dashaData = null;
        try {
          const dashaPayload = {
            subject: {
              name: name || "User",
              birth_data: {
                year, month, day, hour, minute,
                city: pob || "Delhi",
                country_code: req.body.country_code || "IN"
              }
            },
            dasha_level: "antardasha",
            options: { language: "en" }
          };


          //--------------------------------------------------------------------------------------------------------------------------------------

          //  To avoid API rate limits, 4 API calls are triggered together — 
          // if there’s no delay, it may result in a 429 Too Many Requests error.
          await delay(1000); // 1 second wait

          const dashaResponse = await axios.post(
            "https://api.astrology-api.io/api/v3/vedic/vimshottari-dasha",
            dashaPayload,
            {
              headers: {
                "Authorization": `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
                "Content-Type": "application/json"
              },
              timeout: 15000
            }
          );
          dashaData = dashaResponse.data.data;
          console.log("Dasha API success:", dashaData.current_period);
        } catch (dashaError) {
          console.error("Dasha API failed:", dashaError.message);
        }


        //--------------------------------------------------------------------------------------------------------------------------------------

        // ── D CHART API CALL ──
        let dChartData = null;
        try {
          const dChartPayload = {
            subject: {
              name: name || "User",
              birth_data: {
                year, month, day, hour, minute,
                city: pob || "Delhi",
                country_code: req.body.country_code || "IN"
              }
            },
            charts: ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"]
          };


          //  To avoid API rate limits, 4 API calls are triggered together — 
          // if there’s no delay, it may result in a 429 Too Many Requests error.
          await delay(1000); // 1 second wait

          const dChartResponse = await axios.post(
            "https://api.astrology-api.io/api/v3/vedic/divisional-chart",
            dChartPayload,
            {
              headers: {
                "Authorization": `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
                "Content-Type": "application/json"
              },
              timeout: 15000
            }
          );
          dChartData = dChartResponse.data.data;

        } catch (dChartError) {
          console.error("D Chart API failed:", dChartError.message);
        }


        //--------------------------------------------------------------------------------------------------------------------------------------

        // ── GOCHAR API CALL ──
        let gocharData = null;
        try {
          const gocharPayload = {
            subject: {
              name: name || "User",
              birth_data: {
                year, month, day, hour, minute,
                city: pob || "Delhi",
                country_code: req.body.country_code || "IN"
              }
            },
            options: { language: "en" }
          };

          const gocharResponse = await axios.post(
            "https://api.astrology-api.io/api/v3/vedic/transit",
            gocharPayload,
            {
              headers: {
                "Authorization": `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
                "Content-Type": "application/json"
              },
              timeout: 15000
            }
          );
          gocharData = gocharResponse.data.data;
          console.log("Gochar API success:", gocharData.summary?.overall_quality);
        } catch (gocharError) {
          console.error("Gochar API failed:", gocharError.message);
        }


        // ── UPDATE calculated D CHARTS ──
        calculated.divisionalCharts = dChartData?.charts
          ? Object.fromEntries(dChartData.charts.map(c => [c.chart, c]))
          : {};
        calculated.vargottamaPlanets = dChartData?.vargottama_planets || [];

        // ── PYTHON CHART IMAGE GENERATION ─────────────────────────────
        // Renders all 16 chart images in parallel and uploads to Cloudinary.
        // URLs cached on profile so frontend doesn't re-render every time.
        if (dChartData?.charts?.length) {
          const imgResult = await generateChartImages(userId, dChartData.charts);
          calculated.chartUrls = imgResult.chartUrls;
          console.log(`✅ Chart images: ${Object.keys(imgResult.chartUrls).length} URLs cached`);
        } else {
          calculated.chartUrls = {};
        }


        // ── UPDATE calculated GOCHAR ──
        calculated.gochar = gocharData ? {
          transitDate: gocharData.transit_date,
          natalMoon: gocharData.natal_moon,
          transits: gocharData.transits,
          summary: gocharData.summary,
          ayanamsa: gocharData.ayanamsa,
        } : {};

        // ── UPDATE calculated.dasha ──
        calculated.dasha = {
          currentMahadasha: dashaData?.current_period?.mahadasha || "N/A",
          currentAntardasha: dashaData?.current_period?.antardasha || "N/A",
          mahadashaEndDate: dashaData?.current_period?.mahadasha_end || "N/A",
          antardashaEndDate: dashaData?.current_period?.antardasha_end || "N/A",
          birthNakshatra: dashaData?.birth_nakshatra || {},
          dashaAtBirth: dashaData?.dasha_at_birth || {},
          currentPeriodNature: dashaData?.current_period_nature || {},
          dashaList: dashaData?.mahadashas || [],
          antardashaList: dashaData?.current_antardashas || [],
        };
      } catch (apiError) {
        console.error("Astrology API failed, using local:", apiError.message);
        // Fallback to local calculator
        const result = calculateNakshatraAndRashi(dob, tob);
        calculated = result;
      }
    }

    let profile = existingProfile;

    if (profile) {
      profile.name = name || profile.name;
      profile.gender = formattedGender || profile.gender;
      profile.dob = dob ? new Date(dob) : profile.dob;
      profile.tob = tob || profile.tob;
      profile.pob = pob || profile.pob;
      profile.avatar = avatar !== undefined ? avatar : profile.avatar;
      profile.chartStyle = chartStyle || profile.chartStyle;
      profile.appLanguage = appLanguage || profile.appLanguage;

      // ── ASTROLOGY FIELDS — only overwrite if regeneration ran ─────
      if (shouldRegenerate) {
        profile.rashi = calculated.rashi;
        profile.nakshatra = calculated.nakshatra;
        profile.lagna = calculated.lagna;
        profile.planets = calculated.planets;
        profile.dasha = {
          currentMahadasha: calculated.dasha.currentMahadasha,
          currentAntardasha: calculated.dasha.currentAntardasha,
          mahadashaEndDate: calculated.dasha.mahadashaEndDate,
          antardashaEndDate: calculated.dasha.antardashaEndDate,
          birthNakshatra: calculated.dasha.birthNakshatra,
          dashaAtBirth: calculated.dasha.dashaAtBirth,
          currentPeriodNature: calculated.dasha.currentPeriodNature,
          dashaList: calculated.dasha.dashaList,
          antardashaList: calculated.dasha.antardashaList,
        };

        // ── FIELDS FROM API ──
        profile.planetsDetail = calculated.planetsDetail;
        profile.ascendant = calculated.ascendant;
        profile.sun_sign = calculated.sun_sign;
        profile.ayanamsa = calculated.ayanamsa;
        profile.ayanamsa_value = calculated.ayanamsa_value;
        profile.calculation_info = calculated.calculation_info;
        profile.divisionalCharts = calculated.divisionalCharts;
        profile.vargottamaPlanets = calculated.vargottamaPlanets;
        profile.gochar = calculated.gochar;
        profile.gocharFetchedAt = profile.gochar ? new Date() : null;
        profile.chartUrls = calculated.chartUrls || {};

        // Invalidate AI reports — they reference old chart facts.
        // Next GET /api/reports will regenerate on-demand.
        profile.personalizedReports = null;
        profile.personalizedReportsAt = null;
      }

      await profile.save();
      return res.status(200).json({
        success: true,
        message: shouldRegenerate
          ? "Astro profile + charts regenerated"
          : "Astro profile updated (no birth fields changed, charts unchanged)",
        regenerated: shouldRegenerate,
        profile,
      });
    }


    //--------------------------------------------------------------------------------------------------------------------------------------


    // Create new profile
    profile = new AstroProfile({
      user: userId,
      name,
      gender: formattedGender,
      dob: dob ? new Date(dob) : undefined,
      tob,
      pob,
      avatar,
      chartStyle,
      appLanguage,
      rashi: calculated.rashi,
      nakshatra: calculated.nakshatra,
      lagna: calculated.lagna,
      planets: calculated.planets,
      dasha: {
        currentMahadasha: calculated.dasha.currentMahadasha,
        currentAntardasha: calculated.dasha.currentAntardasha,
        mahadashaEndDate: calculated.dasha.mahadashaEndDate,
        antardashaEndDate: calculated.dasha.antardashaEndDate,
        birthNakshatra: calculated.dasha.birthNakshatra,
        dashaAtBirth: calculated.dasha.dashaAtBirth,
        currentPeriodNature: calculated.dasha.currentPeriodNature,
        dashaList: calculated.dasha.dashaList,
        antardashaList: calculated.dasha.antardashaList,
      },

      // ── FIELDS FROM API ──
      planetsDetail: calculated.planetsDetail,
      ascendant: calculated.ascendant,
      sun_sign: calculated.sun_sign,
      ayanamsa: calculated.ayanamsa,
      ayanamsa_value: calculated.ayanamsa_value,
      calculation_info: calculated.calculation_info,
      divisionalCharts: calculated.divisionalCharts,
      vargottamaPlanets: calculated.vargottamaPlanets,
      gochar: calculated.gochar,
      chartUrls: calculated.chartUrls || {},
    });

    await profile.save();
    res.status(201).json({
      success: true,
      message: "Astro profile created successfully",
      profile,
    });

  } catch (error) {
    console.error("Error in createOrUpdateAstroProfile:", error);
    res.status(500).json({
      success: false,
      message: error.name === "ValidationError"
        ? "Validation Error"
        : "Error processing astro profile",
      error: error.message,
    });
  }
};


//--------------------------------------------------------------------------------------------------------------------------------------


// Get Astro Profile
exports.getAstroProfile = async (req, res) => {
  try {
    const profile = await AstroProfile.findOne({ user: req.user.id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Astro profile not found",
      });
    }
    res.status(200).json({ success: true, profile });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching astro profile",
      error: error.message,
    });
  }
};


//--------------------------------------------------------------------------------------------------------------------------------------


// Delete Astro Profile
exports.deleteAstroProfile = async (req, res) => {
  try {
    const profile = await AstroProfile.findOneAndDelete({ user: req.user.id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Astro profile not found",
      });
    }
    res.status(200).json({
      success: true,
      message: "Astro profile deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting astro profile",
      error: error.message,
    });
  }
};


//--------------------------------------------------------------------------------------------------------------------------------------


// Regenerate ONLY divisionalCharts for an existing profile.
// Used when the original creation failed silently (rate limit / API timeout)
// and the user needs to backfill D-chart data without re-saving the whole profile.
exports.regenerateDivisionalCharts = async (req, res) => {
  try {
    const userId = req.user._id;
    const profile = await AstroProfile.findOne({ user: userId });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Astro profile not found. Create profile first.",
      });
    }
    if (!profile.dob || !profile.tob) {
      return res.status(400).json({
        success: false,
        message: "Profile missing dob/tob — cannot regenerate charts.",
      });
    }

    const axios = require("axios");
    const dob = new Date(profile.dob);
    const [year, month, day] = [dob.getFullYear(), dob.getMonth() + 1, dob.getDate()];

    // Parse tob (supports "10:47 PM" and "22:47")
    let hour = 0, minute = 0;
    const tob = profile.tob;
    if (tob && tob !== "Unknown") {
      if (tob.includes("AM") || tob.includes("PM")) {
        const [time, period] = tob.trim().split(" ");
        let [h, m] = time.split(":").map(Number);
        if (period === "PM" && h !== 12) h += 12;
        if (period === "AM" && h === 12) h = 0;
        hour = h; minute = m;
      } else {
        const [h, m] = tob.split(":").map(Number);
        hour = h; minute = m;
      }
    }

    const payload = {
      subject: {
        name: profile.name || "User",
        birth_data: {
          year, month, day, hour, minute,
          city: profile.pob || "Delhi",
          country_code: profile.calculation_info?.location?.country_code || "IN",
        },
      },
      charts: ["D1","D2","D3","D4","D7","D9","D10","D12","D16","D20","D24","D27","D30","D40","D45","D60"],
    };

    const dChartResponse = await axios.post(
      "https://api.astrology-api.io/api/v3/vedic/divisional-chart",
      payload,
      {
        headers: {
          Authorization: `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      }
    );

    const dChartData = dChartResponse.data.data;
    if (!dChartData || !dChartData.charts) {
      return res.status(502).json({
        success: false,
        message: "Astrology API returned no chart data.",
        raw: dChartResponse.data,
      });
    }

    profile.divisionalCharts = Object.fromEntries(
      dChartData.charts.map((c) => [c.chart, c])
    );
    profile.vargottamaPlanets = dChartData.vargottama_planets || [];

    // Python chart-image rendering (parallel, ~3-5s for 16 charts)
    const imgResult = await generateChartImages(profile._id, dChartData.charts);
    profile.chartUrls = imgResult.chartUrls;
    const imageErrors = imgResult.errors;
    console.log(`✅ Chart images: ${Object.keys(profile.chartUrls).length} URLs cached`);

    await profile.save();

    return res.status(200).json({
      success: true,
      message: "Divisional charts regenerated",
      count: Object.keys(profile.divisionalCharts).length,
      divisionalCharts: profile.divisionalCharts,
      vargottamaPlanets: profile.vargottamaPlanets,
      chartUrls: profile.chartUrls,
      imageErrors,
    });
  } catch (error) {
    console.error("regenerateDivisionalCharts error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to regenerate divisional charts",
      error: error.message,
    });
  }
};