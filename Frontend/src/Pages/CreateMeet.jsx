import React, { useContext, useRef, useState } from "react";
import { url } from "../prod";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../Contexts/AuthContext";
import { connect, io } from "socket.io-client";
import axios from "axios";

function CreateMeet() {
	const [code, setCode] = useState(null);
	const socketRef = useRef(null);
	const {userData} = useContext(AuthContext);
	const navigate = useNavigate();
	const handleCopy = async (e) => {
		e.preventDefault();
		await navigator.clipboard.writeText(url + "/room/" + code);
		console.log("code:", code);
		return;
	};
	const handleCodeChange = (e) => {
		setCode(e.target.value);
		console.log('userData:', userData);
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		const meetingCode = code?.trim();
		if (!meetingCode) return;

		const socketUrl = import.meta.env.VITE_IS_PROD === "true"
			? url
			: "http://localhost:8000";

		try {
			const response = await axios.post(
				`${socketUrl}/api/v1/me`,
				{},
				{ withCredentials: true }
			);
			const authenticatedUserId = response.data.user._id;
			console.log("Authenticated user:", authenticatedUserId);

			socketRef.current = io.connect(socketUrl, { secure: false });
			socketRef.current.on("connect", () => {
				console.log("Socket connected:", socketRef.current.id);
				socketRef.current.emit("create-meet", meetingCode, authenticatedUserId);
				

				navigate(`/room/${meetingCode}`);
			});
		} catch (error) {
			console.error("Unable to authenticate meeting creator:", error.response?.data || error.message);
		}
		
	};
	

	return (
		<div className="flex justify-center items-center  h-screen w-full">
			<form
				onSubmit={(e) => {
					handleSubmit(e);
				}}
				action="submit"
				className="flex flex-col relative top-[20%] h-full w-[50%]"
			>
				<div className="flex flex-col h-full w-full">
					<h2>Enter meeting code</h2>
					<input
						onChange={(e) => {
							handleCodeChange(e);
						}}
						className="h-10 "
						type="text"
					/>
					<button
						onClick={(e) => {
							handleCopy(e);
						}}
					>
						Copy Link
					</button>
					<button type="submit">Create & Join Meeting</button>
				</div>
			</form>
		</div>
	);
}

export default CreateMeet;
