const timers = new WeakMap<HTMLElement, number>();

export function revealTarget(element?: HTMLElement | null) {
  if (!element) return;
  element.closest("details")?.setAttribute("open", "");
  requestAnimationFrame(() => {
    if (!element.isConnected) return;
    element.scrollIntoView?.({
      block: "center", inline: "center",
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
    clearTimeout(timers.get(element));
    element.dataset.revealed = "true";
    timers.set(element, window.setTimeout(() => {
      delete element.dataset.revealed;
      timers.delete(element);
    }, 3000));
  });
}

// Paged messages and replies may arrive before React commits the feed.
export function revealWhenMounted(id: string) {
  // Wait for the feed's initial bottom alignment and prepend compensation.
  requestAnimationFrame(() => requestAnimationFrame(() => findTarget(id)));
}

function findTarget(id: string) {
  const current = document.getElementById(id);
  if (current) return revealTarget(current);
  const observer = new MutationObserver(() => {
    const element = document.getElementById(id);
    if (!element) return;
    observer.disconnect();
    clearTimeout(timeout);
    revealTarget(element);
  });
  const timeout = window.setTimeout(() => observer.disconnect(), 3000);
  observer.observe(document.body, { childList: true, subtree: true });
}
