import "express-async-errors";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import wardRoutes from "./routes/wards.js";
import bedRoutes from "./routes/beds.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/wards", wardRoutes);
app.use("/api/beds", bedRoutes);

app.use((err, _req, res, _next) => {
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

export default app;
