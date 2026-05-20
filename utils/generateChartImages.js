const axios = require("axios");

/**
 * Call the Python chart-rendering service to generate all D-chart images
 * and upload to Cloudinary. Returns the URL map (or empty on failure).
 *
 * @param {string} userId            Mongo ObjectId of the user/profile (for Cloudinary path)
 * @param {Array}  divisionalCharts  Array of {chart, name, purpose, positions, ...}
 * @returns {Promise<{chartUrls: Object, errors: Array, elapsedSeconds?: number}>}
 */
async function generateChartImages(userId, divisionalCharts) {
    if (!Array.isArray(divisionalCharts) || divisionalCharts.length === 0) {
        return { chartUrls: {}, errors: [{ chart: "(none)", error: "No chart data provided" }] };
    }

    const pythonUrl = process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:8000";
    try {
        const response = await axios.post(
            `${pythonUrl}/generate-charts`,
            {
                userId: String(userId),
                charts: divisionalCharts,
            },
            { timeout: 60000 }
        );

        return {
            chartUrls: response.data?.chartUrls || {},
            errors: response.data?.errors || [],
            elapsedSeconds: response.data?.elapsedSeconds,
        };
    } catch (err) {
        console.error("Python chart image service failed:", err.message);
        return {
            chartUrls: {},
            errors: [{ chart: "(all)", error: err.message }],
        };
    }
}

module.exports = { generateChartImages };
