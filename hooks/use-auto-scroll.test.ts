import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useAutoScroll } from "./use-auto-scroll";

describe(useAutoScroll, () => {
  it("returns a ref initialized to null", () => {
    const { result } = renderHook(() => useAutoScroll<HTMLDivElement>([0]));
    expect(result.current.current).toBeNull();
  });

  it("scrolls the element to bottom on mount when ref is attached", () => {
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
    const el = {
      scrollHeight: 500,
      scrollTo,
    } as unknown as HTMLDivElement;

    renderHook(() => {
      const ref = useAutoScroll<HTMLDivElement>([1]);
      ref.current = el;
      return ref;
    });

    expect(scrollTo).toHaveBeenCalledWith({ behavior: "smooth", top: 500 });
  });

  it("re-scrolls when deps change", () => {
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
    const mock = { scrollHeight: 100, scrollTo };
    const el = mock as unknown as HTMLDivElement;

    const { rerender } = renderHook(
      ({ dep }: { dep: number }) => {
        const ref = useAutoScroll<HTMLDivElement>([dep]);
        ref.current = el;
        return ref;
      },
      { initialProps: { dep: 1 } }
    );

    expect(scrollTo).toHaveBeenCalledOnce();

    mock.scrollHeight = 300;
    rerender({ dep: 2 });

    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenLastCalledWith({
      behavior: "smooth",
      top: 300,
    });
  });

  it("does nothing when ref is unattached", () => {
    const { result } = renderHook(() => useAutoScroll<HTMLDivElement>([1]));
    expect(result.current.current).toBeNull();
  });
});
