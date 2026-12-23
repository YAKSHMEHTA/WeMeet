import jsonwebtoken from 'jsonwebtoken';
import { User } from '../Models/User.model.js';

 export const decodeUser = async(req)=>{
     const token = req.cookies.accessToken;
     if(!token){
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "Unauthorized" });
     }
     let decoded;
     try{
        const decoded = jsonwebtoken.verify(token,process.env.ACCESS_TOKEN_SECRET);
        const userId = decoded.userId;
        const user = await User.findById(userId);
            if (!user) {
              return null;
            }
            return user;
     }catch(err){
        console.log('err:', err);
     }
}