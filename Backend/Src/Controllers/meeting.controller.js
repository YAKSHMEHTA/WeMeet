import { History } from "../Models/history.model.js";
import { getUser } from "./user.controller.js";
import { decodeUser } from "../Service/decodeUser.js";

export const joinedMeeting = async(req,res)=>{
    const user  = await decodeUser(req);
    console.log('user:', user);
    const { code }= req.body;
    const history = await History.findOne({userId:user._id});
    console.log('history:', history);
    history.meetings.push({code:code});
    await history.save();

    return res.json({msg:'user joined metting'});

}
