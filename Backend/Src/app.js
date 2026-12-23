import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { User } from "./Models/User.model.js";
import userRoutes from "./Routes/user.routes.js";
import meetingRoutes from "./Routes/meeting.routes.js";

const app = express();

app.use(cors({
  origin:["http://localhost:5173","https://we-meet-tau.vercel.app"],
  credentials:true
}));
app.use(cookieParser());
app.use(express.json({ limit: "42kb" }));
app.use(express.urlencoded({ limit: "42kb", extended: true }));

app.use("/api/v1" , userRoutes);
app.use("/meeting",meetingRoutes);

app.set("port", process.env.PORT || 8000);

app.get("/home", (req, res) => {
  return res.json({ Hello: "world" });
});
app.get("/re",(req,res)=>{
  res.json({msg:"CI testing"});
})

app.post('/check/isAv', async (req, res) => {
    const { username } = req.body;

    const result = await User.findOne({ username });

    return res.json({ result: !result });
});

export default app;
