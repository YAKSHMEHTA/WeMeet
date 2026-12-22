import "dotenv/config";
import { createServer } from "node:http";
import mongoose from "mongoose";
import app from "./app.js";
import { connectToSocket } from "./Controllers/socketManager.js";

const server = createServer(app);
connectToSocket(server);

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI must be set before starting the server");
}

try {
  const connection = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${connection.connection.host}`);

  server.listen(app.get("port"), () => {
    console.log(`Listening at port ${app.get("port")}`);
  });
} catch (error) {
  console.error("Failed to start server:", error);
  process.exitCode = 1;
}