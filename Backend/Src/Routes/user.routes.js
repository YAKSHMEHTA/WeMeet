import { Router } from "express";
import { login, register, getUser } from "../Controllers/user.controller.js";


const router = Router()

router.route("/login").post(login)
router.route("/register").post(register)
router.route("/add_activity")
router.route("/me").post(getUser)

export default router