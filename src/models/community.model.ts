import mongoose, { Schema } from "mongoose";

export interface ICommunity {
  name: string;
  description: string;
  icon: string;
  color: string;
  owner: mongoose.Types.ObjectId;
  visibility: "public" | "private";
}

const communitySchema = new Schema<ICommunity>(
  {
    name: {
      type: String,
      required: [true, "Community name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    icon: {
      type: String,
      trim: true,
      default: "users",
    },
    color: {
      type: String,
      trim: true,
      default: "#a78bfa",
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
  },
  {
    timestamps: true,
  },
);

const Community =
  mongoose.models.Community || mongoose.model<ICommunity>("Community", communitySchema);

export default Community;
