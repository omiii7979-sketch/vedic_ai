const ChatHistory = require("../models/ChatHistory");

// Get all chats for user
exports.getUserChats = async (req, res) => {
    try {
        const chats = await ChatHistory.find({ user: req.user._id })
            .sort({ updatedAt: -1 }); // Latest first

        res.status(200).json({ success: true, chats });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching chats",
            error: error.message,
        });
    }
};

// Create new chat
exports.createChat = async (req, res) => {
    try {
        const { title, messages } = req.body;

        const chat = new ChatHistory({
            user: req.user._id,
            title: title || "New AI Chat",
            messages: messages || [],
            lastMessage: messages?.length > 0
                ? messages[messages.length - 1].text
                : "Start your conversation...",
        });

        await chat.save();

        res.status(201).json({ success: true, chat });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error creating chat",
            error: error.message,
        });
    }
};

// Update chat messages
exports.updateChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { messages } = req.body;

        const chat = await ChatHistory.findOne({
            _id: chatId,
            user: req.user._id,
        });

        if (!chat) {
            return res.status(404).json({
                success: false,
                message: "Chat not found",
            });
        }

        chat.messages = messages;
        chat.lastMessage = messages.length > 0
            ? messages[messages.length - 1].text
            : "Start your conversation...";

        await chat.save();

        res.status(200).json({ success: true, chat });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error updating chat",
            error: error.message,
        });
    }
};

// Delete chat
exports.deleteChat = async (req, res) => {
    try {
        const { chatId } = req.params;

        const chat = await ChatHistory.findOneAndDelete({
            _id: chatId,
            user: req.user._id,
        });

        if (!chat) {
            return res.status(404).json({
                success: false,
                message: "Chat not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Chat deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error deleting chat",
            error: error.message,
        });
    }
};