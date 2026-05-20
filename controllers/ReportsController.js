const AstroProfile = require("../models/AstroProfile");
const { generatePersonalizedReports } = require("../services/reports.service");

/**
 * GET /api/reports
 * Returns the user's cached personalized reports.
 * If no cache exists yet, generates on-demand (slow first call ~5-15s).
 */
exports.getReports = async (req, res) => {
    try {
        const profile = await AstroProfile.findOne({ user: req.user._id });
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Astro profile not found. Create profile first.",
            });
        }

        // Cached → return immediately
        if (profile.personalizedReports) {
            return res.status(200).json({
                success: true,
                reports: profile.personalizedReports,
                generatedAt: profile.personalizedReportsAt,
                cached: true,
            });
        }

        // Not cached → generate
        const reports = await generatePersonalizedReports(profile);
        profile.personalizedReports = reports;
        profile.personalizedReportsAt = new Date();
        await profile.save();

        return res.status(200).json({
            success: true,
            reports,
            generatedAt: profile.personalizedReportsAt,
            cached: false,
        });
    } catch (err) {
        console.error("getReports error:", err.message);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch reports",
            error: err.message,
        });
    }
};

/**
 * POST /api/reports/regenerate
 * Force-regenerate reports (e.g. after birth field changes, or via pull-to-refresh).
 */
exports.regenerateReports = async (req, res) => {
    try {
        const profile = await AstroProfile.findOne({ user: req.user._id });
        if (!profile) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        const reports = await generatePersonalizedReports(profile);
        profile.personalizedReports = reports;
        profile.personalizedReportsAt = new Date();
        await profile.save();

        return res.status(200).json({
            success: true,
            message: "Reports regenerated",
            reports,
            generatedAt: profile.personalizedReportsAt,
        });
    } catch (err) {
        console.error("regenerateReports error:", err.message);
        return res.status(500).json({
            success: false,
            message: "Failed to regenerate reports",
            error: err.message,
        });
    }
};
