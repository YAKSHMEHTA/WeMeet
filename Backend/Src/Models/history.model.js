import { Schema,model } from "mongoose";

const historySchema = new Schema({
    userId:{type:String,required:true},
    messages:[{type:String}],
    meetings:[{
        code:{type:String},
        date:{type:Date,default:Date.now}
    }]
})

const History = model('HistoryModel',historySchema);

export  {History};