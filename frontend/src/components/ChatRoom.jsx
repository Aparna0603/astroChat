import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

const ChatRoom = () => {
  const [room, setRoom] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [username, setUsername] = useState("");

  const joinRoom = () => {
    if (room.trim() && username.trim()) {
      socket.emit("joinRoom", { room, username });
      setJoined(true);
    }
  };

  const sendMessage = () => {
    if (message.trim()) {
      const time = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const newMsg = { self: true, text: message, time, status: "sent" };
      setMessages((prev) => [...prev, newMsg]);
      socket.emit("sendMessage", { room, message, time, username });
      setMessage("");
      socket.emit("stopTyping", room);
    }
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    socket.emit("typing", { room, username });
    setTimeout(() => socket.emit("stopTyping", room), 1500);
  };

  useEffect(() => {
    socket.on("receiveMessage", (data) => {
      setMessages((prev) => [
        ...prev,
        {
          self: false,
          text: data.message,
          time: data.time,
          username: data.username,
          status: "delivered",
        },
      ]);
    });

    socket.on("messageDelivered", ({ time }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.time === time && msg.self ? { ...msg, status: "delivered" } : msg
        )
      );
    });

    socket.on("messageSeen", ({ time }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.time === time && msg.self ? { ...msg, status: "seen" } : msg
        )
      );
    });

    socket.on("userTyping", (username) => {
      setTypingUser(username);
    });

    socket.on("userStoppedTyping", () => {
      setTypingUser("");
    });

    const handleFocus = () => {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && !lastMsg.self) {
        socket.emit("messageSeen", { room, time: lastMsg.time });
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      socket.off("receiveMessage");
      socket.off("messageDelivered");
      socket.off("messageSeen");
      socket.off("userTyping");
      socket.off("userStoppedTyping");
      window.removeEventListener("focus", handleFocus);
    };
  }, [messages, room]);

  const renderStatusIcon = (status) => {
    switch (status) {
      case "sent":
        return <span>✓</span>;
      case "delivered":
        return <span>✓✓</span>;
      case "seen":
        return <span className="text-blue-500">✓✓</span>;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-orange-50 text-gray-900">
      {!joined ? (
        <div className="p-6 bg-white rounded-xl shadow-md">
          <input
            type="text"
            placeholder="Enter Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="p-2 mb-3 rounded text-gray-800 border border-orange-400 w-full"
          />
          <input
            type="text"
            placeholder="Enter Room ID"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            className="p-2 rounded text-gray-800 border border-orange-400 w-full"
          />
          <button
            onClick={joinRoom}
            className="mt-3 bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600 w-full"
          >
            Join Room
          </button>
        </div>
      ) : (
        <div className="w-[400px] bg-white p-4 rounded-xl shadow-lg border border-orange-300">
          <h2 className="text-lg font-semibold mb-3 text-center text-orange-600">
            Room: {room}
          </h2>

          <div className="h-[300px] overflow-y-auto border border-orange-200 p-3 rounded bg-orange-50">
            {messages.map((msg, i) => (
              <div key={i} className={`mb-2 ${msg.self ? "text-right" : "text-left"}`}>
                <p
                  className={`inline-block px-3 py-2 rounded-lg ${
                    msg.self
                      ? "bg-orange-500 text-white"
                      : "bg-gray-200 text-gray-800"
                  }`}
                >
                  {msg.text}
                </p>
                <p className="text-xs text-gray-500 mt-1 flex items-center justify-end gap-1">
                  {msg.time} {msg.self && renderStatusIcon(msg.status)}
                </p>
              </div>
            ))}

            {typingUser && (
              <p className="text-sm italic text-gray-500 mt-2 flex items-center gap-1">
                ✨ {typingUser} is typing...
              </p>
            )}
          </div>

          <div className="flex mt-3">
            <input
              type="text"
              value={message}
              onChange={handleTyping}
              placeholder="Type a message..."
              className="flex-1 p-2 border border-orange-400 rounded-l text-gray-800"
            />
            <button
              onClick={sendMessage}
              className="bg-orange-500 text-white px-4 py-2 rounded-r hover:bg-orange-600"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatRoom;
