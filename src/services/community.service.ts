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

interface GetCommunitiesResponse {
  communities: Community[];
}

export class CommunityApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CommunityApiError";
    this.status = status;
  }
}

export async function getMyCommunities(): Promise<Community[]> {
  const response = await fetch("/api/communities", {
    method: "GET",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new CommunityApiError(data.message || "Unable to fetch communities", response.status);
  }

  return (data as GetCommunitiesResponse).communities;
}
