import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface IconButtonProps {
  active?: boolean;
  ariaLabel: string;
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  small?: boolean;
}

export const IconButton = ({
  active,
  ariaLabel,
  children,
  disabled,
  onClick,
  small,
}: IconButtonProps) => (
  <button
    aria-label={ariaLabel}
    className={cn(
      "inline-flex items-center justify-center rounded-full text-muted-foreground transition-colors",
      "hover:bg-accent hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent",
      small ? "size-7" : "size-9",
      active && "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
    )}
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);
