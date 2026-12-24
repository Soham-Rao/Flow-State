import { useLayoutEffect } from "react";

// Keep the existing scroll owners intact for keyboard, touch, virtual feeds and DnD.
// Thumbs live outside the layout so overflow can never change available width.
export function Scrollbars() {
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const html = document.documentElement;
    const layer = document.createElement("div");
    layer.className = "fs-scrollbars";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    html.dataset.fsScrollbars = "";
    const owners = new Set<HTMLElement>([html]);
    const thumbs = new Map<HTMLElement, Map<string, HTMLDivElement>>();
    let frame = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);

    function inspect(node: Element) {
      if (!(node instanceof HTMLElement) || node === html || node === document.body || layer.contains(node)) return;
      const style = getComputedStyle(node);
      if (/(auto|scroll|overlay)/.test(style.overflowX + style.overflowY)) {
        owners.add(node);
        resize.observe(node);
      } else if (owners.delete(node)) resize.unobserve(node);
    }

    function draw() {
      frame = 0;
      const visible = new Set<HTMLDivElement>();
      const modal = document.querySelector('[aria-modal="true"],[role="dialog"][data-state="open"],[role="alertdialog"]');
      for (const node of owners) {
        if (!node.isConnected) {
          owners.delete(node);
          resize.unobserve(node);
          continue;
        }
        const page = node === html;
        if (modal && !modal.contains(node)) continue;
        const width = node.clientWidth, height = node.clientHeight;
        if (!width || !height || (node.scrollHeight <= height && node.scrollWidth <= width)) continue;
        const rect = node.getBoundingClientRect();
        const x = page ? 0 : rect.left + node.clientLeft;
        const y = page ? 0 : rect.top + node.clientTop;
        if (x >= innerWidth || y >= innerHeight || x + width <= 0 || y + height <= 0) continue;
        const style = getComputedStyle(node);
        for (const vertical of [true, false]) {
          const axis = vertical ? "y" : "x";
          const overflow = vertical ? style.overflowY : style.overflowX;
          if (page ? /hidden|clip/.test(overflow) || document.body.hasAttribute("data-scroll-locked") : !/auto|scroll|overlay/.test(overflow)) continue;
          const size = vertical ? height : width;
          const total = vertical ? node.scrollHeight : node.scrollWidth;
          if (total <= size || size <= 16) continue;
          const track = size - 10;
          const length = Math.min(track * .85, Math.max(24, track * size / total));
          const scale = (total - size) / (track - length);
          const prop = vertical ? "scrollTop" : "scrollLeft";
          const offset = 4 + node[prop] / scale;
          const left = x + (vertical ? width - 10 : offset);
          const top = y + (vertical ? offset : height - 10);
          const w = vertical ? 10 : length, h = vertical ? length : 10;
          // Clip nested lanes and editors at the edges of their scroll parents.
          let l = 0, t = 0, r = innerWidth, b = innerHeight;
          for (let p = node.parentElement; p && p !== html; p = p.parentElement) {
            if (!owners.has(p)) continue;
            const box = p.getBoundingClientRect();
            l = Math.max(l, box.left); t = Math.max(t, box.top);
            r = Math.min(r, box.right); b = Math.min(b, box.bottom);
          }
          if (left >= r || top >= b || left + w <= l || top + h <= t) continue;
          if (!thumbs.has(node)) thumbs.set(node, new Map());
          const bars = thumbs.get(node)!;
          let bar = bars.get(axis);
          if (!bar) {
            bar = document.createElement("div");
            bar.dataset.axis = axis;
            layer.append(bar);
            bars.set(axis, bar);
          }
          visible.add(bar);
          bar.style.cssText = `transform:translate3d(${left}px,${top}px,0);width:${w}px;height:${h}px;clip-path:inset(${Math.max(0,t-top)}px ${Math.max(0,left+w-r)}px ${Math.max(0,top+h-b)}px ${Math.max(0,l-left)}px)`;
          bar.onpointerdown = event => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.stopPropagation();
            const coord = vertical ? "clientY" : "clientX";
            const start = event[coord], initial = node[prop];
            const handle = event.currentTarget as HTMLElement;
            handle.setPointerCapture(event.pointerId);
            handle.onpointermove = move => { node[prop] = initial + (move[coord] - start) * scale; };
            handle.onlostpointercapture = () => { handle.onpointermove = null; };
          };
          bar.onwheel = event => {
            event.preventDefault();
            node[prop] += vertical ? event.deltaY : event.deltaX || event.deltaY;
          };
        }
      }
      for (const [owner, bars] of thumbs) {
        for (const [axis, bar] of bars) if (!visible.has(bar)) {
          bar.remove();
          bars.delete(axis);
        }
        if (!bars.size) thumbs.delete(owner);
      }
    }

    document.body.querySelectorAll("*").forEach(inspect);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (layer.contains(record.target)) continue;
        if (record.target instanceof Element) inspect(record.target);
        record.addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          inspect(node);
          node.querySelectorAll("*").forEach(inspect);
        });
        schedule();
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "open", "data-state", "data-scroll-locked"] });
    const events = ["scroll", "input", "load", "transitionend", "animationend", "resize"];
    events.forEach(name => window.addEventListener(name, schedule, { capture: true, passive: true }));
    draw();
    return () => {
      observer.disconnect();
      resize.disconnect();
      events.forEach(name => window.removeEventListener(name, schedule, true));
      cancelAnimationFrame(frame);
      layer.remove();
      delete html.dataset.fsScrollbars;
    };
  }, []);
  return null;
}
