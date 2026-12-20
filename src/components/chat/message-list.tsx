"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { useCommunity } from "@/context/community-context";

import MessageDateGroup, { type MessageDateGroupData } from "./message-list/message-date-group";
import MessageEmptyState from "./message-list/message-empty-state";
import MessageSearchNavigation from "./message-list/message-search-navigation";

function getDateKey(value?: string) {
  if (!value) return "unknown";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "unknown";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function MessageList() {
  const {
    selectedChannelId,
    messages,
    searchQuery,
    searchNavigationRequest,
    isLoadingMessages,
    loadMoreMessages,
    isLoadingMoreMessages,
    hasMoreMessages,
    typingUsers,
  } = useCommunity();

  const messageListRef = useRef<HTMLDivElement>(null);
  const lastHandledSearchNavigationId = useRef<number | null>(null);

  const previousChannelIdRef = useRef(selectedChannelId);
  const pendingChannelScrollRef = useRef<string | null>(null);
  const hasStartedChannelLoadRef = useRef(false);

  const previousLastMessageIdRef = useRef<string | null>(null);
  const previousMessageCountRef = useRef(0);

  const pendingScrollRef = useRef<{
    channelId: string;
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);

  const loadMoreInProgressRef = useRef(false);

  const previousTypingUserCountRef = useRef(0);

  const [activeMenuMessageId, setActiveMenuMessageId] = useState<string | null>(null);
  const [menuPlacement, setMenuPlacement] = useState<"above" | "below">("below");

  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [activeSearchResultIndex, setActiveSearchResultIndex] = useState<number | null>(null);

  const [isChannelReady, setIsChannelReady] = useState(true);
  const [hasChannelAnimationCompleted, setHasChannelAnimationCompleted] = useState(true);

  const channelMessages = messages[selectedChannelId] ?? [];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMessages = normalizedQuery
    ? channelMessages.filter(
        (message) =>
          message.content.toLowerCase().includes(normalizedQuery) ||
          message.author.toLowerCase().includes(normalizedQuery),
      )
    : channelMessages;

  const groupedMessages = filteredMessages.reduce<MessageDateGroupData[]>((groups, message) => {
    const dateKey = getDateKey(message.createdAt);

    let currentGroup = groups[groups.length - 1];

    if (!currentGroup || currentGroup.dateKey !== dateKey) {
      currentGroup = {
        dateKey,
        createdAt: message.createdAt,
        messages: [],
      };

      groups.push(currentGroup);
    }

    currentGroup.messages.push(message);

    return groups;
  }, []);

  const scrollToBottom = useCallback(() => {
    const container = messageListRef.current;

    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }, []);

  useLayoutEffect(() => {
    const previousCount = previousTypingUserCountRef.current;

    if (typingUsers.length > previousCount && messageListRef.current) {
      messageListRef.current.scrollTo({
        top: messageListRef.current.scrollHeight,
        behavior: "smooth",
      });
    }

    previousTypingUserCountRef.current = typingUsers.length;
  }, [typingUsers.length]);

  // Position the new channel at the bottom before making it visible.
  useLayoutEffect(() => {
    const channelChanged = previousChannelIdRef.current !== selectedChannelId;

    if (channelChanged) {
      previousChannelIdRef.current = selectedChannelId;
      pendingChannelScrollRef.current = selectedChannelId;
      hasStartedChannelLoadRef.current = false;

      setIsChannelReady(false);
      setHasChannelAnimationCompleted(false);

      pendingScrollRef.current = null;
      return;
    }

    if (pendingChannelScrollRef.current === selectedChannelId) {
      if (isLoadingMessages) {
        hasStartedChannelLoadRef.current = true;
        return;
      }

      if (
        !hasStartedChannelLoadRef.current ||
        !hasChannelAnimationCompleted ||
        isLoadingMoreMessages
      ) {
        return;
      }

      scrollToBottom();

      pendingChannelScrollRef.current = null;
      hasStartedChannelLoadRef.current = false;

      previousLastMessageIdRef.current = channelMessages.at(-1)?.id ?? null;
      previousMessageCountRef.current = channelMessages.length;

      setIsChannelReady(true);
      return;
    }

    if (isLoadingMessages || isLoadingMoreMessages || pendingScrollRef.current) {
      return;
    }

    const lastMessageId = channelMessages.at(-1)?.id ?? null;

    const isNewLatestMessage =
      channelMessages.length > previousMessageCountRef.current &&
      lastMessageId !== null &&
      lastMessageId !== previousLastMessageIdRef.current;

    if (isNewLatestMessage) {
      scrollToBottom();
    }

    previousLastMessageIdRef.current = lastMessageId;
    previousMessageCountRef.current = channelMessages.length;
  }, [
    selectedChannelId,
    channelMessages,
    isLoadingMessages,
    isLoadingMoreMessages,
    hasChannelAnimationCompleted,
    scrollToBottom,
  ]);

  // Preserve the scroll position after older messages are prepended.
  useLayoutEffect(() => {
    const pendingScroll = pendingScrollRef.current;
    const container = messageListRef.current;

    if (!pendingScroll || !container) return;

    if (pendingScroll.channelId !== selectedChannelId) {
      pendingScrollRef.current = null;
      return;
    }

    if (isLoadingMoreMessages) return;

    const heightDifference = container.scrollHeight - pendingScroll.scrollHeight;

    if (heightDifference > 0) {
      container.scrollTop = pendingScroll.scrollTop + heightDifference;
    }

    pendingScrollRef.current = null;
  }, [channelMessages.length, isLoadingMoreMessages, selectedChannelId]);

  // Reset search navigation when the channel or search query changes.
  useEffect(() => {
    setActiveSearchResultIndex(null);
  }, [selectedChannelId, normalizedQuery]);

  // Keep the active result index valid if messages are removed.
  useEffect(() => {
    if (activeSearchResultIndex !== null && activeSearchResultIndex >= filteredMessages.length) {
      setActiveSearchResultIndex(filteredMessages.length > 0 ? filteredMessages.length - 1 : null);
    }
  }, [activeSearchResultIndex, filteredMessages.length]);

  // Close the message menu when clicking outside or pressing Escape.
  useEffect(() => {
    if (!activeMenuMessageId) return;

    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target;

      if (target instanceof Element && !target.closest("[data-message-actions]")) {
        setActiveMenuMessageId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveMenuMessageId(null);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeMenuMessageId]);

  // Remove the temporary message highlight after 1.6 seconds.
  useEffect(() => {
    if (!highlightedMessageId) return;

    const timeout = window.setTimeout(() => {
      setHighlightedMessageId(null);
    }, 1600);

    return () => window.clearTimeout(timeout);
  }, [highlightedMessageId]);

  useEffect(() => {
    setHighlightedMessageId(null);
  }, [selectedChannelId]);

  // Toggle message menu.
  const handleToggleMenu = (messageId: string, button: HTMLButtonElement) => {
    if (activeMenuMessageId === messageId) {
      setActiveMenuMessageId(null);
      return;
    }

    const containerRect = messageListRef.current?.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();

    if (containerRect) {
      const estimatedMenuHeight = 260;

      const spaceAbove = buttonRect.top - containerRect.top;
      const spaceBelow = containerRect.bottom - buttonRect.bottom;

      setMenuPlacement(
        spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow ? "above" : "below",
      );
    }

    setActiveMenuMessageId(messageId);
  };

  // Load older messages when the user scrolls near the top.
  const handleScroll = () => {
    const container = messageListRef.current;

    if (
      !container ||
      normalizedQuery ||
      !hasMoreMessages ||
      isLoadingMoreMessages ||
      loadMoreInProgressRef.current ||
      container.scrollTop > 80
    ) {
      return;
    }

    loadMoreInProgressRef.current = true;

    pendingScrollRef.current = {
      channelId: selectedChannelId,
      scrollHeight: container.scrollHeight,
      scrollTop: container.scrollTop,
    };

    void loadMoreMessages().finally(() => {
      loadMoreInProgressRef.current = false;
    });
  };

  // Scroll to a specific message and highlight it.
  const handleJumpToMessage = useCallback(
    (messageId: string) => {
      const originalMessage = filteredMessages.find((message) => message.id === messageId);

      if (!originalMessage) return;

      setHighlightedMessageId(messageId);

      requestAnimationFrame(() => {
        const messageElement = document.getElementById(`message-${messageId}`);

        messageElement?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    },
    [filteredMessages],
  );

  // Navigate between matching search results.
  const handleNavigateSearchResult = useCallback(
    (direction: "previous" | "next") => {
      if (filteredMessages.length === 0) return;

      let nextIndex: number;

      if (activeSearchResultIndex === null) {
        nextIndex = direction === "next" ? 0 : filteredMessages.length - 1;
      } else if (direction === "next") {
        nextIndex = (activeSearchResultIndex + 1) % filteredMessages.length;
      } else {
        nextIndex =
          (activeSearchResultIndex - 1 + filteredMessages.length) % filteredMessages.length;
      }

      setActiveSearchResultIndex(nextIndex);
      handleJumpToMessage(filteredMessages[nextIndex].id);
    },
    [activeSearchResultIndex, filteredMessages, handleJumpToMessage],
  );

  // Handle keyboard navigation requests from ChatHeader.
  useEffect(() => {
    if (!searchNavigationRequest) return;

    // Prevent the same request from being handled more than once.
    if (lastHandledSearchNavigationId.current === searchNavigationRequest.id) return;

    lastHandledSearchNavigationId.current = searchNavigationRequest.id;

    if (!normalizedQuery) return;

    handleNavigateSearchResult(searchNavigationRequest.direction);
  }, [searchNavigationRequest, normalizedQuery, handleNavigateSearchResult]);

  return (
    <div
      ref={messageListRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto px-5"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={selectedChannelId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          onAnimationComplete={() => {
            if (pendingChannelScrollRef.current !== selectedChannelId) return;

            setHasChannelAnimationCompleted(true);
          }}
          className={`flex min-h-full flex-col ${isChannelReady ? "visible" : "invisible"}`}
        >
          {filteredMessages.length > 0 ? (
            <div className="space-y-3">
              {!normalizedQuery && isLoadingMoreMessages && (
                <div
                  className="flex items-center justify-center gap-2 py-3 text-xs text-muted"
                  role="status"
                  aria-live="polite"
                >
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Loading older messages...
                </div>
              )}

              {normalizedQuery && (
                <div className="sticky top-0 z-20 bg-background">
                  <MessageSearchNavigation
                    resultCount={filteredMessages.length}
                    activeResultIndex={activeSearchResultIndex}
                    onNavigate={handleNavigateSearchResult}
                  />
                </div>
              )}

              <AnimatePresence initial={false}>
                {groupedMessages.map((group) => (
                  <MessageDateGroup
                    key={group.dateKey}
                    group={group}
                    allMessages={filteredMessages}
                    searchQuery={searchQuery}
                    showDateDivider={!normalizedQuery}
                    activeMenuMessageId={activeMenuMessageId}
                    menuPlacement={menuPlacement}
                    highlightedMessageId={highlightedMessageId}
                    onToggleMenu={handleToggleMenu}
                    onCloseMenu={() => setActiveMenuMessageId(null)}
                    onJumpToMessage={handleJumpToMessage}
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <MessageEmptyState
              isSearchResult={Boolean(normalizedQuery)}
              searchQuery={searchQuery}
            />
          )}

          {!normalizedQuery && typingUsers.length > 0 && (
            <div
              className="mt-auto flex items-center gap-2 py-3 text-xs text-muted"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center gap-1">
                <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-accent" />
              </div>

              <span>
                {typingUsers.length === 1
                  ? `${typingUsers[0].displayName} is typing...`
                  : typingUsers.length === 2
                    ? `${typingUsers[0].displayName} and ${typingUsers[1].displayName} are typing...`
                    : `${typingUsers.length} people are typing...`}
              </span>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
