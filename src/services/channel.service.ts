export interface Channel {
  id: string;
  name: string;
  type: "text" | "voice";
  position: number;
}

export interface CreateChannelInput {
  name: string;
  type: "text" | "voice";
  position?: number;
}

export interface UpdateChannelInput {
  name?: string;
  position?: number;
}

interface ChannelsResponse {
  channels: Channel[];
}

interface ChannelResponse {
  message: string;
  channel: Channel;
}

interface ApiErrorResponse {
  message?: string;
}

export interface ReorderChannelsInput {
  type: "text" | "voice";
  channelIds: string[];
}

export class ChannelApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ChannelApiError";
    this.status = status;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;

    throw new ChannelApiError(errorData.message || "Something went wrong", response.status);
  }

  return data as T;
}

// Get all channels belonging to a community
export async function getCommunityChannels(communityId: string): Promise<Channel[]> {
  const response = await fetch(`/api/communities/${communityId}/channels`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await handleResponse<ChannelsResponse>(response);

  return data.channels;
}

// Create a channel
export async function createChannel(
  communityId: string,
  input: CreateChannelInput,
): Promise<Channel> {
  const response = await fetch(`/api/communities/${communityId}/channels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await handleResponse<ChannelResponse>(response);

  return data.channel;
}

// Update a channel
export async function updateChannel(
  communityId: string,
  channelId: string,
  input: UpdateChannelInput,
): Promise<Channel> {
  const response = await fetch(`/api/communities/${communityId}/channels/${channelId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await handleResponse<ChannelResponse>(response);

  return data.channel;
}

// Delete a channel
export async function deleteChannel(communityId: string, channelId: string): Promise<void> {
  const response = await fetch(`/api/communities/${communityId}/channels/${channelId}`, {
    method: "DELETE",
  });

  await handleResponse<{ message: string; channelId: string }>(response);
}

// Reorder channels
export async function reorderChannels(
  communityId: string,
  input: ReorderChannelsInput,
): Promise<void> {
  const response = await fetch(`/api/communities/${communityId}/channels/reorder`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  await handleResponse<{ message: string }>(response);
}
