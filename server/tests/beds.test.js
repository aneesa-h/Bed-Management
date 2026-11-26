import mongoose from "mongoose";
import request from "supertest";
import { app, startDb, stopDb, resetDb, loginAs, auth } from "./helpers.js";
import Ward from "../src/models/Ward.js";
import Bed from "../src/models/Bed.js";
import BedLog from "../src/models/BedLog.js";

beforeAll(startDb, 120000);
afterAll(stopDb);
beforeEach(resetDb);

async function makeBed(overrides = {}) {
  const ward = await Ward.create({ name: `Ward-${Math.random()}` });
  return Bed.create({ ward: ward._id, number: "B-01", ...overrides });
}

describe("GET /api/beds", () => {
  test("requires authentication", async () => {
    const res = await request(app).get("/api/beds");
    expect(res.status).toBe(401);
  });

  test("filters by status", async () => {
    const token = await loginAs("nurse");
    const ward = await Ward.create({ name: "ICU" });
    await Bed.create([
      { ward: ward._id, number: "1", status: "available" },
      { ward: ward._id, number: "2", status: "occupied" },
    ]);

    const res = await request(app).get("/api/beds?status=available").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].number).toBe("1");
  });

  test("filters by ward", async () => {
    const token = await loginAs("nurse");
    const a = await Ward.create({ name: "A-Ward" });
    const b = await Ward.create({ name: "B-Ward" });
    await Bed.create([
      { ward: a._id, number: "1" },
      { ward: b._id, number: "1" },
    ]);

    const res = await request(app).get(`/api/beds?ward=${a._id}`).set(auth(token));
    expect(res.body).toHaveLength(1);
  });
});

describe("POST /api/beds", () => {
  test("nurse is forbidden", async () => {
    const token = await loginAs("nurse");
    const ward = await Ward.create({ name: "ICU" });
    const res = await request(app)
      .post("/api/beds")
      .set(auth(token))
      .send({ ward: String(ward._id), number: "1" });
    expect(res.status).toBe(403);
  });

  test("admin creates a bed that starts as available", async () => {
    const token = await loginAs("admin");
    const ward = await Ward.create({ name: "ICU" });
    const res = await request(app)
      .post("/api/beds")
      .set(auth(token))
      .send({ ward: String(ward._id), number: "1" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("available");
  });

  test("returns 409 for a duplicate bed number in the same ward", async () => {
    const token = await loginAs("admin");
    const ward = await Ward.create({ name: "ICU" });
    const body = { ward: String(ward._id), number: "1" };
    await request(app).post("/api/beds").set(auth(token)).send(body);
    const res = await request(app).post("/api/beds").set(auth(token)).send(body);
    expect(res.status).toBe(409);
  });
});

describe("PATCH /api/beds/:id/status", () => {
  test("nurse can change status and the change is logged", async () => {
    const token = await loginAs("nurse");
    const bed = await makeBed();

    const res = await request(app)
      .patch(`/api/beds/${bed._id}/status`)
      .set(auth(token))
      .send({ status: "occupied" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("occupied");

    const logs = await BedLog.find({ bed: bed._id });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ from: "available", to: "occupied" });
  });

  test("does not log when the status is unchanged", async () => {
    const token = await loginAs("nurse");
    const bed = await makeBed({ status: "cleaning" });

    const res = await request(app)
      .patch(`/api/beds/${bed._id}/status`)
      .set(auth(token))
      .send({ status: "cleaning" });

    expect(res.status).toBe(200);
    expect(await BedLog.countDocuments()).toBe(0);
  });

  test("rejects an invalid status", async () => {
    const token = await loginAs("nurse");
    const bed = await makeBed();
    const res = await request(app)
      .patch(`/api/beds/${bed._id}/status`)
      .set(auth(token))
      .send({ status: "broken" });
    expect(res.status).toBe(400);
  });

  test("returns 404 for a bed that does not exist", async () => {
    const token = await loginAs("nurse");
    const res = await request(app)
      .patch(`/api/beds/${new mongoose.Types.ObjectId()}/status`)
      .set(auth(token))
      .send({ status: "occupied" });
    expect(res.status).toBe(404);
  });

  test("returns 400 for a malformed id instead of crashing", async () => {
    const token = await loginAs("nurse");
    const res = await request(app)
      .patch("/api/beds/not-an-id/status")
      .set(auth(token))
      .send({ status: "occupied" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/beds/:id/history", () => {
  test("returns changes newest first with the staff name", async () => {
    const token = await loginAs("nurse");
    const bed = await makeBed();

    await request(app).patch(`/api/beds/${bed._id}/status`).set(auth(token)).send({ status: "occupied" });
    await request(app).patch(`/api/beds/${bed._id}/status`).set(auth(token)).send({ status: "cleaning" });

    const res = await request(app).get(`/api/beds/${bed._id}/history`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ from: "occupied", to: "cleaning" });
    expect(res.body[0].changedBy.name).toBe("nurse");
  });
});

describe("DELETE /api/beds/:id", () => {
  test("nurse is forbidden, admin succeeds", async () => {
    const nurse = await loginAs("nurse");
    const admin = await loginAs("admin");
    const bed = await makeBed();

    const denied = await request(app).delete(`/api/beds/${bed._id}`).set(auth(nurse));
    expect(denied.status).toBe(403);

    const ok = await request(app).delete(`/api/beds/${bed._id}`).set(auth(admin));
    expect(ok.status).toBe(204);
    expect(await Bed.countDocuments()).toBe(0);
  });
});
