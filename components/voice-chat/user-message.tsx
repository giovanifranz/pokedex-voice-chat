interface UserMessageProps {
  text: string;
}

export const UserMessage = ({ text }: UserMessageProps) => (
  <div className="flex justify-end">
    <div className="max-w-[80%] rounded-3xl bg-muted px-5 py-2.5 text-sm leading-relaxed">
      {text}
    </div>
  </div>
);
