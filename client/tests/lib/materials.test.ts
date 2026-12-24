import { afterEach, describe, expect, it, vi } from "vitest";
import { applyFont, applySpacing, applyTheme } from "@/pages/settings/general-page.utils";
import { cn } from "@/lib/utils";

vi.mock("react-dom/client", () => ({ default: { createRoot: () => ({ render: vi.fn() }) } }));
vi.mock("@/routes/app-router", () => ({ AppRouter: () => null }));
vi.mock("react-grab", () => ({}));

const root = document.documentElement;

function expectTheme(theme: "light" | "dark") {
  expect(root.dataset.theme).toBe(theme);
  expect(root.classList.contains("dark")).toBe(theme === "dark");
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  root.classList.remove("dark");
  delete root.dataset.theme;
  delete root.dataset.font;
  delete root.dataset.spacing;
});

describe("FlowState material integration", () => {
  it("keeps bootstrap, settings and OS theme changes synchronized", async () => {
    const media = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal("matchMedia", () => media);
    localStorage.setItem("flowstate:font", "plex");
    localStorage.setItem("flowstate:spacing", "compact");
    localStorage.setItem("flowstate:theme", "system");
    await import("@/main");
    expectTheme("dark");
    expect(root.dataset.font).toBe("plex");
    expect(root.dataset.spacing).toBe("compact");

    media.matches = false;
    media.dispatchEvent(new Event("change"));
    expectTheme("light");
    localStorage.setItem("flowstate:theme", "dark");
    applyTheme("dark");
    media.dispatchEvent(new Event("change"));
    expectTheme("dark");
    applyTheme("light");
    expectTheme("light");
    expect(localStorage.getItem("flowstate:font")).toBe("plex");
    expect(localStorage.getItem("flowstate:spacing")).toBe("compact");
  });

  it("retains every supported font and spacing combination", () => {
    for (const font of ["grotesk", "plex", "serif", "merriweather"] as const) {
      for (const spacing of ["tight", "compact", "default", "spacious"] as const) {
        applyFont(font);
        applySpacing(spacing);
        expect(root.dataset.font).toBe(font);
        expect(root.dataset.spacing).toBe(spacing);
      }
    }
  });

  it("merges semantic colors without losing dark variants, borders or text size", () => {
    expect(cn("text-sm text-slate-900 bg-white dark:bg-black border",
      "text-fs-ink bg-fs-glass/[0.86] dark:bg-fs-reading border-fs-edge"))
      .toBe("text-sm border text-fs-ink bg-fs-glass/[0.86] dark:bg-fs-reading border-fs-edge");
  });
});
