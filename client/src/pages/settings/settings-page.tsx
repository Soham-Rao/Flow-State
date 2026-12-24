import { useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { hasUserPermission } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth-store";
import { ProfileSettingsPage } from "./profile-page";
import { GeneralSettingsPage } from "./general-page";
import { AdvancedSettingsPage } from "./advanced-page";

const sections = { profile: "Profile", general: "General", advanced: "Support" };

export default function SettingsPage() {
  const user = useAuthStore(state => state.user);
  const allowed = hasUserPermission(user, "view_settings");
  const { pathname, key } = useLocation();
  const section = pathname.split("/").filter(Boolean).pop() || "profile";
  const [current, setCurrent] = useState(section);

  useLayoutEffect(() => {
    const target = document.getElementById("settings-" + section);
    if (!target) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".settings-hub > section"));
    const update = () => {
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const visible = nodes.filter(node => node.getBoundingClientRect().top <= 150);
      setCurrent((atEnd ? nodes : visible).at(-1)?.id.slice(9) ?? "profile");
    };
    const move = () => target.scrollIntoView?.({
      block: "start", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
    move();
    // Earlier sections can grow while account details load.
    const observer = new ResizeObserver(move);
    for (const node of nodes) {
      if (node === target) break;
      observer.observe(node);
    }
    const stop = () => observer.disconnect();
    const timer = window.setTimeout(stop, 1500);
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach(name => window.addEventListener(name, stop, { passive: true }));
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      clearTimeout(timer);
      stop();
      events.forEach(name => window.removeEventListener(name, stop));
      window.removeEventListener("scroll", update);
    };
  }, [key, section, allowed]);

  return <div className="settings-hub">
    {allowed && <nav aria-label="Settings sections" data-fs-surface="glass">
      {Object.entries(sections).map(([id, label]) =>
        <Link key={id} to={"/settings/" + id} aria-current={current === id ? "location" : undefined}>{label}</Link>
      )}
    </nav>}
    <section id="settings-profile" aria-label="Profile"><ProfileSettingsPage /></section>
    {allowed && <>
      <section id="settings-general" aria-label="General"><GeneralSettingsPage /></section>
      <section id="settings-advanced" aria-label="Support"><AdvancedSettingsPage /></section>
    </>}
  </div>;
}
