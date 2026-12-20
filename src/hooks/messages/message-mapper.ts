import type { MockMessage } from "@/constants/mock-data";
import type { Message } from "@/services/message.service";

export function formatEditedAt(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const isYesterday = (() => {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    return (
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate()
    );
  })();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isSameDay) return time;
  if (isYesterday) return `Yesterday at ${time}`;

  const formattedDate = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });

  return `${formattedDate} at ${time}`;
}

export function mapBackendMessage(
  message: Message,
  currentUserId: string,
  existingMessage?: MockMessage,
): MockMessage {
  const author = message.sender.displayName || message.sender.username;

  const initials = author
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return {
    id: message._id,
    author,
    initials,
    timestamp: new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    createdAt: message.createdAt,
    content: message.content,
    avatar: message.sender._id === currentUserId ? "accent" : "neutral",
    avatarUrl: message.sender.avatar || undefined,
    reactions: message.reactions ?? existingMessage?.reactions ?? [],
    isOwn: message.sender._id === currentUserId,
    ...(message.edited && {
      isEdited: true,
      editedAt: formatEditedAt(message.updatedAt),
    }),
    ...(message.replyTo && {
      replyTo: {
        messageId: message.replyTo._id,
        author: message.replyTo.sender.displayName || message.replyTo.sender.username,
        content: message.replyTo.content,
      },
    }),
  };
}
