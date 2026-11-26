import mongoose from "mongoose";

export const BED_STATUSES = ["available", "occupied", "cleaning", "reserved"];

const bedSchema = new mongoose.Schema(
  {
    ward: { type: mongoose.Schema.Types.ObjectId, ref: "Ward", required: true },
    number: { type: String, required: true, trim: true },
    status: { type: String, enum: BED_STATUSES, default: "available" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

bedSchema.index({ ward: 1, number: 1 }, { unique: true });

export default mongoose.model("Bed", bedSchema);
