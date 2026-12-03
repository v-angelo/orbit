export interface Community {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  visibility: "public" | "private";
  role: "admin" | "moderator" | "member";
  isOwner: boolean;
}

export interface CreateCommunityInput {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  visibility?: "public" | "private";
}

export interface CreatedCommunity {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  owner: string;
  visibility: "public" | "private";
}

export interface DiscoveredCommunity {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  visibility: "public" | "private";
  memberCount: number;
  owner: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
  } | null;
}

export interface CommunityPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface GetCommunitiesResponse {
  communities: Community[];
}

interface CreateCommunityResponse {
  message: string;
  community: CreatedCommunity;
}

interface DiscoverCommunitiesResponse {
  communities: DiscoveredCommunity[];
  pagination: CommunityPagination;
}

interface ApiErrorResponse {
  message?: string;
}

export class CommunityApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CommunityApiError";
    this.status = status;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;

    throw new CommunityApiError(errorData.message || "Something went wrong", response.status);
  }

  return data as T;
}

export async function getMyCommunities(): Promise<Community[]> {
  const response = await fetch("/api/communities", {
    method: "GET",
    cache: "no-store",
  });

  const data = await handleResponse<GetCommunitiesResponse>(response);

  return data.communities;
}

export async function createCommunity(input: CreateCommunityInput): Promise<CreatedCommunity> {
  const response = await fetch("/api/communities", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await handleResponse<CreateCommunityResponse>(response);

  return data.community;
}

export async function discoverCommunities(
  page = 1,
  limit = 10,
): Promise<DiscoverCommunitiesResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await fetch(`/api/communities/discover?${params}`, {
    method: "GET",
    cache: "no-store",
  });

  return handleResponse<DiscoverCommunitiesResponse>(response);
}

export async function joinCommunity(communityId: string): Promise<void> {
  const response = await fetch(`/api/communities/${communityId}/join`, {
    method: "POST",
  });

  await handleResponse<{ message: string; membership: unknown }>(response);
}

export async function leaveCommunity(communityId: string): Promise<void> {
  const response = await fetch(`/api/communities/${communityId}/leave`, {
    method: "DELETE",
  });

  await handleResponse<{ message: string }>(response);
}

export async function deleteCommunity(communityId: string): Promise<void> {
  const response = await fetch(`/api/communities/${communityId}`, {
    method: "DELETE",
  });

  await handleResponse<{ message: string }>(response);
}
