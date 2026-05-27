const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const { spawn } = require("child_process");
const fs = require("fs");
const connectDB = require("./config/db");

dotenv.config();

connectDB();

const app = express();

// =============================================================================
// Auto-spawn Python chart-rendering service alongside Node (for local dev).
//
// SKIPPED automatically when:
//   • NODE_ENV=production  (set this on Render's Node service)
//   • SKIP_PYTHON_SPAWN=true  (manual override)
//   • python-service/main.py doesn't exist (e.g. backend deployed without it)
//
// On Render: Python runs as a SEPARATE web service. The backend's
// PYTHON_SERVICE_URL env var points to that deployed Python URL.
// =============================================================================
function startPythonService() {
    if (process.env.NODE_ENV === "production" || process.env.SKIP_PYTHON_SPAWN === "true") {
        console.log("[python] skipping auto-spawn (production mode)");
        return null;
    }

    const pyServiceDir = path.join(__dirname, "python-service");
    const pyEntry = path.join(pyServiceDir, "main.py");
    if (!fs.existsSync(pyEntry)) {
        console.log("[python] python-service/main.py not found, skipping spawn");
        return null;
    }

    console.log("[python] starting child process (python3 main.py)...");
    const proc = spawn("python3", ["main.py"], {
        cwd: pyServiceDir,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env },
    });

    // Forward Python logs to Node's stdout/stderr with prefix
    proc.stdout.on("data", (d) => process.stdout.write(`[python] ${d}`));
    proc.stderr.on("data", (d) => process.stderr.write(`[python] ${d}`));

    proc.on("error", (err) => {
        console.error(`[python] failed to start: ${err.message}`);
        console.error("[python] hint: is python3 installed? try: which python3");
    });
    proc.on("exit", (code) => {
        if (code !== 0 && code !== null) {
            console.error(`[python] exited with code ${code}`);
        }
    });

    // Clean up Python when Node exits (Ctrl+C, SIGTERM, etc.)
    const cleanup = () => {
        if (!proc.killed) {
            console.log("[python] killing child process...");
            proc.kill("SIGTERM");
        }
    };
    process.on("SIGINT", () => { cleanup(); process.exit(0); });
    process.on("SIGTERM", () => { cleanup(); process.exit(0); });
    process.on("exit", cleanup);

    return proc;
}

startPythonService();

const authRoutes = require("./routes/authRoutes");
const astroProfileRoutes = require("./routes/AstroProfileRoutes");
const subscriptionRoutes = require("./routes/SubscriptionRoutes");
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