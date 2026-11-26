import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Ward from "../src/models/Ward.js";
import Bed from "../src/models/Bed.js";
import BedLog from "../src/models/BedLog.js";

let mongod;

export async function startDb() {
  process.env.JWT_SECRET = "test-secret";
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  // make sure unique indexes exist before tests rely on them
  await Promise.all([User.init(), Ward.init(), Bed.init()]);
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongod?.stop();
}

export async function resetDb() {
  await Promise.all([User.deleteMany(), Ward.deleteMany(), Bed.deleteMany(), BedLog.deleteMany()]);
}

// Creates a user with the given role and returns a login token
export async function loginAs(role = "nurse") {
  const email = `${role}@test.dev`;
  await User.create({ name: role, email, password: "secret123", role });
  const res = await request(app).post("/api/auth/login").send({ email, password: "secret123" });
  return res.body.token;
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });
export { app };
