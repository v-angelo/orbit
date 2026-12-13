import { SignJWT, jwtVerify } from "jose";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("Please define JWT_SECRET environment variable!");
  }

  return new TextEncoder().encode(secret);
}

// Generate a short-lived token specifically for Socket.IO connections.
export async function createSocketToken(userId: string): Promise<string> {
  return new SignJWT({ tokenType: "socket" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(getJwtSecret());
}

// Verify a Socket.IO token and retrieve the authenticated user's ID.
export async function verifySocketToken(token: string): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (payload.tokenType !== "socket" || !payload.sub) {
      return null;
    }

    return {
      userId: payload.sub,
    };
  } catch {
    return null;
  }
}
