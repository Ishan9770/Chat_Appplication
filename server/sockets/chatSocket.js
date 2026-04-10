// chatSocket.js — Random stranger pairing (no rooms)
const Message = require("../models/Message");

module.exports = (io) => {
    let waitingUser = null; // holds socket of user waiting for a partner

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        // When a user sets their name and wants to be matched
        socket.on("find_stranger", ({ username }) => {
            socket.username = username;
            socket.partner = null;

            if (waitingUser && waitingUser.id !== socket.id && waitingUser.connected) {
                // Match the two users
                const roomId = `${waitingUser.id}#${socket.id}`;

                socket.roomId = roomId;
                waitingUser.roomId = roomId;

                socket.join(roomId);
                waitingUser.join(roomId);

                socket.partner = waitingUser;
                waitingUser.partner = socket;

                // Notify both that they are connected
                io.to(roomId).emit("matched", {
                    message: "You are now connected with a stranger. Say hi!"
                });

                waitingUser = null; // clear the waiting slot
            } else {
                // Put this user in the waiting queue
                waitingUser = socket;
                socket.emit("waiting", {
                    message: "Looking for a stranger to connect with…"
                });
            }
        });

        // SEND MESSAGE — only to the paired room
        socket.on("send_message", async (data) => {
            if (!socket.roomId) return;

            const msgData = {
                user: data.user,
                message: data.message,
                time: data.time
            };

            // Persist to DB (optional — stored without a named room)
            try {
                await Message.create({
                    user: data.user,
                    room: socket.roomId,
                    message: data.message,
                    time: data.time
                });
            } catch (err) {
                console.error("DB save error:", err.message);
            }

            // Emit to both users in the pair
            io.to(socket.roomId).emit("receive_message", msgData);
        });

        // TYPING indicator
        socket.on("typing", () => {
            if (socket.roomId) {
                socket.to(socket.roomId).emit("typing", { user: socket.username });
            }
        });

        // SKIP — disconnect from current stranger, look for a new one
        socket.on("skip", () => {
            handleDisconnectFromPartner(socket, io);

            // Re-queue this user
            waitingUser = socket;
            socket.emit("waiting", {
                message: "Looking for a new stranger…"
            });
        });

        // DISCONNECT
        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);

            // If they were waiting, clear the slot
            if (waitingUser && waitingUser.id === socket.id) {
                waitingUser = null;
            }

            handleDisconnectFromPartner(socket, io);
        });
    });

    function handleDisconnectFromPartner(socket, io) {
        if (socket.partner && socket.partner.connected) {
            socket.partner.emit("stranger_left", {
                message: "The stranger has disconnected."
            });
            socket.partner.partner = null;
            socket.partner.roomId = null;
        }

        if (socket.roomId) {
            socket.leave(socket.roomId);
            socket.roomId = null;
        }

        socket.partner = null;
    }
};
