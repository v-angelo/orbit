"use client";

import { motion } from "motion/react";

import type { MockMessage } from "@/constants/mock-data";

import MessageItem from "../messages/message-item";
import MessageDateDivider from "./message-date-divider";

export interface MessageDateGroupData {
  dateKey: string;
  createdAt?: string;
  messages: MockMessage[];
}

interface MessageDateGroupProps {
  group: MessageDateGroupData;
  allMessages: MockMessage[];
  searchQuery: string;
  showDateDivider: boolean;
  activeMenuMessageId: string | null;
  menuPlacement: "above" | "below";
  highlightedMessageId: string | null;
  onToggleMenu: (messageId: string, button: HTMLButtonElement) => void;
  onCloseMenu: () => void;
  onJumpToMessage: (messageId: string) => void;
}

export default function MessageDateGroup({
  group,
  allMessages,
  searchQuery,
  showDateDivider,
  activeMenuMessageId,
  menuPlacement,
  highlightedMessageId,
  onToggleMenu,
  onCloseMenu,
  onJumpToMessage,
}: MessageDateGroupProps) {
  return (
    <div>
      {showDateDivider && <MessageDateDivider date={group.createdAt} />}

      {group.messages.map((message) => (
        <motion.div
          key={message.id}
          layout
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="mb-3"
        >
          <MessageItem
            message={message}
            searchQuery={searchQuery}
            isMenuOpen={activeMenuMessageId === message.id}
            menuPlacement={menuPlacement}
            isHighlighted={highlightedMessageId === message.id}
            isOriginalAvailable={
              message.replyTo
                ? allMessages.some((item) => item.id === message.replyTo?.messageId)
                : false
            }
            onToggleMenu={(button) => onToggleMenu(message.id, button)}
            onCloseMenu={onCloseMenu}
            onJumpToMessage={onJumpToMessage}
          />
        </motion.div>
      ))}
    </div>
  );
}
