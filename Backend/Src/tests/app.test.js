import { describe, expect, it ,vi} from "vitest";
import { User } from "../Models/User.model.js";
import request from "supertest";
import app from "../app.js";

describe("GET /home", () => {
	it("returns the home response without connecting to MongoDB", async () => {
		const response = await request(app).get("/home");

		expect(response.status).toBe(200);
		expect(response.status).toBe(200);
		expect(response.body).toEqual({ Hello: "world" });
	});
});

describe("POST /check/isAV", () => {
	it("should return the username availability", async () => {
        vi.spyOn(User, "findOne").mockResolvedValue(null);
		const response = await request(app).post("/check/isAv").send({ username: "nfuis783wb4whfs3qw" });
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ result: true });
	});
});
