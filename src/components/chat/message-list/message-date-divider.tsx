interface MessageDateDividerProps {
  date?: string;
}

function formatDateDivider(value?: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const messageDate = new Date(date);
  messageDate.setHours(0, 0, 0, 0);

  if (messageDate.getTime() === today.getTime()) return "Today";

  if (messageDate.getTime() === yesterday.getTime()) return "Yesterday";

  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

export default function MessageDateDivider({ date }: MessageDateDividerProps) {
  return (
    <div className="my-5 flex items-center gap-4">
      <div className="h-px flex-1 bg-border" />

      <span className="shrink-0 text-xs font-medium text-muted">{formatDateDivider(date)}</span>

      <div className="h-px flex-1 bg-border" />
    </div>
  );
}
