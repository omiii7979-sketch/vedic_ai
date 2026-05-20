const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");

dotenv.config();

connectDB();

const app = express();

const authRoutes = require("./routes/authRoutes");
const astroProfileRoutes = require("./routes/AstroProfileRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const aiChatRoutes = require("./routes/AiChatRoutes");
const chatHistoryRoutes = require("./routes/ChatHistoryRoutes");
const kundaliMatchRoutes = require("./routes/KundaliMatchRoutes");
const reportsRoutes = require("./routes/ReportsRoutes");

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/astro-profile", astroProfileRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/ai-chat", aiChatRoutes);
app.use("/api/chat-history", chatHistoryRoutes);
app.use("/api/kundali-match", kundaliMatchRoutes);
app.use("/api/reports", reportsRoutes);

app.get("/", (req, res) => {
    res.send("Hello World!");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});