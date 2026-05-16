interface ChatHeaderProps {
  modelName: string;
}

export const ChatHeader = ({ modelName }: ChatHeaderProps) => (
  <header className="flex items-center justify-between px-6 py-4">
    <div className="text-sm font-medium tracking-tight">Pokédex Voice</div>
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="size-2 rounded-full bg-emerald-500" />
      {modelName}
    </div>
  </header>
);
