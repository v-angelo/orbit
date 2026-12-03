import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";

import Community from "@/models/community.model";
import CommunityMember from "@/models/community-member.model";
import Channel from "@/models/channel.model";

import { createCommunitySchema } from "@/schemas/community.schema";

export async function createCommunityController(request: NextRequest, userId: string) {
  try {
    const body = await request.json();
    const validation = createCommunitySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Invalid community information",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const session = await mongoose.startSession();

    try {
      let createdCommunity: InstanceType<typeof Community> | null = null;

      await session.withTransaction(async () => {
        // Create the community
        const [community] = await Community.create(
          [
            {
              ...validation.data,
              owner: userId,
            },
          ],
          { session },
        );

        // Add the creator as an admin
        await CommunityMember.create(
          [
            {
              community: community._id,
              user: userId,
              role: "admin",
            },
          ],
          { session },
        );

        // Create default channels
        await Channel.create(
          [
            {
              community: community._id,
              name: "general",
              type: "text",
              position: 0,
            },
            {
              community: community._id,
              name: "lounge",
              type: "voice",
              position: 0,
            },
          ],
          {
            session,
            ordered: true,
          },
        );

        createdCommunity = community;
      });

      if (!createdCommunity) {
        throw new Error("Community creation failed");
      }

      return NextResponse.json(
        {
          message: "Community created successfully",
          community: {
            id: createdCommunity._id.toString(),
            name: createdCommunity.name,
            description: createdCommunity.description,
            icon: createdCommunity.icon,
            color: createdCommunity.color,
            owner: createdCommunity.owner.toString(),
            visibility: createdCommunity.visibility,
          },
        },
        { status: 201 },
      );
    } finally {
      await session.endSession();
    }
  } catch (error) {
    console.error("Create community error:", error);

    return NextResponse.json({ message: "Failed to create community" }, { status: 500 });
  }
}

export async function getUserCommunitiesController(userId: string) {
  try {
    await connectDB();

    const memberships = await CommunityMember.find({
      user: userId,
    })
      .populate<{
        community: {
          _id: mongoose.Types.ObjectId;
          name: string;
          description: string;
          icon: string;
          color: string;
          owner: mongoose.Types.ObjectId;
          visibility: "public" | "private";
        } | null;
      }>("community", "name description icon color owner visibility")
      .sort({ joinedAt: 1 });

    const communities = memberships
      .filter((membership) => membership.community !== null)
      .map((membership) => {
        const community = membership.community!;

        return {
          id: community._id.toString(),
          name: community.name,
          description: community.description,
          icon: community.icon,
          color: community.color,
          visibility: community.visibility,
          role: membership.role,
          isOwner: community.owner.toString() === userId,
        };
      });

    return NextResponse.json({ communities }, { status: 200 });
  } catch (error) {
    console.error("Get user communities error:", error);

    return NextResponse.json({ message: "Failed to fetch communities" }, { status: 500 });
  }
}

export async function joinCommunityController(communityId: string, userId: string) {
  try {
    // Validate the MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Only public communities can be joined directly
    if (community.visibility !== "public") {
      return NextResponse.json({ message: "This community is private" }, { status: 403 });
    }

    // Check whether the user is already a member
    const existingMembership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    });

    if (existingMembership) {
      return NextResponse.json(
        { message: "You are already a member of this community" },
        { status: 409 },
      );
    }

    // Create the membership
    const membership = await CommunityMember.create({
      community: communityId,
      user: userId,
      role: "member",
    });

    return NextResponse.json(
      {
        message: "Successfully joined community",
        membership: {
          communityId: community._id.toString(),
          userId,
          role: membership.role,
          joinedAt: membership.joinedAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    // Handle a duplicate membership caused by simultaneous requests
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      return NextResponse.json(
        { message: "You are already a member of this community" },
        { status: 409 },
      );
    }

    console.error("Join community error:", error);

    return NextResponse.json({ message: "Failed to join community" }, { status: 500 });
  }
}

