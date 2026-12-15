import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import connectDB from "@/lib/mongodb";

import Channel from "@/models/channel.model";
import Community from "@/models/community.model";
import CommunityMember from "@/models/community-member.model";
import Message, { type IMessageReaction } from "@/models/message.model";

import {
  createMessageSchema,
  toggleReactionSchema,
  updateMessageSchema,
} from "@/schemas/message.schema";

import {
  publishMessageCreated,
  publishMessageUpdated,
  publishMessageReaction,
  publishMessageDeleted,
} from "@/lib/socket-events";

// GET: Retrieve paginated messages from a community channel.
export async function getCommunityChannelMessagesController(
  communityId: string,
  channelId: string,
  userId: string,
  cursor?: string,
) {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId)
    ) {
      return NextResponse.json({ message: "Invalid community or channel ID" }, { status: 400 });
    }

    if (cursor && !mongoose.Types.ObjectId.isValid(cursor)) {
      return NextResponse.json({ message: "Invalid message cursor" }, { status: 400 });
    }

    await connectDB();

    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const channel = await Channel.findOne({
      _id: channelId,
      community: communityId,
    });

    if (!channel) {
      return NextResponse.json({ message: "Channel not found" }, { status: 404 });
    }

    if (channel.type !== "text") {
      return NextResponse.json(
        { message: "Messages are only available in text channels" },
        { status: 400 },
      );
    }

    const query: Record<string, unknown> = {
      community: communityId,
      channel: channelId,
    };

    if (cursor) {
      query._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const messages = await Message.find(query)
      .sort({ _id: -1 })
      .limit(51)
      .populate("sender", "username displayName avatar")
      .populate({
        path: "replyTo",
        select: "content sender createdAt",
        populate: {
          path: "sender",
          select: "username displayName avatar",
        },
      })
      .lean();

    const hasMore = messages.length > 50;
    const paginatedMessages = messages.slice(0, 50).reverse();

    const formattedMessages = paginatedMessages.map((message) => ({
      ...message,
      reactions: (message.reactions ?? [])
        .filter((reaction: IMessageReaction) => reaction.users.length > 0)
        .map((reaction: IMessageReaction) => ({
          emoji: reaction.emoji,
          count: reaction.users.length,
          reacted: reaction.users.some((id) => id.toString() === userId),
        })),
    }));

    return NextResponse.json(
      {
        messages: formattedMessages,
        nextCursor: hasMore ? (paginatedMessages[0]?._id.toString() ?? null) : null,
        hasMore,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get community channel messages error:", error);

    return NextResponse.json({ message: "Failed to retrieve messages" }, { status: 500 });
  }
}

// POST: Create a message in a community channel.
export async function createCommunityChannelMessageController(
  request: NextRequest,
  communityId: string,
  channelId: string,
  userId: string,
) {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId)
    ) {
      return NextResponse.json({ message: "Invalid community or channel ID" }, { status: 400 });
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = createMessageSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid message data",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const channel = await Channel.findOne({
      _id: channelId,
      community: communityId,
    });

    if (!channel) {
      return NextResponse.json({ message: "Channel not found" }, { status: 404 });
    }

    if (channel.type !== "text") {
      return NextResponse.json(
        { message: "Messages are only available in text channels" },
        { status: 400 },
      );
    }

    const { content, replyTo } = validation.data;

    // Ensure replies reference a message in this same channel.
    if (replyTo) {
      const originalMessage = await Message.findOne({
        _id: replyTo,
        community: communityId,
        channel: channelId,
      });

      if (!originalMessage) {
        return NextResponse.json(
          { message: "Reply message not found in this channel" },
          { status: 404 },
        );
      }
    }

    const message = await Message.create({
      community: communityId,
      channel: channelId,
      sender: userId,
      content,
      replyTo,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "username displayName avatar")
      .populate({
        path: "replyTo",
        select: "content sender createdAt",
        populate: {
          path: "sender",
          select: "username displayName avatar",
        },
      })
      .lean();

    if (populatedMessage) {
      await publishMessageCreated({
        communityId,
        channelId,
        message: populatedMessage,
      });
    }

    return NextResponse.json(
      {
        message: "Message sent successfully",
        data: populatedMessage,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create community channel message error:", error);

    return NextResponse.json({ message: "Failed to send message" }, { status: 500 });
  }
}

// PATCH: Edit an existing message.
export async function updateMessageController(
  request: NextRequest,
  communityId: string,
  channelId: string,
  messageId: string,
  userId: string,
) {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId) ||
      !mongoose.Types.ObjectId.isValid(messageId)
    ) {
      return NextResponse.json(
        { message: "Invalid community, channel, or message ID" },
        { status: 400 },
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = updateMessageSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid message data",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const message = await Message.findOne({
      _id: messageId,
      community: communityId,
      channel: channelId,
    });

    if (!message) {
      return NextResponse.json({ message: "Message not found" }, { status: 404 });
    }

    if (message.sender.toString() !== userId) {
      return NextResponse.json({ message: "You can only edit your own messages" }, { status: 403 });
    }

    message.content = validation.data.content;
    message.edited = true;

    await message.save();

    const updatedMessage = await Message.findById(messageId)
      .populate("sender", "username displayName avatar")
      .populate({
        path: "replyTo",
        select: "content sender createdAt",
        populate: {
          path: "sender",
          select: "username displayName avatar",
        },
      })
      .lean();

    if (updatedMessage) {
      await publishMessageUpdated({
        communityId,
        channelId,
        messageId,
        content: updatedMessage.content,
        edited: updatedMessage.edited,
        updatedAt: updatedMessage.updatedAt.toISOString(),
      });
    }

    return NextResponse.json(
      {
        message: "Message updated successfully",
        data: updatedMessage,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Update message error:", error);

    return NextResponse.json({ message: "Failed to update message" }, { status: 500 });
  }
}

