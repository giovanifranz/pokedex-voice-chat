"use client";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export const useAutoScroll = <T extends HTMLElement>(
  deps: unknown[]
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    el.scrollTo({ behavior: "smooth", top: el.scrollHeight });
  }, deps);

  return ref;
};
