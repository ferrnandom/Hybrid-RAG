interface UserMessageProps {
  content: string;
}

export function UserMessage({ content }: UserMessageProps) {
  return (
    <article className="flex justify-end">
      <div className="bg-surface-muted border-border text-foreground max-w-[80%] rounded-2xl rounded-br-md border px-4 py-2.5 text-[0.9375rem] leading-6 whitespace-pre-wrap">
        {content}
      </div>
    </article>
  );
}
