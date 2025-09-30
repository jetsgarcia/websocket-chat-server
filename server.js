const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const port = process.env.PORT || 3000;
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const clients = new Map();

wss.on("connection", (ws) => {
  console.log("New client connected");

  // listen for "register" message from client
  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", message: "invalid-json" }));
      return;
    }

    // registration message: { type: "register", id: "alice" }
    if (msg.type === "register" && msg.id) {
      ws.id = msg.id;
      clients.set(msg.id, ws);
      ws.send(JSON.stringify({ type: "registered", id: msg.id }));
      console.log(`Client registered as ${msg.id}`);
      return;
    }

    // direct message: { type: "message", to: "bob", text: "Hello!" }
    if (msg.type === "message" && msg.to && msg.text) {
      const target = clients.get(msg.to);
      if (target && target.readyState === WebSocket.OPEN) {
        target.send(JSON.stringify({ from: ws.id, text: msg.text }));
      } else {
        ws.send(
          JSON.stringify({
            type: "error",
            message: "target-not-found",
            to: msg.to,
          })
        );
      }
      return;
    }
  });

  ws.on("close", () => {
    if (ws.id) clients.delete(ws.id);
    console.log("Client disconnected");
  });
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
