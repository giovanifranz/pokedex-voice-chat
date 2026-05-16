import { CircleAlert } from "lucide-react";

interface ErrorBannerProps {
  message: string;
}

export const ErrorBanner = ({ message }: ErrorBannerProps) => (
  <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
    <CircleAlert size={14} />
    {message}
  </div>
);
