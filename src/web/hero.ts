import type { ComponentType, createElement } from "react";

type Label = "line1" | "line2" | "line3" | "hero" | "start" | "iCoach" | "explore";
type Icon = ComponentType<{ size: number }>;

interface HeroProps {
  react: { createElement: typeof createElement };
  label: (key: Label) => string;
  open: (role?: "coach") => void;
  startIcon: Icon;
  coachIcon: Icon;
  exploreIcon: Icon;
}

/** Uses the existing React runtime, localization and account dialog callbacks. */
export function RecoveryHero({ react, label, open, startIcon, coachIcon, exploreIcon }: HeroProps) {
  const el = react.createElement;
  return el("section", { className: "hero" },
    el("div", { className: "hero-texture" }),
    el("div", { className: "max hero-inner" },
      el("div", { className: "hero-copy" },
        el("div", { className: "eyebrow brand-kicker" }, el("i"), " SPORT. ECO. FUTURE."),
        el("h1", null, el("span", null, label("line1")), el("span", null, label("line2")), el("em", null, label("line3"))),
        el("p", null, label("hero")),
        el("div", { className: "hero-actions" },
          el("button", { className: "button primary", onClick: () => open() }, label("start"), " ", el(startIcon, { size: 19 })),
          el("button", { className: "button secondary", onClick: () => open("coach") }, label("iCoach"), " ", el(coachIcon, { size: 17 })),
        ),
        el("a", { href: "#platform", className: "explore" }, el("span", null, el(exploreIcon, { size: 15 })), label("explore")),
      ),
    ),
  );
}
