import { Router } from "express";
import { joinedMeeting,sentMsg } from "../Controllers/meeting.controller.js";

const meetingRouter = Router();

meetingRouter.post('/join',joinedMeeting);
meetingRouter.post('/sentmsg',sentMsg);

export default meetingRouter;