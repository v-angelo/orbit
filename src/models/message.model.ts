import mongoose, { Schema } from "mongoose";

export interface IMessageReaction {
  emoji: string;
  users: mongoose.Types.ObjectId[];
}

export interface IMessage {
  community: mongoose.Types.ObjectId;
  channel: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  replyTo: mongoose.Types.ObjectId | null;
  edited: boolean;
  reactions: IMessageReaction[];
}

const reactionSchema = new Schema(
  {
    emoji: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },

    users: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    _id: false,
  },
);

const messageSchema = new Schema<IMessage>(
  {
    community: {
      type: Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },

    channel: {
      type: Schema.Types.ObjectId,
      ref: "Channel",
      required: true,
    },

    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: 2000,
    },

    replyTo: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    edited: {
      type: Boolean,
      default: false,
    },

    reactions: {
      type: [reactionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// Retrieve messages chronologically within a channel.
messageSchema.index({ channel: 1, createdAt: 1 });

// Support community-scoped channel queries.
messageSchema.index({ community: 1, channel: 1, createdAt: 1 });

const Message = mongoose.models.Message || mongoose.model<IMessage>("Message", messageSchema);

export default Message;
