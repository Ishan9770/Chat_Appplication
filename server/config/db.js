const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(
            "mongodb+srv://test123:test321@cluster0.pe0gavd.mongodb.net/chat-app"
          );

        console.log("MongoDB Connected ✅");
    } catch (error) {
        console.error("DB Error:", error.message);
    }
};

module.exports = connectDB;