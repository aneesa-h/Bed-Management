import { Router } from "express";
import { z } from "zod";
import Bed, { BED_STATUSES } from "../models/Bed.js";
import BedLog from "../models/BedLog.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(protect);

const createSchema = z.object({ ward: z.string().length(24), number: z.string().min(1) });
const statusSchema = z.object({ status: z.enum(BED_STATUSES) });

// GET /api/beds?ward=<id>&status=available
router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.ward) filter.ward = req.query.ward;
  if (req.query.status) filter.status = req.query.status;
  res.json(await Bed.find(filter).populate("ward", "name").sort("number"));
});

router.post("/", requireRole("admin"), validate(createSchema), async (req, res) => {
  try {
    res.status(201).json(await Bed.create(req.body));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Bed number already exists in this ward" });
    throw e;
  }
});

// Admin and nurse can change status; every change is logged
router.patch("/:id/status", validate(statusSchema), async (req, res) => {
  const bed = await Bed.findById(req.params.id);
  if (!bed) return res.status(404).json({ message: "Bed not found" });

  const from = bed.status;
  if (from === req.body.status) return res.json(bed);

  bed.status = req.body.status;
  bed.updatedBy = req.user._id;
  await bed.save();
  await BedLog.create({ bed: bed._id, from, to: bed.status, changedBy: req.user._id });
  res.json(bed);
});

router.get("/:id/history", async (req, res) => {
  res.json(await BedLog.find({ bed: req.params.id }).populate("changedBy", "name").sort("-createdAt").limit(20));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  await Bed.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