// DELETE: Delete an existing message.
export async function deleteMessageController(
  communityId: string,
  channelId: string,
  messageId: string,
  userId: string,
) {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId) ||
      !mongoose.Types.ObjectId.isValid(messageId)
    ) {
      return NextResponse.json(
        { message: "Invalid community, channel, or message ID" },
        { status: 400 },
      );
    }

    await connectDB();

    const message = await Message.findOne({
      _id: messageId,
      community: communityId,
      channel: channelId,
    });

    if (!message) {
      return NextResponse.json({ message: "Message not found" }, { status: 404 });
    }

    const isSender = message.sender.toString() === userId;

    const community = await Community.findById(communityId).select("owner");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select("role");

    const isOwner = community.owner.toString() === userId;

    const hasManagementPermission = membership && ["admin", "moderator"].includes(membership.role);

    if (!isSender && !isOwner && !hasManagementPermission) {
      return NextResponse.json(
        { message: "You do not have permission to delete this message" },
        { status: 403 },
      );
    }

    await Message.findOneAndDelete({
      _id: messageId,
      community: communityId,
      channel: channelId,
    });

    await publishMessageDeleted({
      communityId,
      channelId,
      messageId,
    });

    return NextResponse.json(
      { message: "Message deleted successfully", messageId },
      { status: 200 },
    );
  } catch (error) {
    console.error("Delete message error:", error);

    return NextResponse.json({ message: "Failed to delete message" }, { status: 500 });
  }
}

// POST: Toggle a reaction on an existing message.
export async function toggleMessageReactionController(
  request: NextRequest,
  communityId: string,
  channelId: string,
  messageId: string,
  userId: string,
) {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId) ||
      !mongoose.Types.ObjectId.isValid(messageId)
    ) {
      return NextResponse.json(
        { message: "Invalid community, channel, or message ID" },
        { status: 400 },
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = toggleReactionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid reaction data",
          errors: z.treeifyError(validation.error),
        },
        { status: 400 },
      );
    }

    await connectDB();

    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const channel = await Channel.findOne({
      _id: channelId,
      community: communityId,
    });

    if (!channel) {
      return NextResponse.json({ message: "Channel not found" }, { status: 404 });
    }

    if (channel.type !== "text") {
      return NextResponse.json(
        { message: "Reactions are only available in text channels" },
        { status: 400 },
      );
    }

    const message = await Message.findOne({
      _id: messageId,
      community: communityId,
      channel: channelId,
    });

    if (!message) {
      return NextResponse.json({ message: "Message not found" }, { status: 404 });
    }

    const { emoji } = validation.data;
    const userAlreadyReacted = (message.reactions ?? []).some(
      (reaction: IMessageReaction) =>
        reaction.emoji === emoji && reaction.users.some((id) => id.toString() === userId),
    );

    if (userAlreadyReacted) {
      const reaction = message.reactions.find((item: IMessageReaction) => item.emoji === emoji);

      if (reaction) {
        reaction.users = reaction.users.filter(
          (id: mongoose.Types.ObjectId) => id.toString() !== userId,
        );

        if (reaction.users.length === 0) {
          message.reactions = message.reactions.filter(
            (item: IMessageReaction) => item.emoji !== emoji,
          );
        }
      }
    } else {
      const reaction = message.reactions.find((item: IMessageReaction) => item.emoji === emoji);

      if (reaction) {
        reaction.users.push(new mongoose.Types.ObjectId(userId));
      } else {
        message.reactions.push({
          emoji,
          users: [new mongoose.Types.ObjectId(userId)],
        });
      }
    }

    await message.save();

    // Each client will calculate its own "reacted" value.
    await publishMessageReaction({
      communityId,
      channelId,
      messageId,
      reactions: message.reactions
        .filter((reaction: IMessageReaction) => reaction.users.length > 0)
        .map((reaction: IMessageReaction) => ({
          emoji: reaction.emoji,
          users: reaction.users.map((id) => id.toString()),
        })),
    });

    const reactions = message.reactions
      .filter((reaction: IMessageReaction) => reaction.users.length > 0)
      .map((reaction: IMessageReaction) => ({
        emoji: reaction.emoji,
        count: reaction.users.length,
        reacted: reaction.users.some((id) => id.toString() === userId),
      }));

    return NextResponse.json(
      {
        message: userAlreadyReacted
          ? "Reaction removed successfully"
          : "Reaction added successfully",
        reactions,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Toggle message reaction error:", error);

    return NextResponse.json({ message: "Failed to update message reaction" }, { status: 500 });
  }
}
