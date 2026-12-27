import { useContext, useState, useMemo } from "react";
import "../App.css";
import { AuthContext } from "../Contexts/AuthContext"; // setUserData
import axios from "axios";
import { url } from "../prod.js";

const gridBg = {
	backgroundImage: `
    linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)
  `,
	backgroundSize: "56px 56px",
};

export default function Auth() {
	const [mode, setMode] = useState("login");
	const [isAv, setIsAv] = useState(true);
	const [form, setForm] = useState({ name: "", username: "", password: "" });
	const [showPass, setShowPass] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const canSubmit = !isSubmitting && form.username.trim() !== "" && form.password !== "";

	const { handleRegister, handleLogin, setUserData, userData } = useContext(AuthContext);

	const checkUsename = async (value) => {
		const { data } = await axios.post(`${url}/check/isAv`, {
			username: value,
		});
		setIsAv(data.result);
	};

	const debounceCheckUsername = (d, value) => {
		let timer;
		return function () {
			let context = this;
			let args = arguments;
			clearTimeout(timer);
			timer = setTimeout(() => {
				checkUsename.apply(context, args);
			}, d);
		};
	};

	const betterFunction = useMemo(() => {
		return debounceCheckUsername(300, checkUsename);
	}, [url]);

	const handleChange = async (e) => {
		setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
		const name = e.target.name;
		const value = e.target.value;
		if (name === "username") {
			betterFunction(value);
		}

		//console.log('userData:', userData);
	};
	const handleSubmit = async (e) => {
		e.preventDefault();

		if (!canSubmit) return;
		setIsSubmitting(true);
		try {
			if (mode === "signup") {
				if (isAv == false || form.username == "" || form.password == "" || form.name == "") return;
				try {
					console.log("ff:", form.name, form.username, form.password);
					let msg = await handleRegister(form.name, form.username, form.password);
					console.log("msg", msg);
				} catch (e) {
					console.log(e);
				}
			} else if (mode === "login") {
				try {
					if (form.username == "" || form.password == "" ) return;
					let msg = await handleLogin(form.username, form.password);
					console.log(msg);
				} catch (e) {
					console.log(e);
				}
			}
		} catch (err) {
			console.log("err:", err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const inputClass =
		"w-full bg-[#111111] border h-12 rounded-sm border-[#222222] text-[#f0ede8] px-4 py-3 text-sm focus:outline-none focus:border-[#c9a87c] focus:ring-1 focus:ring-[#c9a87c]/20 transition-all duration-200 placeholder:text-[#333333]";

	return (
		<div className="min-h-screen bg-[#0c0c0c] flex flex-col justify-between" style={gridBg}>
			{/* Expanded vertical padding on the parent wrapper */}
			<div className="flex-1 flex items-center justify-center px-6 md:px-12 py-20 md:py-28">
				<div className="w-full max-w-[420px]">
					<div className="flex items-center gap-3 justify-center mb-8">
						<div className="h-px w-8 bg-[#2a2a2a]" />
						<span
							className="text-[#555555] text-[10px] tracking-[0.22em] uppercase"
							style={{ fontFamily: "system-ui, sans-serif" }}
						>
							{mode === "login" ? "Welcome back" : "New account"}
						</span>
						<div className="h-px w-8 bg-[#2a2a2a]" />
					</div>

					<h1
						className="text-[#f0ede8] text-5xl leading-[1.15] text-center mb-12"
						style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
					>
						{mode === "login" ? (
							<>
								Sign <em className="not-italic italic text-[#c9a87c]">in.</em>
							</>
						) : (
							<>
								Get <em className="not-italic italic text-[#c9a87c]">started.</em>
							</>
						)}
					</h1>

					<div className="flex bg-[#111111] border rounded-sm border-[#1e1e1e] p-[4px] mb-10">
						{[
							{ key: "login", label: "Sign in" },
							{ key: "signup", label: "Create account" },
						].map(({ key, label }) => (
							<button
								key={key}
								type="button"
								onClick={() => setMode(key)}
								className={`flex-1 py-2.5 text-xs rounded-sm font-medium tracking-wide transition-all duration-200 ${
									mode === key ? "bg-[#f0ede8] text-[#0c0c0c] shadow-sm" : "text-[#555555] hover:text-[#f0ede8]"
								}`}
							>
								{label}
							</button>
						))}
					</div>

					<form onSubmit={handleSubmit} className="space-y-6">
						{mode === "signup" && (
							<div className="space-y-2">
								<label htmlFor="name" className="block text-[10px] tracking-[0.18em] uppercase text-[#555555]">
									Name
								</label>
								<input
									id="name"
									type="text"
									name="name"
									value={form.name}
									onChange={handleChange}
									placeholder="Your name"
									className={inputClass}
								/>
							</div>
						)}

						<div className="space-y-2">
							<label htmlFor="username" className="block text-[10px] tracking-[0.18em] uppercase text-[#555555]">
								Username
							</label>
							<input
								id="username"
								type="text"
								name="username"
								value={form.username}
								onChange={handleChange}
								placeholder="username"
								className={inputClass}
							/>
							{mode == "signup" &&
								form.username.length > 0 &&
								(isAv == true ? (
									<p style={{ color: "green" }}>username available</p>
								) : (
									<p style={{ color: "red" }}>username not available</p>
								))}
						</div>

						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<label htmlFor="password" className="block text-[10px] tracking-[0.18em] uppercase text-[#555555]">
									Password
								</label>
								{mode === "login" && (
									<a href="#" className="text-[10px] text-[#c9a87c] hover:text-[#d4b88a] transition-colors duration-200">
										Forgot password?
									</a>
								)}
							</div>
							<div className="relative">
								<input
									id="password"
									type={showPass ? "text" : "password"}
									name="password"
									value={form.password}
									onChange={handleChange}
									placeholder="••••••••"
									className={`${inputClass} pr-11`}
								/>
								<button
									type="button"
									aria-label={showPass ? "Hide password" : "Show password"}
									onClick={() => setShowPass((v) => !v)}
									className="absolute right-3.5 top-1/2 overflow-clip h-10 -translate-y-1/2 text-[#444444] hover:text-[#c9a87c] transition-colors duration-200 p-1"
								>
									<span className="material-symbols-outlined h-1 w-2 text-base leading-none" aria-hidden="true">
										{showPass ? "visibility" : "visibility_off"}
									</span>
								</button>
							</div>
						</div>

						{mode === "signup" && (
							<p className="text-[#555555] text-[10px] leading-relaxed pt-2 pb-1">
								By creating an account you agree to our{" "}
								<a
									href="#"
									className="text-[#c9a87c] hover:text-[#d4b88a] hover:underline underline-offset-2 transition-all"
								>
									Terms
								</a>{" "}
								and{" "}
								<a
									href="#"
									className="text-[#c9a87c] hover:text-[#d4b88a] hover:underline underline-offset-2 transition-all"
								>
									Privacy Policy
								</a>
								.
							</p>
						)}

						<button
							type="submit"
							className="w-full h-12 mt-4 bg-[#f0ede8] text-white rounded-sm  py-3 text-sm font-medium tracking-wide hover:bg-white hover:shadow-[0_0_15px_rgba(240,237,232,0.15)] active:scale-[0.98] transition-all duration-200"
							style={mode === "signup" && !isAv && isSubmitting ? { cursor: "not-allowed" } : undefined}
							disabled={!canSubmit}
						>
							{isSubmitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
							{}
						</button>
					</form>

					<div className="flex items-center gap-4 my-9">
						<div className="flex-1 h-px bg-[#1a1a1a]" />
						<span className="text-[#333333] text-[10px] tracking-widest uppercase">or</span>
						<div className="flex-1 h-px bg-[#1a1a1a]" />
					</div>

					<button
						type="button"
						className="w-full h-12 rounded-sm border border-[#222222] bg-transparent text-[#555555] py-3 text-sm hover:border-[#444444] hover:text-[#f0ede8] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2.5"
					>
						<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="16" height="16" />
						Continue with Google
					</button>

					<p className="text-center text-[#555555] text-xs mt-10 tracking-wide">
						{mode === "login" ? (
							<>
								No account?{" "}
								<button
									type="button"
									onClick={() => setMode("signup")}
									className="text-[#c9a87c] hover:text-[#d4b88a] hover:underline underline-offset-2 transition-all duration-200 ml-1"
								>
									Create one
								</button>
							</>
						) : (
							<>
								Have an account?{" "}
								<button
									type="button"
									onClick={() => setMode("login")}
									className="text-[#c9a87c] hover:text-[#d4b88a] text-white hover:underline underline-offset-2 transition-all duration-200 ml-1"
								>
									Sign in
								</button>
							</>
						)}
					</p>
				</div>
			</div>

			<footer className="border-t border-[#141414] px-8 py-6 flex flex-col md:flex-row gap-4 items-center justify-between">
				<span className="text-[#555555] text-xs" style={{ fontFamily: "Georgia, serif" }}>
					Vex
				</span>
				<div className="flex items-center gap-6">
					{["Privacy", "Terms", "Status"].map((item) => (
						<a
							key={item}
							href="#"
							className="text-[#444444] text-[10px] tracking-widest uppercase hover:text-[#f0ede8] transition-colors duration-200"
						>
							{item}
						</a>
					))}
				</div>
			</footer>
		</div>
	);
}
