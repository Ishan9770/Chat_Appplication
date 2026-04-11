// server.js
require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env")
});

const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "https://chat-appplication-5v9mg0tx9-ishan9770s-projects.vercel.app/",
        methods: ["GET", "POST"]
    }
});

app.use(cors({
    origin: "https://nexus-chat.netlify.app"
}));

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", require("./routes/authRoutes"));

// Socket logic
require("./sockets/chatSocket")(io);

// Health check
app.get("/", (req, res) => res.send("Nexus API Running 🚀"));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
