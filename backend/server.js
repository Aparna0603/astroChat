import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("🔗 New user connected:", socket.id);

  socket.on("joinRoom", ({ room, username }) => {
    socket.join(room);
    socket.data.username = username;
    console.log(`${username} joined room: ${room}`);
  });

  socket.on("sendMessage", ({ room, message, time, username }) => {
    socket.to(room).emit("receiveMessage", { message, time, username });
    socket.emit("messageDelivered", { message, time });
  });

  socket.on("messageSeen", ({ room, time }) => {
    socket.to(room).emit("messageSeen", { time });
  });

  // typing indicator with username
  socket.on("typing", ({ room, username }) => {
    socket.to(room).emit("userTyping", username);
  });

  socket.on("stopTyping", (room) => {
    socket.to(room).emit("userStoppedTyping");
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

server.listen(5000, () => console.log("✅ Server running on port 5000"));
