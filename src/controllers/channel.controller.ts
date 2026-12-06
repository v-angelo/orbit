import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";

import Channel from "@/models/channel.model";
import Community from "@/models/community.model";
import CommunityMember from "@/models/community-member.model";
import {
  createChannelSchema,
  reorderChannelsSchema,
  updateChannelSchema,
} from "@/schemas/channel.schema";

export async function getCommunityChannelsController(communityId: string, userId: string) {
  try {
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId).select("_id");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Verify that the user belongs to this community
    const membership = await CommunityMember.exists({
      community: communityId,
      user: userId,
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    // Retrieve channels in display order
    const channels = await Channel.find({
      community: communityId,
    })
      .select("_id name type position")
      .sort({ type: 1, position: 1, createdAt: 1 })
      .lean();

    return NextResponse.json(
      {
        channels: channels.map((channel) => ({
          id: channel._id.toString(),
          name: channel.name,
          type: channel.type,
          position: channel.position,
        })),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get community channels error:", error);

    return NextResponse.json({ message: "Failed to retrieve community channels" }, { status: 500 });
  }
}

export async function createCommunityChannelController(
  request: NextRequest,
  communityId: string,
  userId: string,
) {
  try {
    // Validate community ID
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    // Validate request body
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = createChannelSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid channel information",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId).select("owner");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Check membership and permissions
    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select("role");

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const isOwner = community.owner.toString() === userId;
    const hasPermission = ["admin", "moderator"].includes(membership.role);

    if (!isOwner && !hasPermission) {
      return NextResponse.json(
        { message: "You do not have permission to create channels" },
        { status: 403 },
      );
    }

    // Create the channel
    const channel = await Channel.create({
      community: communityId,
      name: validation.data.name,
      type: validation.data.type,
      position: validation.data.position,
    });

    return NextResponse.json(
      {
        message: "Channel created successfully",
        channel: {
          id: channel._id.toString(),
          name: channel.name,
          type: channel.type,
          position: channel.position,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    // Handle duplicate channel names
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json(
        {
          message: "A channel with this name and type already exists",
        },
        { status: 409 },
      );
    }

    console.error("Create community channel error:", error);

    return NextResponse.json({ message: "Failed to create channel" }, { status: 500 });
  }
}

export async function updateCommunityChannelController(
  request: NextRequest,
  communityId: string,
  channelId: string,
  userId: string,
) {
  try {
    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId)
    ) {
      return NextResponse.json({ message: "Invalid community or channel ID" }, { status: 400 });
    }

    // Validate request body
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = updateChannelSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid channel information",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId).select("owner");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Check membership and permissions
    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select("role");

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const isOwner = community.owner.toString() === userId;
    const hasPermission = ["admin", "moderator"].includes(membership.role);

    if (!isOwner && !hasPermission) {
      return NextResponse.json(
        { message: "You do not have permission to update channels" },
        { status: 403 },
      );
    }

    // Find and update the channel within this community
    const channel = await Channel.findOneAndUpdate(
      {
        _id: channelId,
        community: communityId,
      },
      {
        $set: validation.data,
      },
      {
        new: true,
        runValidators: true,
      },
    ).select("_id name type position");

    if (!channel) {
      return NextResponse.json({ message: "Channel not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: "Channel updated successfully",
        channel: {
          id: channel._id.toString(),
          name: channel.name,
          type: channel.type,
          position: channel.position,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    // Handle duplicate channel names
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json(
        {
          message: "A channel with this name and type already exists",
        },
        { status: 409 },
      );
    }

    console.error("Update community channel error:", error);

    return NextResponse.json({ message: "Failed to update channel" }, { status: 500 });
  }
}

export async function deleteCommunityChannelController(
  communityId: string,
  channelId: string,
  userId: string,
) {
  try {
    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(communityId) ||
      !mongoose.Types.ObjectId.isValid(channelId)
    ) {
      return NextResponse.json({ message: "Invalid community or channel ID" }, { status: 400 });
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId).select("owner");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Check membership and permissions
    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select("role");

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const isOwner = community.owner.toString() === userId;
    const hasPermission = ["admin", "moderator"].includes(membership.role);

    if (!isOwner && !hasPermission) {
      return NextResponse.json(
        { message: "You do not have permission to delete channels" },
        { status: 403 },
      );
    }

    // Find the channel within the specified community
    const channel = await Channel.findOne({
      _id: channelId,
      community: communityId,
    }).select("_id name type");

    if (!channel) {
      return NextResponse.json({ message: "Channel not found" }, { status: 404 });
    }

    // Prevent deleting the last text channel
    if (channel.type === "text") {
      const textChannelCount = await Channel.countDocuments({
        community: communityId,
        type: "text",
      });

      if (textChannelCount <= 1) {
        return NextResponse.json(
          { message: "A community must have at least one text channel" },
          { status: 400 },
        );
      }
    }

    // Delete the channel
    await Channel.deleteOne({
      _id: channelId,
      community: communityId,
    });

    return NextResponse.json(
      {
        message: "Channel deleted successfully",
        channelId: channel._id.toString(),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Delete community channel error:", error);

    return NextResponse.json({ message: "Failed to delete channel" }, { status: 500 });
  }
}

export async function reorderCommunityChannelsController(
  request: NextRequest,
  communityId: string,
  userId: string,
) {
  try {
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const validation = reorderChannelsSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid channel order",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    // Check whether the community exists.
    const community = await Community.findById(communityId).select("owner");

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Check membership and permissions.
    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select("role");

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 403 },
      );
    }

    const isOwner = community.owner.toString() === userId;
    const hasPermission = ["admin", "moderator"].includes(membership.role);

    if (!isOwner && !hasPermission) {
      return NextResponse.json(
        { message: "You do not have permission to reorder channels" },
        { status: 403 },
      );
    }

    const { type, channelIds } = validation.data;

    // Retrieve all channels of this type in this community.
    const existingChannels = await Channel.find({
      community: communityId,
      type,
    }).select("_id");

    // Ensure the submitted IDs represent exactly this section's channels.
    const existingIds = new Set(existingChannels.map((channel) => channel._id.toString()));

    const submittedIds = new Set(channelIds);

    const isValidOrder =
      existingIds.size === submittedIds.size && channelIds.every((id) => existingIds.has(id));

    if (!isValidOrder) {
      return NextResponse.json(
        { message: "The submitted channel order is invalid or outdated" },
        { status: 400 },
      );
    }

    // Update positions in the submitted order.
    await Channel.bulkWrite(
      channelIds.map((channelId, index) => ({
        updateOne: {
          filter: {
            _id: channelId,
            community: communityId,
            type,
          },
          update: {
            $set: { position: index },
          },
        },
      })),
    );

    return NextResponse.json({ message: "Channels reordered successfully" }, { status: 200 });
  } catch (error) {
    console.error("Reorder community channels error:", error);

    return NextResponse.json({ message: "Failed to reorder channels" }, { status: 500 });
  }
}
