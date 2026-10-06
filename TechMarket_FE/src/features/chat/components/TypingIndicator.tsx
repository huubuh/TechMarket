import ChatAvatar from "./ChatAvatar";

export default function TypingIndicator({
  name,
  avatar,
}: {
  name?: string;
  avatar?: string;
}) {
  return (
    <div
      className="flex items-center gap-2 text-xs text-slate-500"
      role="status"
    >
      <ChatAvatar name={name} image={avatar} small />
      <span className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
            style={{ animationDelay: `${index * 120}ms` }}
          />
        ))}
      </span>
    </div>
  );
}
