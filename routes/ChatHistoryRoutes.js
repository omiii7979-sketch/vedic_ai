const express = require("express");
const router = express.Router();
const {
    getUserChats,
    createChat,
    updateChat,
    deleteChat,
} = require("../controllers/ChatHistoryController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getUserChats);
router.post("/", protect, createChat);
router.put("/:chatId", protect, updateChat);
router.delete("/:chatId", protect, deleteChat);

module.exports = router;