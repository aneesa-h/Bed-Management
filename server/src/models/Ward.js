import mongoose from "mongoose";

const wardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    floor: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export default mongoose.model("Ward", wardSchema);
