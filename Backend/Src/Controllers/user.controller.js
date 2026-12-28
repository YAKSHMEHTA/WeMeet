import httpStatus from "http-status";
import bcrypt from "bcrypt";
import { User } from "../Models/User.model.js";
import { secretService } from "../SecretToken.js";
import { History } from "../Models/history.model.js";
import { randomBytes } from "crypto";
import jsonwebtoken from "jsonwebtoken";

const login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res
      .status(httpStatus.BAD_REQUEST)
      .json({ message: "username and password are required" });
  try {
    const user = await User.findOne({ username });
    if (!user) {
      console.log("no user");
      return res.json({ message: "User not found" });
    }

    if (await bcrypt.compare(password, user.password)) {
      let token = randomBytes(20).toString("hex");
      user.token = token;
      await user.save();
      const accessToken = secretService(
        user.id,
        process.env.ACCESS_TOKEN_SECRET,
      );
      res.cookie("accessToken", accessToken, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000,
      });
      return res.status(httpStatus.CREATED).json({ token:token,msg:"loggedIn",user_id:user.id});
    } else {
      console.log("wrong password");
      return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid credentials" });
    }
  } catch (e) {
    console.log("error",e);
    res.json({ message: `Something went wrong ${e}` });
  }
};

const register = async (req, res) => {
  const { name, username, password } = req.body;
  console.log(name, username);
  if (!name || !username || !password)
    return res
      .status(httpStatus.BAD_REQUEST)
      .json({ message: "name, username and password are required" });
  try {
    const existinguser = await User.findOne({ username });

    if (existinguser) {
      console.log("existinguser");
      return res
        .status(httpStatus.FOUND)
        .json({ message: "user already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newuser = new User({
      name,
      username,
      password: hashedPassword,
    });
    await newuser.save();
    const user = await User.findOne({username});
    const history =  new History({
      userId:user._id,
      messages:[],
      meetings:[]
    })
    await history.save();
    console.log(newuser);
    return res.status(httpStatus.CREATED).json({ msg: "User created" });
  } catch (e) {
    res.json({ message: `Something went wrong ${e}` });
  }
};

const getUser = async (req, res) => {
  const token = req.cookies?.accessToken;
  if (!token) {
    return res.status(httpStatus.UNAUTHORIZED).json({ message: "Unauthorized" });
  }

  let decoded;
  try {
    decoded = jsonwebtoken.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid or expired token" });
  }

  const userId = decoded.userId;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "User not found" });
    }
    return res.status(httpStatus.OK).json({ user,code:decoded.code });
  } catch (e) {
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${e}` });
  }
};

export { login, register, getUser };
