import mongoose from "mongoose";

const bedLogSchema = new mongoose.Schema(
  {
    bed: { type: mongoose.Schema.Types.ObjectId, ref: "Bed", required: true },
    from: String,
    to: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("BedLog", bedLogSchema);
