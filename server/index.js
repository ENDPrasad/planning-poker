const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

const rooms = {};

io.on("connection", (socket) => {
  socket.on("createRoom", ({ roomId, adminName }) => {
    rooms[roomId] = {
      admin: socket.id,
      users: { [socket.id]: adminName },
      votes: {},
      revealed: false,
    };

    socket.join(roomId);

    io.to(roomId).emit("roomUpdate", rooms[roomId]);
  });

  socket.on("joinRoom", ({ roomId, name }) => {
    if (!rooms[roomId]) return;

    rooms[roomId].users[socket.id] = name;

    socket.join(roomId);

    io.to(roomId).emit("roomUpdate", rooms[roomId]);
  });

  socket.on("vote", ({ roomId, value }) => {
    const room = rooms[roomId];

    if (!room) return;

    room.votes[socket.id] = value;

    io.to(roomId).emit("roomUpdate", room);
  });

  socket.on("revealVotes", (roomId) => {
    if (rooms[roomId]?.admin !== socket.id) return;

    rooms[roomId].revealed = true;

    io.to(roomId).emit("roomUpdate", rooms[roomId]);
  });

  socket.on("resetVotes", (roomId) => {
    if (rooms[roomId]?.admin !== socket.id) return;

    rooms[roomId].votes = {};
    rooms[roomId].revealed = false;

    io.to(roomId).emit("roomUpdate", rooms[roomId]);
  });

  socket.on("disconnect", () => {
    for (let roomId in rooms) {
      delete rooms[roomId].users[socket.id];
      delete rooms[roomId].votes[socket.id];

      io.to(roomId).emit("roomUpdate", rooms[roomId]);
    }
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});
