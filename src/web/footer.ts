import type { createElement, ReactNode } from "react";

interface FooterProps {
  react: { createElement: typeof createElement };
  label: (key: string) => string;
  brand: ReactNode;
  helpLinks: readonly (readonly [label: string, path: string])[];
}

const groups = [
  { title: "platform", links: [
    ["platform", "platform"], ["IRON AI", "ai"], ["IRON ANATOMY", "anatomy"], ["IRON FORCE Android", "android"],
  ] },
  { title: "trainingLinks", links: [
    ["athlete", "athlete"], ["coach", "coach"], ["ZERO EQUIPMENT", "zero"], ["IRON WILL", "will"],
  ] },
  { title: "community", links: [
    ["IRON ROOM", "community"], ["IRON SOCIAL", "social"], ["arena", "arena"], ["eco", "eco"], ["pricing", "pricing"],
  ] },
] as const;

const translated = new Set<string>(["platform", "athlete", "coach", "arena", "eco", "pricing"]);
const legal = ["privacy", "terms"] as const;

export function RecoveryFooter({ react, label, brand, helpLinks }: FooterProps) {
  const el = react.createElement;
  return el("footer", { className: "site-footer" },
    el("div", { className: "max" },
      el("div", { className: "footer-layout" },
        el("div", { className: "footer-brand" },
          brand, el("strong", null, "SPORT. ECO. FUTURE."), el("p", null, label("ecosystemIntro")),
        ),
        ...groups.map(({ title, links }) => el("nav", { key: title, "aria-label": label(title) },
          el("h2", null, label(title)),
          ...links.map(([text, anchor]) => el("a", { key: anchor, href: "/#" + anchor }, translated.has(text) ? label(text) : text)),
        )),
        el("nav", { "aria-label": label("legal") },
          el("h2", null, label("legal")),
          ...legal.map((page) => el("a", { key: page, href: "/#" + page }, label(page))),
        ),
      ),
      el("nav", { className: "functional-actions", "aria-label": label("helpCenter") },
        ...helpLinks.map(([key, path]) => el("a", { key: path, className: "plain", href: path }, label(key))),
      ),
      el("div", { className: "footer-legal" },
        ...legal.map((page) => el("section", { key: page, id: page },
          el("h2", null, label(page)), el("p", null, label(page + "Text")),
        )),
      ),
      el("div", { className: "footer-meta" },
        el("span", null, "© ", new Date().getFullYear(), " IRON FORCE"), el("span", null, label("previewLabel")),
      ),
    ),
  );
}
