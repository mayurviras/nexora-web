export function TypingIndicator() {
  return (
    <div className="mt-3 flex w-fit items-center gap-1.5 rounded-[20px] rounded-bl-md border border-line bg-surface-2 px-4 py-3.5" aria-label="Typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 animate-[dot_1.2s_ease-in-out_infinite] rounded-full bg-ink-2" style={{ animationDelay: `${i * 0.16}s` }} />
      ))}
    </div>
  );
}
