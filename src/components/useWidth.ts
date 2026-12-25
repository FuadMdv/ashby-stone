"use client";

import { useEffect, useRef, useState } from "react";

/** Real width of a box in pixels, so drawings are made at true size and their text never shrinks. */
export function useWidth<T extends HTMLElement>(before: number) {
  const box = useRef<T>(null);
  const [width, setWidth] = useState(before);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      // A box that is hidden for a moment has no width; the last drawing stays.
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return { box, width };
}
