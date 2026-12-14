import { createServer } from "node:http";

import { Server } from "socket.io";

import connectDB from "../src/lib/mongodb";

import { authenticateSocket } from "./middleware/authenticate";
import { registerChannelHandlers } from "./handlers/channel.handler";

const PORT = Number(process.env.PORT) || 4000;

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

io.use(authenticateSocket);

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  registerChannelHandlers(socket);

  socket.on("disconnect", (reason) => {
    console.log(`Socket disconnected: ${socket.id} (${reason})`);
  });
});

async function startServer() {
  try {
    await connectDB();

    console.log("Socket server connected to MongoDB.");

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`Socket.IO server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Socket.IO server:", error);
    process.exit(1);
  }
}

startServer();
