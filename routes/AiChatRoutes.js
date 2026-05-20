const express = require("express");
const router = express.Router();
const { aiChat } = require("../controllers/AiChatController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, aiChat);

module.exports = router;