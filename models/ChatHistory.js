const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["user", "ai"],
        required: true,
    },
    text: {
        type: String,
        required: true,
    },
    time: {
        type: String,
    },
}, { _id: false });

const chatHistorySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    title: {
        type: String,
        required: true,
        default: "New AI Chat",
    },
    messages: [messageSchema],
    lastMessage: {
        type: String,
        default: "Start your conversation...",
    },
}, { timestamps: true });

module.exports = mongoose.model("ChatHistory", chatHistorySchema);