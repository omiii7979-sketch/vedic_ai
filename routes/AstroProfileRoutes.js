const express = require("express");
const router = express.Router();
const {
    createOrUpdateAstroProfile,
    getAstroProfile,
    deleteAstroProfile,
    regenerateDivisionalCharts,
} = require("../controllers/AstroProfileController");
const { protect } = require("../middleware/authMiddleware");

router.route("/")
    .post(protect, createOrUpdateAstroProfile)
    .get(protect, getAstroProfile)
    .delete(protect, deleteAstroProfile);

router.post("/regenerate-charts", protect, regenerateDivisionalCharts);

module.exports = router;
