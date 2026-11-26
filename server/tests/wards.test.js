import request from "supertest";
import { app, startDb, stopDb, resetDb, loginAs, auth } from "./helpers.js";
import Ward from "../src/models/Ward.js";
import Bed from "../src/models/Bed.js";

beforeAll(startDb, 120000);
afterAll(stopDb);
beforeEach(resetDb);

describe("wards access", () => {
  test("requires authentication", async () => {
    const res = await request(app).get("/api/wards");
    expect(res.status).toBe(401);
  });

  test("nurse can list wards", async () => {
    const token = await loginAs("nurse");
    await Ward.create({ name: "ICU" });
    const res = await request(app).get("/api/wards").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe("POST /api/wards", () => {
  test("nurse is forbidden", async () => {
    const token = await loginAs("nurse");
    const res = await request(app).post("/api/wards").set(auth(token)).send({ name: "ICU" });
    expect(res.status).toBe(403);
  });

  test("admin can create a ward", async () => {
    const token = await loginAs("admin");
    const res = await request(app).post("/api/wards").set(auth(token)).send({ name: "ICU", floor: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: "ICU", floor: 3 });
  });

  test("returns 409 for a duplicate name", async () => {
    const token = await loginAs("admin");
    await request(app).post("/api/wards").set(auth(token)).send({ name: "ICU" });
    const res = await request(app).post("/api/wards").set(auth(token)).send({ name: "ICU" });
    expect(res.status).toBe(409);
  });

  test("returns 400 for an invalid body", async () => {
    const token = await loginAs("admin");
    const res = await request(app).post("/api/wards").set(auth(token)).send({ name: "X" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/wards/summary", () => {
  test("counts statuses and calculates occupancy per ward", async () => {
    const token = await loginAs("nurse");
    const ward = await Ward.create({ name: "ICU" });
    await Bed.create([
      { ward: ward._id, number: "1", status: "occupied" },
      { ward: ward._id, number: "2", status: "occupied" },
      { ward: ward._id, number: "3", status: "available" },
      { ward: ward._id, number: "4", status: "cleaning" },
    ]);

    const res = await request(app).get("/api/wards/summary").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      ward: "ICU",
      total: 4,
      occupancyRate: 50,
      counts: { available: 1, occupied: 2, cleaning: 1, reserved: 0 },
    });
  });
});

describe("DELETE /api/wards/:id", () => {
  test("admin deletes the ward and its beds", async () => {
    const token = await loginAs("admin");
    const ward = await Ward.create({ name: "ICU" });
    await Bed.create({ ward: ward._id, number: "1" });

    const res = await request(app).delete(`/api/wards/${ward._id}`).set(auth(token));
    expect(res.status).toBe(204);
    expect(await Ward.countDocuments()).toBe(0);
    expect(await Bed.countDocuments()).toBe(0);
  });

  test("nurse is forbidden", async () => {
    const token = await loginAs("nurse");
    const ward = await Ward.create({ name: "ICU" });
    const res = await request(app).delete(`/api/wards/${ward._id}`).set(auth(token));
    expect(res.status).toBe(403);
  });
});
