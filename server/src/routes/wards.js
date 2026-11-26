import { Router } from "express";
import { z } from "zod";
import Ward from "../models/Ward.js";
import Bed from "../models/Bed.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(protect);

const wardSchema = z.object({
  name: z.string().min(2),
  floor: z.number().int().optional(),
});

router.get("/", async (_req, res) => {
  res.json(await Ward.find().sort("name"));
});

// Occupancy per ward, used by the summary cards and Recharts
router.get("/summary", async (_req, res) => {
  const summary = await Bed.aggregate([
    { $group: { _id: { ward: "$ward", status: "$status" }, count: { $sum: 1 } } },
    {
      $group: {
        _id: "$_id.ward",
        total: { $sum: "$count" },
        statuses: { $push: { k: "$_id.status", v: "$count" } },
      },
    },
    { $lookup: { from: "wards", localField: "_id", foreignField: "_id", as: "ward" } },
    { $unwind: "$ward" },
    {
      $project: {
        _id: 0,
        wardId: "$ward._id",
        ward: "$ward.name",
        total: 1,
        counts: { $arrayToObject: "$statuses" },
      },
    },
    { $sort: { ward: 1 } },
  ]);

  res.json(
    summary.map((w) => {
      const c = { available: 0, occupied: 0, cleaning: 0, reserved: 0, ...w.counts };
      return { ...w, counts: c, occupancyRate: w.total ? Math.round((c.occupied / w.total) * 100) : 0 };
    })
  );
});

router.post("/", requireRole("admin"), validate(wardSchema), async (req, res) => {
  try {
    res.status(201).json(await Ward.create(req.body));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Ward already exists" });
    throw e;
  }
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  await Bed.deleteMany({ ward: req.params.id });
  await Ward.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
