import request from "supertest";
import { app, startDb, stopDb, resetDb, loginAs, auth } from "./helpers.js";

beforeAll(startDb, 120000);
afterAll(stopDb);
beforeEach(resetDb);

describe("POST /api/auth/login", () => {
  test("returns a token and user for valid credentials", async () => {
    await loginAs("admin");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.dev", password: "secret123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: "admin@test.dev", role: "admin" });
    expect(res.body.user.password).toBeUndefined();
  });

  test("rejects a wrong password", async () => {
    await loginAs("admin");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.dev", password: "wrongpass" });
    expect(res.status).toBe(401);
  });

  test("rejects an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.dev", password: "secret123" });
    expect(res.status).toBe(401);
  });

  test("returns 400 when fields are missing", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty("email");
    expect(res.body.errors).toHaveProperty("password");
  });
});

describe("GET /api/auth/me", () => {
  test("requires a token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  test("rejects a garbage token", async () => {
    const res = await request(app).get("/api/auth/me").set(auth("not-a-real-token"));
    expect(res.status).toBe(401);
  });

  test("returns the current user", async () => {
    const token = await loginAs("nurse");
    const res = await request(app).get("/api/auth/me").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email: "nurse@test.dev", role: "nurse" });
  });
});

describe("POST /api/auth/register", () => {
  const newUser = { name: "New Nurse", email: "new@test.dev", password: "secret123" };

  test("requires authentication", async () => {
    const res = await request(app).post("/api/auth/register").send(newUser);
    expect(res.status).toBe(401);
  });

  test("is forbidden for nurses", async () => {
    const token = await loginAs("nurse");
    const res = await request(app).post("/api/auth/register").set(auth(token)).send(newUser);
    expect(res.status).toBe(403);
  });

  test("lets an admin create a nurse by default", async () => {
    const token = await loginAs("admin");
    const res = await request(app).post("/api/auth/register").set(auth(token)).send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.role).toBe("nurse");
    expect(res.body.password).toBeUndefined();
  });

  test("returns 409 for a duplicate email", async () => {
    const token = await loginAs("admin");
    await request(app).post("/api/auth/register").set(auth(token)).send(newUser);
    const res = await request(app).post("/api/auth/register").set(auth(token)).send(newUser);
    expect(res.status).toBe(409);
  });
});
