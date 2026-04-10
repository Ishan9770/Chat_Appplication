// script.js — Nexus Stranger Chat Client

const socket = io("https://nexus-chat-production.up.railway.app");

let currentUser = "";
let isConnected = false;
let typingTimeout = null;

// ─── SCREEN MANAGEMENT ───────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

// ─── START / CANCEL ──────────────────────────────────────────
function startLooking() {
    const username = document.getElementById("username").value.trim();
    if (!username) {
        document.getElementById("username").focus();
        return;
    }

    currentUser = username;
    socket.emit("find_stranger", { username });
    showScreen("waiting-screen");
}

function cancelSearch() {
    socket.emit("cancel_search");
    showScreen("join-screen");
}

// ─── SKIP TO NEXT STRANGER ───────────────────────────────────
function skipStranger() {
    clearChat();
    setInputEnabled(false);
    document.getElementById("stranger-status").textContent = "Disconnected";
    socket.emit("skip");
    showScreen("waiting-screen");
}

// ─── SEND MESSAGE ─────────────────────────────────────────────
function sendMessage() {
    if (!isConnected) return;

    const input = document.getElementById("message");
    const message = input.value.trim();
    if (!message) return;

    const data = {
        user: currentUser,
        message,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    socket.emit("send_message", data);
    addMessage(data, true); // render immediately for sender
    input.value = "";
}

// ─── TYPING ───────────────────────────────────────────────────
function emitTyping() {
    if (!isConnected) return;
    socket.emit("typing");
}

// ─── ADD MESSAGE TO CHAT ──────────────────────────────────────
function addMessage(data, isSelf = false) {
    const chatBox = document.getElementById("chat-box");

    // Remove system-style "say hi" placeholder if present
    const placeholder = chatBox.querySelector(".chat-welcome");
    if (placeholder) placeholder.remove();

    const isMe = isSelf || data.user === currentUser;

    const wrapper = document.createElement("div");
    wrapper.classList.add("message", isMe ? "you" : "other");

    const bubble = document.createElement("div");
    bubble.classList.add("bubble");
    bubble.innerText = data.message;

    const meta = document.createElement("div");
    meta.classList.add("meta");
    meta.innerText = isMe ? `You · ${data.time}` : `Stranger · ${data.time}`;

    wrapper.appendChild(bubble);
    wrapper.appendChild(meta);
    chatBox.appendChild(wrapper);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function addSystemMessage(text) {
    const chatBox = document.getElementById("chat-box");

    const div = document.createElement("div");
    div.classList.add("system-msg");
    div.innerText = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function clearChat() {
    document.getElementById("chat-box").innerHTML = "";
    document.getElementById("typing-indicator").textContent = "";
}

function setInputEnabled(enabled) {
    isConnected = enabled;
    document.getElementById("message").disabled = !enabled;
    document.getElementById("send-btn").disabled = !enabled;
    if (enabled) document.getElementById("message").focus();
}

// ─── SOCKET EVENTS ───────────────────────────────────────────

// Waiting for a match
socket.on("waiting", (data) => {
    document.getElementById("waiting-msg").textContent = data.message;
});

// Matched with a stranger
socket.on("matched", (data) => {
    clearChat();
    showScreen("chat-screen");
    document.getElementById("stranger-status").textContent = "Connected";
    setInputEnabled(true);
    addSystemMessage(data.message);
});

// Receive a message from stranger
socket.on("receive_message", (data) => {
    // Don't render own messages twice (we already render on send)
    if (data.user === currentUser) return;
    addMessage(data, false);
});

// Stranger is typing
socket.on("typing", (data) => {
    const indicator = document.getElementById("typing-indicator");
    indicator.textContent = "Stranger is typing…";

    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        indicator.textContent = "";
    }, 1800);
});

// Stranger disconnected
socket.on("stranger_left", (data) => {
    setInputEnabled(false);
    document.getElementById("stranger-status").textContent = "Disconnected";
    addSystemMessage(data.message);

    // Show a "find next" button in chat
    const chatBox = document.getElementById("chat-box");
    const nextBtn = document.createElement("button");
    nextBtn.className = "btn-next-inline";
    nextBtn.textContent = "Find next stranger →";
    nextBtn.onclick = () => {
        clearChat();
        socket.emit("find_stranger", { username: currentUser });
        showScreen("waiting-screen");
    };
    chatBox.appendChild(nextBtn);
    chatBox.scrollTop = chatBox.scrollHeight;
});

// Connection error / dropped
socket.on("disconnect", () => {
    setInputEnabled(false);
    addSystemMessage("Connection lost. Please refresh.");
});
