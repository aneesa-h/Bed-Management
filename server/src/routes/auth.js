import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = loginSchema.extend({
  name: z.string().min(2),
  role: z.enum(["admin", "nurse"]).default("nurse"),
});

router.post("/login", validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  if (!user || !(await user.matchPassword(req.body.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  res.json({
    token: signToken(user._id),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// Only admins can create staff accounts
router.post("/register", protect, requireRole("admin"), validate(registerSchema), async (req, res) => {
  if (await User.exists({ email: req.body.email })) {
    return res.status(409).json({ message: "Email already registered" });
  }
  const user = await User.create(req.body);
  res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
});

router.get("/me", protect, (req, res) => {
  const { _id, name, email, role } = req.user;
  res.json({ id: _id, name, email, role });
});

export default router;
