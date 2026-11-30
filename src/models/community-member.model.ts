import mongoose, { Schema } from "mongoose";

export interface ICommunityMember {
  community: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  role: "admin" | "moderator" | "member";
  joinedAt: Date;
}

const communityMemberSchema = new Schema<ICommunityMember>(
  {
    community: {
      type: Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["admin", "moderator", "member"],
      default: "member",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Prevent a user from joining the same community more than once.
communityMemberSchema.index({ community: 1, user: 1 }, { unique: true });

const CommunityMember =
  mongoose.models.CommunityMember ||
  mongoose.model<ICommunityMember>("CommunityMember", communityMemberSchema);

export default CommunityMember;
