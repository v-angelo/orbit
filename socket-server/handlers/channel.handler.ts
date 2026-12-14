import mongoose from "mongoose";
import type { Socket } from "socket.io";

import Channel from "../../src/models/channel.model";
import CommunityMember from "../../src/models/community-member.model";

interface JoinChannelPayload {
  communityId: string;
  channelId: string;
}

interface JoinChannelResponse {
  success: boolean;
  message: string;
  room?: string;
}

function getChannelRoom(communityId: string, channelId: string) {
  return `community:${communityId}:channel:${channelId}`;
}

export function registerChannelHandlers(socket: Socket) {
  let activeRoom: string | null = null;

  socket.on(
    "channel:join",
    async (payload: JoinChannelPayload, acknowledge?: (response: JoinChannelResponse) => void) => {
      try {
        const { communityId, channelId } = payload ?? {};
        const userId = socket.data.userId;

        if (
          typeof userId !== "string" ||
          !mongoose.Types.ObjectId.isValid(userId) ||
          !mongoose.Types.ObjectId.isValid(communityId) ||
          !mongoose.Types.ObjectId.isValid(channelId)
        ) {
          acknowledge?.({
            success: false,
            message: "Invalid channel or community.",
          });
          return;
        }

        // Verify that the authenticated user belongs to this community.
        const membership = await CommunityMember.exists({
          community: communityId,
          user: userId,
        });

        if (!membership) {
          acknowledge?.({
            success: false,
            message: "You are not a member of this community.",
          });
          return;
        }

        // Verify that the requested channel belongs to this community
        // and is a text channel.
        const channel = await Channel.exists({
          _id: channelId,
          community: communityId,
          type: "text",
        });

        if (!channel) {
          acknowledge?.({
            success: false,
            message: "Text channel not found.",
          });
          return;
        }

        const newRoom = getChannelRoom(communityId, channelId);

        // Join the new room only after authorization succeeds.
        await socket.join(newRoom);

        // Leave the previous channel room after joining the new one.
        if (activeRoom && activeRoom !== newRoom) {
          await socket.leave(activeRoom);
        }

        activeRoom = newRoom;

        console.log(`User ${userId} joined channel room: ${newRoom}`);

        acknowledge?.({
          success: true,
          message: "Joined channel successfully.",
          room: newRoom,
        });
      } catch (error) {
        console.error("Channel join error:", error);

        acknowledge?.({
          success: false,
          message: "Unable to join channel.",
        });
      }
    },
  );
}
