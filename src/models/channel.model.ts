import mongoose, { Schema } from "mongoose";

export interface IChannel {
  community: mongoose.Types.ObjectId;
  name: string;
  type: "text" | "voice";
  position: number;
}

const channelSchema = new Schema<IChannel>(
  {
    community: {
      type: Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Channel name is required"],
      trim: true,
      lowercase: true,
      minlength: 1,
      maxlength: 50,
    },
    type: {
      type: String,
      enum: ["text", "voice"],
      default: "text",
    },
    position: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Retrieve channels in their intended display order.
channelSchema.index({ community: 1, position: 1 });

// Prevent duplicate channel names of the same type within a community.
channelSchema.index({ community: 1, name: 1, type: 1 }, { unique: true });

const Channel = mongoose.models.Channel || mongoose.model<IChannel>("Channel", channelSchema);

export default Channel;
