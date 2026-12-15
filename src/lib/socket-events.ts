interface MessageCreatedEvent {
  communityId: string;
  channelId: string;
  message: unknown;
}

export async function publishMessageCreated(event: MessageCreatedEvent) {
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
      body: JSON.stringify({
        type: "message:created",
        ...event,
      }),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Failed to publish message event:", response.status, await response.text());
    }
  } catch (error) {
    console.error("Unable to reach Socket.IO server:", error);
  }
}
