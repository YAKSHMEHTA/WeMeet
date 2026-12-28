import jsonwebtoken from 'jsonwebtoken';

export const secretService = (id,secret,role="user",code=-1)=>{
    let token =  jsonwebtoken.sign({userId:id,role:role,code:code},secret);
    return token;
}