export async function discoverCommunitiesController(userId: string, page: number, limit: number) {
  type PopulatedCommunity = {
    _id: mongoose.Types.ObjectId;
    name: string;
    description: string;
    icon: string;
    color: string;
    visibility: "public" | "private";
    owner: {
      _id: mongoose.Types.ObjectId;
      username: string;
      displayName: string;
      avatar: string;
    } | null;
    createdAt: Date;
    updatedAt: Date;
  };

  try {
    await connectDB();

    // Find communities the user has already joined
    const joinedCommunityIds = await CommunityMember.distinct("community", { user: userId });

    // Find public communities the user hasn't joined
    const filter = {
      visibility: "public" as const,
      _id: { $nin: joinedCommunityIds },
    };

    const skip = (page - 1) * limit;

    // Fetch communities and total count
    const [communities, total] = await Promise.all([
      Community.find(filter)
        .populate("owner", "_id username displayName avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<PopulatedCommunity[]>(),

      Community.countDocuments(filter),
    ]);

    // Calculate member counts for the returned communities
    const communityIds = communities.map((community) => community._id);

    const memberCounts = await CommunityMember.aggregate<{
      _id: mongoose.Types.ObjectId;
      count: number;
    }>([
      {
        $match: {
          community: { $in: communityIds },
        },
      },
      {
        $group: {
          _id: "$community",
          count: { $sum: 1 },
        },
      },
    ]);

    const memberCountMap = new Map(memberCounts.map((item) => [item._id.toString(), item.count]));

    // Format the response
    const results = communities.map((community) => ({
      id: community._id.toString(),
      name: community.name,
      description: community.description,
      icon: community.icon,
      color: community.color,
      visibility: community.visibility,
      memberCount: memberCountMap.get(community._id.toString()) ?? 0,
      owner: community.owner
        ? {
            id: community.owner._id.toString(),
            username: community.owner.username,
            displayName: community.owner.displayName || community.owner.username,
            avatar: community.owner.avatar || "",
          }
        : null,
    }));

    return NextResponse.json(
      {
        communities: results,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
          hasPreviousPage: page > 1,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Discover communities error:", error);

    return NextResponse.json({ message: "Failed to discover communities" }, { status: 500 });
  }
}

export async function leaveCommunityController(communityId: string, userId: string) {
  try {
    // Validate the MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Prevent the owner from leaving their own community
    if (community.owner.toString() === userId) {
      return NextResponse.json(
        { message: "Community owners cannot leave their own community" },
        { status: 403 },
      );
    }

    // Find and delete the user's membership
    const membership = await CommunityMember.findOneAndDelete({
      community: communityId,
      user: userId,
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You are not a member of this community" },
        { status: 404 },
      );
    }

    return NextResponse.json({ message: "Successfully left community" }, { status: 200 });
  } catch (error) {
    console.error("Leave community error:", error);

    return NextResponse.json({ message: "Failed to leave community" }, { status: 500 });
  }
}

export async function deleteCommunityController(communityId: string, userId: string) {
  try {
    // Validate the MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(communityId)) {
      return NextResponse.json({ message: "Invalid community ID" }, { status: 400 });
    }

    await connectDB();

    // Check whether the community exists
    const community = await Community.findById(communityId);

    if (!community) {
      return NextResponse.json({ message: "Community not found" }, { status: 404 });
    }

    // Only the owner can delete the community
    if (community.owner.toString() !== userId) {
      return NextResponse.json(
        { message: "Only the community owner can delete this community" },
        { status: 403 },
      );
    }

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        // Delete all channels belonging to this community
        await Channel.deleteMany({ community: communityId }, { session });

        // Delete all memberships belonging to this community
        await CommunityMember.deleteMany({ community: communityId }, { session });

        // Finally, delete the community itself
        await Community.deleteOne({ _id: communityId }, { session });
      });

      return NextResponse.json({ message: "Community deleted successfully" }, { status: 200 });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    console.error("Delete community error:", error);

    return NextResponse.json({ message: "Failed to delete community" }, { status: 500 });
  }
}
