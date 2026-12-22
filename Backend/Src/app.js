import 'dotenv/config';
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import { User } from './Models/User.model.js';
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectToSocket } from "./Controllers/socketManager.js";
import userRoutes from "./Routes/user.routes.js";
const app = express();
const server = createServer(app);
const io = connectToSocket(server);

app.use(cors({
  origin:["http://localhost:5173","https://we-meet-tau.vercel.app"],
  credentials:true
}));
app.use(cookieParser());
app.use(express.json({ limit: "42kb" }));
app.use(express.urlencoded({ limit: "42kb", extended: true }));

app.use("/api/v1" , userRoutes);

app.set("port", process.env.PORT || 8000);

app.get("/home", (req, res) => {
  return res.json({ Hello: "world" });
});

app.post('/check/isAv', async (req, res) => {
    const { username } = req.body;

    const result = await User.findOne({ username });

    return res.json({ result: !result });
});

const start = async () => {
  try {
    const connectionDB = await mongoose.connect(
      "mongodb+srv://yakshvardhansinghmehta_db_user:MimNr4ndyO2YTLS1@vccluster.fxrdb8c.mongodb.net/videocall?retryWrites=true&w=majority"
    );

    console.log(`MongoDb connected: ${connectionDB.connection.host}`);

    server.listen(app.get("port"), () => {
      console.log(`Listening at port ${app.get("port")}`);
    });
  } catch (err) {
    console.log("MongoDB connection error:", err.message);
  }
};

start();

