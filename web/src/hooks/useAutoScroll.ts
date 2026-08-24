import { useCallback, useEffect, useRef, useState } from "react";

/** How close to the bottom still counts as "following along". */
const THRESHOLD_PX = 100;

/**
 * Stick to the bottom - but only if the reader is already there.
 *
 * Scrolling someone back down while they are reading an earlier answer is the single most
 * irritating bug a chat UI can have, so the moment they scroll up we stop following and
 * offer a jump button instead.
 */
export function useAutoScroll<T extends HTMLElement>(dependency: unknown) {
  const ref = useRef<T | null>(null);
  const [pinned, setPinned] = useState(true);

  const handleScroll = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight;
    setPinned(distance <= THRESHOLD_PX);
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const element = ref.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior });
    setPinned(true);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const element = ref.current;
    if (!element) return;
    // "auto" during streaming: smooth scrolling cannot keep up with tokens and stutters.
    element.scrollTo({ top: element.scrollHeight, behavior: "auto" });
  }, [dependency, pinned]);

  return { ref, pinned, handleScroll, scrollToBottom };
}
