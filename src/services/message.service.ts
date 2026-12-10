export interface MessageSender {
  _id: string;
  username: string;
  displayName: string;
  avatar: string;
}

export interface MessageReply {
  _id: string;
  content: string;
  createdAt: string;
  sender: MessageSender;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reacted: boolean;
}

export interface Message {
  _id: string;
  content: string;
  sender: MessageSender;
  replyTo: MessageReply | null;
  edited: boolean;
  reactions: MessageReaction[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedMessages {
  messages: Message[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CreateMessageInput {
  content: string;
  replyTo?: string | null;
}

export interface UpdateMessageInput {
  content: string;
}

interface MessagesResponse {
  messages: Message[];
}

interface MessageResponse {
  message: string;
  data: Message;
}

interface ReactionResponse {
  message: string;
  reactions: MessageReaction[];
}

interface ApiErrorResponse {
  message?: string;
}

export class MessageApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "MessageApiError";
    this.status = status;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;

    throw new MessageApiError(errorData.message || "Something went wrong", response.status);
  }

  return data as T;
}

// Get messages belonging to a channel
export async function getChannelMessages(
  communityId: string,
  channelId: string,
  cursor?: string,
): Promise<PaginatedMessages> {
  const params = new URLSearchParams();

  if (cursor) {
    params.set("cursor", cursor);
  }

  const query = params.toString();
  const url = `/api/communities/${communityId}/channels/${channelId}/messages${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return handleResponse<PaginatedMessages>(response);
}

// Send a message
export async function sendMessage(
  communityId: string,
  channelId: string,
  input: CreateMessageInput,
): Promise<Message> {
  const response = await fetch(`/api/communities/${communityId}/channels/${channelId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await handleResponse<MessageResponse>(response);

  return data.data;
}

// Update a message
export async function updateMessage(
  communityId: string,
  channelId: string,
  messageId: string,
  input: UpdateMessageInput,
): Promise<Message> {
  const response = await fetch(
    `/api/communities/${communityId}/channels/${channelId}/messages/${messageId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  const data = await handleResponse<MessageResponse>(response);

  return data.data;
}

// Delete a message
export async function deleteMessage(
  communityId: string,
  channelId: string,
  messageId: string,
): Promise<void> {
  const response = await fetch(
    `/api/communities/${communityId}/channels/${channelId}/messages/${messageId}`,
    {
      method: "DELETE",
    },
  );

  await handleResponse<{ message: string; messageId: string }>(response);
}

// Toggle a message reaction
export async function toggleMessageReaction(
  communityId: string,
  channelId: string,
  messageId: string,
  emoji: string,
): Promise<MessageReaction[]> {
  const response = await fetch(
    `/api/communities/${communityId}/channels/${channelId}/messages/${messageId}/reactions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ emoji }),
    },
  );

  const data = await handleResponse<ReactionResponse>(response);

  return data.reactions;
}
