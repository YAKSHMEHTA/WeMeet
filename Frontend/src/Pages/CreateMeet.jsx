import React, { useState } from "react";
import { url } from "../prod";
function CreateMeet() {

    const [code,setCode] = useState(null);

    const handleCopy = async(e) =>{
        e.preventDefault();
        await navigator.clipboard.writeText(url+'/'+code);
        console.log('code:', code);
    }

	return (
		<div className="flex justify-center items-center  h-screen w-full" >
			<form action="submit" className="flex flex-col relative top-[20%] h-full w-[50%]">
				<div className="flex flex-col h-full w-full">
					<h2>Enter meeting code</h2>
					<input onChange={(e)=>{console.log('copde',code);  setCode(e.target.value)}} className="h-10 " type="text" />
					<button onClick={(e)=>{handleCopy(e)}} >Copy Link</button>
					<button type="submit">Create & Join Meeting</button>
				</div>
			</form>
		</div>
	);
}

export default CreateMeet;
