interface MessageEventBase {
  communityId: string;
  channelId: string;
}

interface MessageCreatedEvent extends MessageEventBase {
  message: unknown;
}

interface MessageUpdatedEvent extends MessageEventBase {
  messageId: string;
  content: string;
  edited: boolean;
  updatedAt: string;
}

interface MessageReactionEvent extends MessageEventBase {
  messageId: string;
  reactions: {
    emoji: string;
    users: string[];
  }[];
}

interface MessageDeletedEvent extends MessageEventBase {
  messageId: string;
}

type SocketEvent =
  | ({ type: "message:created" } & MessageCreatedEvent)
  | ({ type: "message:updated" } & MessageUpdatedEvent)
  | ({ type: "message:reaction" } & MessageReactionEvent)
  | ({ type: "message:deleted" } & MessageDeletedEvent);

async function publishSocketEvent(event: SocketEvent) {
  const socketServerUrl = process.env.SOCKET_SERVER_URL;
  const secret = process.env.SOCKET_INTERNAL_SECRET;

  if (!socketServerUrl || !secret) {
    console.error("Socket event publishing is not configured.");
    return;
  }

  try {
    const response = await fetch(`${socketServerUrl.replace(/\/$/, "")}/internal/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        `Failed to publish ${event.type} event:`,
        response.status,
        await response.text(),
      );
    }
  } catch (error) {
    console.error(`Unable to publish ${event.type} event:`, error);
  }
}

export async function publishMessageCreated(event: MessageCreatedEvent) {
  await publishSocketEvent({
    type: "message:created",
    ...event,
  });
}

export async function publishMessageUpdated(event: MessageUpdatedEvent) {
  await publishSocketEvent({
    type: "message:updated",
    ...event,
  });
}

export async function publishMessageReaction(event: MessageReactionEvent) {
  await publishSocketEvent({
    type: "message:reaction",
    ...event,
  });
}

export async function publishMessageDeleted(event: MessageDeletedEvent) {
  await publishSocketEvent({
    type: "message:deleted",
    ...event,
  });
}
