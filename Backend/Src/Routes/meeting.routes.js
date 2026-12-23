import { Router } from "express";
import { joinedMeeting } from "../Controllers/meeting.controller.js";

const meetingRouter = Router();

meetingRouter.post('/join',joinedMeeting);

export default meetingRouter;