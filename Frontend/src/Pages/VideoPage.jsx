import React, { useState, useRef, useEffect } from "react";
import { connect, io } from "socket.io-client";
import "../Pages/Landing.css";
import axios from "axios";
import { Route, useNavigate } from "react-router-dom";
import { url } from "../prod";

var connections = {};

function VideoPage() {
	const serverUrl = import.meta.env.VITE_IS_PROD == "false" ? "localhost:8000" : url;
	const peerConfigConnections = {
		iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
	};
	//	import {setTempName,temp} from '../Contexts/AuthContext.jsx'
	const socketIdRef = useRef(null);
	const role = useRef(null);
	const localVideoRef = useRef(null);
	const socketRef = useRef(null);
	const meetingCode = useRef(null);
	const [videoPermission, setVideoPermission] = useState(false);
	const [audioPermission, setAudioPermission] = useState(false);
	const [showChat, setShowChat] = useState(false);
	const [video, setVideo] = useState(false);
	const [screenShare, setscreenShare] = useState(false);
	const [audio, setAudio] = useState(null);
	const [screen, setScreen] = useState(false);
	const [modal, setModal] = useState(null);
	const [messages, setMessages] = useState([]);
	const [newMessage, setNewMessage] = useState(0);
	const [askUsername, setAskUsername] = useState(true);
	const [userName, setUserName] = useState("");
	const videoRef = useRef([]);
	const [videos, setVideos] = useState([]);
	const [message, setMessage] = useState("");

	const dedupeVideos = (items = []) => {
		return items.filter((video, index, arr) => arr.findIndex((item) => item.socketId === video.socketId) === index);
	};

	useEffect(() => {
		const setMeetingCode = () => {
			const url = window.location.href;
			const code = url.split("/").pop();
			meetingCode.current = code;
		};
		setMeetingCode();
	}, []);

	useEffect(() => {
		const getRole = async () => {
			const response = await axios.post(`${url}/api/v1/me`, {}, { withCredentials: true });
			console.log('response:', response);
		};
		getRole();
	}, []);

	const getPermissions = async () => {
		const cameraPermission = await navigator.mediaDevices.getUserMedia({
			video: true,
		});
		if (cameraPermission) {
			setVideoPermission(true);
		} else {
			setVideoPermission(false);
		}
		const micPermission = await navigator.mediaDevices.getUserMedia({
			audio: true,
		});
		if (micPermission) {
			setAudioPermission(true);
		} else {
			setAudioPermission(false);
		}
		if (cameraPermission || micPermission) {
			const userMediaStream = await navigator.mediaDevices.getUserMedia({
				video: true,
				audio: true,
			});
			if (userMediaStream) {
				window.localStream = userMediaStream;
				if (localVideoRef.current) {
					localVideoRef.current.srcObject = userMediaStream;
				}
			}
		}
	};

	let silence = () => {
		let ctx = new AudioContext();
		let oscillator = ctx.createOscillator();
		let dst = oscillator.connect(ctx.createMediaStreamDestination());
		oscillator.start();
		ctx.resume();
		return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
	};

	let black = ({ width = 640, height = 480 } = {}) => {
		let canvas = Object.assign(document.createElement("canvas"), { width, height });
		canvas.getContext("2d").fillRect(0, 0, width, height);
		let stream = canvas.captureStream();
		return Object.assign(stream.getVideoTracks()[0], { enabled: false });
	};

	const getUserMediaSucccess = (stream) => {
		try {
			window.localStream.getTracks().forEach((track) => track.stop());
		} catch (err) {
			console.log(err);
		}
		window.localStream = stream;
		localVideoRef.current.srcObject = stream;
		for (let id in connections) {
			if (id === socketIdRef.current) continue;

			window.localStream.getTracks().forEach((track) => {
				connections[id].addTrack(track, window.localStream);
			});

			connections[id]
				.createOffer()
				.then((description) => {
					connections[id]
						.setLocalDescription(description)
						.then(() => {
							socketRef.current.emit("signal", id, JSON.stringify({ sdp: connections[id].localDescription }));
						})
						.catch((e) => console.log("e:", e));
				})
				.catch((e) => console.log("e:", e));
		}

		stream.getTracks().forEach(
			(track) =>
				(track.onended = () => {
					setScreen(false);
					try {
						let tracks = localVideoRef.current.srcObject.getTracks();
						tracks.forEach((track) => track.stop());
					} catch (e) {
						console.log(e);
					}

					let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
					window.localStream = blackSilence();
					localVideoRef.current.srcObject = window.localStream;

					for (let id in connections) {
						window.localStream.getTracks().forEach((track) => {
							connections[id].addTrack(track, window.localStream);
						});

						connections[id].createOffer().then((description) => {
							connections[id]
								.setLocalDescription(description)
								.then(() => {
									socketRef.current.emit("signal", id, JSON.stringify({ sdp: connections[id].localDescription }));
								})
								.catch((e) => console.log(e));
						});
					}
				}),
		);
	};
	console.log("videos:", videos);
	let gotMessageFromServer = (fromId, message) => {
		var signal = JSON.parse(message);

		if (fromId !== socketIdRef.current) {
			if (signal.sdp) {
				connections[fromId]
					.setRemoteDescription(new RTCSessionDescription(signal.sdp))
					.then(() => {
						if (signal.sdp.type === "offer") {
							connections[fromId]
								.createAnswer()
								.then((description) => {
									connections[fromId]
										.setLocalDescription(description)
										.then(() => {
											socketRef.current.emit(
												"signal",
												fromId,
												JSON.stringify({ sdp: connections[fromId].localDescription }),
											);
										})
										.catch((e) => console.log(e));
								})
								.catch((e) => console.log(e));
						}
					})
					.catch((e) => console.log(e));
			}

			if (signal.ice) {
				connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch((e) => console.log(e));
			}
		}
	};

	const connectToSocket = () => {
		socketRef.current = io.connect(serverUrl, { secure: false });
		socketRef.current.on("signal", gotMessageFromServer);

		socketRef.current.on("connect", () => {
			socketRef.current.emit("join-call", window.location.href);
			socketIdRef.current = socketRef.current.id;

			socketRef.current.on("chat-message", addMessage);
			socketRef.current.on("user-left", (id) => {
				setVideos((videos) => dedupeVideos(videos.filter((video) => video.socketId !== id)));
			});
		});

		socketRef.current.on("get:profile",(role)=>{
					console.log('roleeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee:', role);
				})

		socketRef.current.on("user-joined", (id, clients) => {
			console.log("clients:", clients);
			clients.forEach((socketListId) => {
				if (socketListId === socketIdRef.current) return;
				if (connections[socketListId]) return;
				connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

				connections[socketListId].onicecandidate = (event) => {
					if (event.candidate !== null) {
						socketRef.current.emit("signal", socketListId, JSON.stringify({ ice: event.candidate }));
					}
				};
				connections[socketListId].ontrack = (event) => {
					const stream = event.streams[0];
					let videoExists = videoRef.current.find((video) => video.socketId === socketListId);

					console.log("FINDING ID: ", socketListId);
					if (videoExists) {
						setVideos((videos) => {
							console.log("found video");
							const updatedVideos = dedupeVideos(
								videos.map((video) => (video.socketId === socketListId ? { ...video, stream: stream } : video)),
							);
							videoRef.current = updatedVideos;
							return updatedVideos;
						});
					} else {
						let newVideo = {
							socketId: socketListId,
							stream: stream,
							autoPlay: true,
							playsInline: true,
						};
						setVideos((videos) => {
							const updatedVideos = dedupeVideos([...videos, newVideo]);
							videoRef.current = updatedVideos;
							return updatedVideos;
						});
					}
				};
				if (window.localStream !== undefined && window.localStream !== null) {
					window.localStream.getTracks().forEach((track) => {
						connections[socketListId].addTrack(track, window.localStream);
					});
				} else {
					// todo
					let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
					window.localStream = blackSilence();
					window.localStream.getTracks().forEach((track) => {
						connections[socketListId].addTrack(track, window.localStream);
					});
				}
			});
			if (id === socketIdRef.current) {
				for (let id2 in connections) {
					if (id2 === socketIdRef.current) continue;
					try {
						// FIX 5: Replace addStream with addTrack loop
						window.localStream.getTracks().forEach((track) => {
							connections[id2].addTrack(track, window.localStream);
						});
					} catch (err) {}
					connections[id2].createOffer().then((description) => {
						connections[id2]
							.setLocalDescription(description)
							.then(() => {
								socketRef.current.emit("signal", id2, JSON.stringify({ sdp: connections[id2].localDescription }));
							})
							.catch((err) => {
								console.log(err);
							});
					});
				}
			}
		});
	};

	const getMedia = () => {
		setVideo(videoPermission);
		setAudio(audioPermission);
		connectToSocket();
	};

	console.log(videos);
	console.log("localVideoRef:", localVideoRef);
	console.log("video:", video);

	useEffect(() => {
		getPermissions();
	}, []);

	const getUserMedia = () => {
		if ((video && videoPermission) || (audio && audioPermission)) {
			navigator.mediaDevices
				.getUserMedia({ video: video, audio: audio })
				.then(getUserMediaSucccess)
				.then((stream) => {
					console.log("stream", stream);
				})
				.catch((e) => {
					console.log(e);
				});
		} else {
			try {
				if (localVideoRef.current && localVideoRef.current.srcObject) {
					let tracks = localVideoRef.current.srcObject.getTracks();
					tracks.forEach((track) => track.stop());
				}
			} catch (e) {
				console.log(e);
			}
		}
	};

	console.log(videos.length);
	useEffect(() => {
		if (video !== undefined || audio !== undefined) {
			getUserMedia();
		}
	}, [audio, video]);

	const handleJoin = async () => {
		const display = userName.trim() || "Guest";
		getMedia();
		try {
			localStorage.setItem("displayName", display);
			setAudio(false);
			setVideo(false);
			const videoStream = window.localStream.getVideoTracks()[0];
			const audioStream = window.localStream.getAudioTracks()[0];
			videoStream.enabled = false;
			audioStream.enabled = false;
		} catch (e) {
			console.log("e:", e);
		}
		setAskUsername(false);
		const { data } = await axios.post(url + "/meeting/join", { code: meetingCode.current }, { withCredentials: true });
		console.log("res", data);
	};

	const handleVideoIcon = () => {
		if (window.localStream) {
			const videoTrack = window.localStream.getVideoTracks()[0];
			if (videoTrack) {
				videoTrack.enabled = !videoTrack.enabled;
			}
		}
		setVideo(!video);
	};

	const handleAudioMute = () => {
		setAudio(!audio);
	};

	const getDsiplayMediaSuccess = (stream) => {
		try {
			window.localStream.getTracks().forEach((track) => track.stop());
		} catch (error) {
			console.log("error:", error);
		}
		window.localStream = stream;
		localVideoRef.current.srcObject = stream;
		for (let id in connections) {
			if (id == socketIdRef.current) continue;
			connections[id].addStream(window.localStream);
			connections[id].createOffer().then((description) => {
				connections[id]
					.setLocalDescription(description)
					.then(() => {
						socketRef.current.emit("signal", id, JSON.stringify({ sdp: connections[id].localDescription }));
					})
					.catch((err) => console.log("err:", err));
			});
		}
		stream.getTracks().forEach(
			(track) =>
				(track.onended = () => {
					setScreen(false);
					try {
						let tracks = localVideoRef.current.srcObject.getTracks();
						tracks.forEach((track) => track.stop());
					} catch (e) {
						console.log(e);
					}

					let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
					window.localStream = blackSilence();
					localVideoRef.current.srcObject = window.localStream;

					getUserMedia();
				}),
		);
	};

	const getDsiplayMedia = async () => {
		if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
			console.log("Screen sharing is not supported in this browser.");
			return;
		}

		try {
			const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
			getDsiplayMediaSuccess(stream);
		} catch (e) {
			console.log(e);
			setScreen(false);
			setscreenShare(false);
		}
	};

	const handleScreen = () => {
		const nextScreenState = !screen;
		setScreen(nextScreenState);
		setscreenShare(nextScreenState);
	};

	useEffect(() => {
		if (screen) {
			getDsiplayMedia();
		}
	}, [screen]);

	const handleSendMessage = async (e) => {
		e.preventDefault();
		socketRef.current.emit("chat-message", message, userName);
		const { data } = await axios.post(url + "/meeting/sentmsg", { msg: message }, { withCredentials: true });
		console.log("res:", data);
		setMessage("");
	};

	const addMessage = async (data, sender, senderSocketId) => {
		setMessages((prevMessages) => [...prevMessages, { sender: sender, data: data }]);
		// console.log('data,sender,senderSocketId:', data,sender,senderSocketId);

		if (senderSocketId !== socketIdRef.current) {
			setNewMessage((prev) => prev + 1);
		}
	};
	let router = useNavigate();
	const handleEndCall = () => {
		try {
			let tracks = localVideoRef.current.srcObject.getTracks();
			tracks.forEach((track) => track.stop());
			Object.values(connections).forEach((pc) => pc.close());
			socketRef.current?.disconnect();
			window.localStream?.getTracks().forEach((track) => track.stop());
			window.localStream = null;
			socketRef.current.emit("disconnect");
		} catch (error) {
			console.log(error);
		}
		router("/");
	};

	return (
		<div className="z-50">
			{askUsername ? (
				<div className="fixed inset-0 z-60 flex items-center justify-center overflow-y-auto bg-black/45 p-3 sm:p-6">
					<div className="w-full max-w-3xl rounded-xl bg-(--bg) p-4 shadow-[0_10px_40px_rgba(0,0,0,0.4)] sm:p-6">
						<div className="flex flex-col items-stretch gap-5 md:flex-row md:items-center md:gap-6">
							<div className="flex w-full min-w-0 flex-col items-center gap-3 md:w-90 md:flex-none">
								<video
									ref={localVideoRef}
									autoPlay
									muted
									playsInline
									className="aspect-video w-full max-w-90 rounded-lg bg-black object-cover"
								/>
								<div className="text-sm text-(--sub)">This is your camera preview</div>
							</div>

							<div className="min-w-0 flex-1">
								<h2 className="mb-2 text-xl font-semibold sm:text-2xl">Enter your display name</h2>
								<p className="mt-0 text-sm text-(--sub) sm:text-base">Others in the meeting will see this name.</p>
								<input
									className="joinInput mt-3 w-full"
									placeholder="Your name"
									value={userName}
									onChange={(e) => setUserName(e.target.value)}
								/>

								<div className="mt-5 flex flex-col gap-3 sm:flex-row">
									<button className="joinGo ctaMain w-full sm:w-auto" onClick={handleJoin}>
										Join meeting
									</button>
									<button
										className="ctaSec w-full sm:w-auto"
										onClick={() => {
											setUserName("");
											try {
												localStorage.removeItem("displayName");
											} catch (e) {}
										}}
									>
										Clear
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			) : (
				<>
					<div className="flex  h-screen">
						{videos.map((vid, idx) => {
							return (
								<div key={vid.socketId} className="videosView   h-full w-full">
									<h2>{vid.socketId}</h2>
									<video
										data-socket={vid.socketId}
										ref={(ref) => {
											if (ref && vid.stream) {
												ref.srcObject = vid.stream;
											}
										}}
										style={{
											width: 320,
											height: 180,
											background: "#000",
											borderRadius: 8,
											objectFit: "cover",
										}}
										playsInline
										autoPlay
									></video>
								</div>
							);
						})}
					</div>
					<div className="flex justify-center  items-center ">
						<div className="videoBar h-20 w-[80%] relative flex justify-evenly items-center  ">
							<div onClick={handleAudioMute}>
								{audio == true ? (
									<span className="material-symbols-outlined scale-150">mic</span>
								) : (
									<span className="material-symbols-outlined scale-150">mic_off</span>
								)}
							</div>
							<div onClick={handleVideoIcon}>
								{video == true ? (
									<span className="material-symbols-outlined scale-150">video_camera_front</span>
								) : (
									<span className="material-symbols-outlined  scale-150">video_camera_front_off</span>
								)}
							</div>
							<div onClick={() => setShowChat(!showChat)}>
								<span className="material-symbols-outlined scale-150">chat</span>
							</div>
							<div onClick={handleScreen}>
								{screenShare === false ? (
									<span className="material-symbols-outlined scale-150">screen_share</span>
								) : (
									<span className="material-symbols-outlined scale-150">stop_screen_share</span>
								)}
							</div>
							<>
								<span onClick={handleEndCall} className="material-symbols-outlined text-blue-800 scale-150">
									call_end
								</span>
							</>
						</div>
					</div>

					<video
						className="absolute bottom-5 left-5"
						ref={localVideoRef}
						autoPlay
						muted
						playsInline
						style={{
							width: 320,
							height: 180,
							background: "#000",
							borderRadius: 8,
							objectFit: "cover",
						}}
					/>
				</>
			)}
			{showChat && (
				<div className="absolute top-0 right-0 h-screen w-[35%] bg-red-700 z-50">
					<div className="chat-area overflow-y-scroll flex h-full w-full flex-col">
						{messages.length > 0
							? messages.map((item, idx) => {
									return (
										<div className="" key={idx}>
											<p>{item.sender}</p>
											<p>{item.data}</p>
										</div>
									);
								})
							: null}
					</div>
					<div className="send-msg-box absolute overflow-y-clip w-full h-15 bottom-0">
						<form className="h-full w-full flex   " action="">
							<input
								value={message}
								onChange={(e) => setMessage(e.target.value)}
								type="text"
								className="bg-blue-500 w-[72%] h-full"
							/>
							<button
								onClick={(e) => {
									handleSendMessage(e);
								}}
								className="w-[25%] h-full bg-black "
							>
								<span className="material-symbols-outlined scale-150">send</span>
							</button>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}

export default VideoPage;
