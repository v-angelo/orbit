"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  Compass,
  Users,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  Lock,
  Gamepad2,
  Code2,
  Palette,
  Music,
  BookOpen,
  UsersRound,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCommunity } from "@/context/community-context";
import {
  discoverCommunities,
  joinCommunity,
  CommunityApiError,
  type DiscoveredCommunity,
  type CommunityPagination,
} from "@/services/community.service";

const communityIcons: Record<string, LucideIcon> = {
  "gamepad-2": Gamepad2,
  "code-2": Code2,
  palette: Palette,
  music: Music,
  "book-open": BookOpen,
  users: UsersRound,
};

const PAGE_SIZE = 10;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.05,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: "easeOut" as const,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.97,
    transition: { duration: 0.15 },
  },
};

export default function DiscoverPage() {
  const { refreshCommunities } = useCommunity();

  const router = useRouter();

  const [communities, setCommunities] = useState<DiscoveredCommunity[]>([]);
  const [pagination, setPagination] = useState<CommunityPagination | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const handleDiscoverExit = () => {
      setIsExiting(true);
    };

    window.addEventListener("orbit:discover-exit", handleDiscoverExit);

    return () => {
      window.removeEventListener("orbit:discover-exit", handleDiscoverExit);
    };
  }, []);

  const fetchCommunities = useCallback(async (page: number) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await discoverCommunities(page, PAGE_SIZE);

      setCommunities(data.communities);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Discover communities error:", error);

      setError(error instanceof Error ? error.message : "Unable to load communities.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCommunities(currentPage);
  }, [currentPage, fetchCommunities]);

  const handleJoin = async (community: DiscoveredCommunity) => {
    setIsJoining(community.id);

    try {
      await joinCommunity(community.id);

      await refreshCommunities(community.id);

      setCommunities((previous) => previous.filter((item) => item.id !== community.id));

      setPagination((previous) =>
        previous
          ? {
              ...previous,
              total: Math.max(0, previous.total - 1),
            }
          : previous,
      );

      toast.success(`You joined ${community.name}!`);
    } catch (error) {
      console.error("Join community error:", error);

      if (error instanceof CommunityApiError && error.status === 409) {
        toast.error("You're already a member of this community.");
        await fetchCommunities(currentPage);
      } else {
        toast.error(error instanceof Error ? error.message : "Unable to join community.");
      }
    } finally {
      setIsJoining(null);
    }
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || (pagination && page > pagination.totalPages)) return;

    setCurrentPage(page);
  };

  const filteredCommunities = communities.filter((community) =>
    community.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <motion.div
      initial={false}
      animate={isExiting ? { opacity: 0, x: -12 } : { opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      onAnimationComplete={() => {
        if (isExiting) {
          router.push("/chat");
        }
      }}
      className="flex h-full min-h-0 flex-col overflow-y-auto bg-background"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mb-8"
        >
          <div className="mb-3 flex items-center gap-2 text-accent">
            <Compass size={20} />
            <span className="text-sm font-medium">Explore Orbit</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Discover communities
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Find communities that match your interests, meet new people, and join conversations.
          </p>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08, ease: "easeOut" }}
          className="mb-6"
        >
          <div className="relative max-w-xl">
            <Search size={19} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search communities..."
              className="w-full rounded-xl border border-border bg-surface py-3 pr-4 pl-11 text-sm text-foreground transition-colors outline-none placeholder:text-muted focus:border-accent"
            />
          </div>
        </motion.div>

        {/* Results Heading */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12, ease: "easeOut" }}
          className="mb-5 flex items-center justify-between gap-3"
        >
          <div>
            <h2 className="font-semibold text-foreground">Public communities</h2>

            {pagination && (
              <p className="mt-1 text-xs text-muted">
                {pagination.total} {pagination.total === 1 ? "community" : "communities"} available
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void fetchCommunities(currentPage)}
            disabled={isLoading}
            title="Refresh communities"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </motion.div>

        {/* Loading */}
        <AnimatePresence mode="wait">
          {isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex min-h-64 items-center justify-center"
            >
              <div className="flex items-center gap-3 text-sm text-muted">
                <LoaderCircle size={20} className="animate-spin" />
                Discovering communities...
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        <AnimatePresence mode="wait">
          {!isLoading && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-64 flex-col items-center justify-center text-center"
            >
              <p className="text-sm font-medium text-danger">{error}</p>

              <button
                type="button"
                onClick={() => void fetchCommunities(currentPage)}
                className="mt-4 rounded-lg bg-accent-soft px-4 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/20"
              >
                Try again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Community Grid */}
        {!isLoading && !error && filteredCommunities.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredCommunities.map((community) => {
                const Icon = communityIcons[community.icon] ?? Users;

                return (
                  <motion.article
                    key={community.id}
                    layout
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    whileHover={{
                      y: -4,
                      transition: { duration: 0.18 },
                    }}
                    className="flex flex-col rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent/40"
                  >
                    {/* Community Icon */}
                    <div className="mb-4 flex items-start justify-between">
                      <div
                        className="flex size-12 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: `${community.color}20`,
                          color: community.color,
                        }}
                      >
                        <Icon size={24} />
                      </div>

                      {community.visibility === "private" && (
                        <span className="flex items-center gap-1 text-xs text-muted">
                          <Lock size={13} />
                          Private
                        </span>
                      )}
                    </div>

                    {/* Community Info */}
                    <h3 className="truncate font-semibold text-foreground">{community.name}</h3>

                    <p className="mt-2 line-clamp-3 min-h-15 text-sm leading-relaxed text-muted">
                      {community.description || "No description provided."}
                    </p>

                    {/* Owner */}
                    <div className="mt-4 flex min-w-0 items-center gap-2">
                      {community.owner?.avatar ? (
                        <img
                          src={community.owner.avatar}
                          alt=""
                          className="size-7 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                          {(community.owner?.displayName || "?").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {community.owner?.displayName || "Unknown owner"}
                        </p>
                        <p className="text-xs text-muted">Community owner</p>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                      <div className="flex items-center gap-1.5 text-xs text-muted">
                        <Users size={15} />
                        {community.memberCount} {community.memberCount === 1 ? "member" : "members"}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleJoin(community)}
                        disabled={isJoining !== null}
                        className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-background transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isJoining === community.id ? (
                          <>
                            <LoaderCircle size={14} className="animate-spin" />
                            Joining...
                          </>
                        ) : (
                          "Join"
                        )}
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Empty / No Search Results */}
        <AnimatePresence mode="wait">
          {!isLoading && !error && filteredCommunities.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-64 flex-col items-center justify-center text-center"
            >
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface text-muted">
                {searchQuery ? <Search size={25} /> : <Users size={25} />}
              </div>

              <h3 className="font-semibold text-foreground">
                {searchQuery ? "No matching communities" : "No communities to discover"}
              </h3>

              <p className="mt-2 max-w-sm text-sm text-muted">
                {searchQuery
                  ? "Try searching with a different community name."
                  : "Check back later for new communities, or create your own!"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {!isLoading && !error && pagination && pagination.totalPages > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-8 flex items-center justify-center gap-4"
          >
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              aria-label="Previous page"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm text-muted">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{" "}
              <span className="font-medium text-foreground">{pagination.totalPages}</span>
            </span>

            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              aria-label="Next page"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
