import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Ward from "./models/Ward.js";
import Bed, { BED_STATUSES } from "./models/Bed.js";

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Ward.deleteMany(), Bed.deleteMany()]);

await User.create([
  { name: "Admin", email: "admin@bedboard.dev", password: "admin123", role: "admin" },
  { name: "Nurse", email: "nurse@bedboard.dev", password: "nurse123", role: "nurse" },
]);

const wards = await Ward.create([
  { name: "ICU", floor: 3 },
  { name: "General Ward", floor: 1 },
  { name: "Pediatrics", floor: 2 },
  { name: "Maternity", floor: 2 },
]);

for (const ward of wards) {
  const beds = Array.from({ length: 10 }, (_, i) => ({
    ward: ward._id,
    number: `${ward.name.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
    status: BED_STATUSES[Math.floor(Math.random() * BED_STATUSES.length)],
  }));
  await Bed.insertMany(beds);
}

console.log("Seeded. Login: admin@bedboard.dev / admin123, nurse@bedboard.dev / nurse123");
await mongoose.disconnect();
