interface StatusLineProps {
  isBusy: boolean;
  listening: boolean;
  speaking: boolean;
}

export const StatusLine = ({
  isBusy,
  listening,
  speaking,
}: StatusLineProps) => {
  if (listening) {
    return <p className="text-center text-xs text-emerald-500">Ouvindo…</p>;
  }
  if (isBusy) {
    return (
      <p className="text-center text-xs text-muted-foreground">Pensando…</p>
    );
  }
  if (speaking) {
    return (
      <p className="text-center text-xs text-muted-foreground">Falando…</p>
    );
  }
  return null;
};
