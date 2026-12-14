import type { ComponentType, createElement, ReactNode, useEffect, useRef, useState } from "react";
import { ZeroEquipment } from "./zero-equipment.js";
import { IronAiPanel } from "./iron-ai.js";
import { AthleteCabinet } from "./athlete-cabinet.js";
import { WillCabinet } from "./will-cabinet.js";
import { SocialCabinet } from "./social-cabinet.js";
import { ArenaCabinet } from "./arena-cabinet.js";
import { EcoCabinet } from "./eco-cabinet.js";
import { CoachCabinet } from "./coach-cabinet.js";
import { RoomCabinet } from "./room-cabinet.js";
import { JuniorCabinet } from "./junior-cabinet.js";
import { AdminCabinet } from "./admin-cabinet.js";

type LocaleReact = {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
};

type Icon = ComponentType<{ size?: number; className?: string }>;
type RoundIcon = ComponentType<{ size: number }>;
type Account = { id: string; role: string; isOwner?: boolean; isAdmin?: boolean } | null;
type Api = (path: string, method?: string, body?: object) => Promise<unknown>;

export type ModuleKey = "ai" | "athlete" | "coach" | "room" | "social" | "arena" | "eco" | "zero" | "will" | "junior" | "admin";

interface ModuleMeta {
  key: ModuleKey;
  path: string;
  name: string;
  status: string;
  descriptionKey: string;
  image: string;
  targets: string[];
}

const modules: ModuleMeta[] = [
  { key: "ai", path: "/ai", name: "IRON AI", status: "fullModule", descriptionKey: "aiCoach", image: "/ecosystem/ai.webp", targets: ["iron-ai-tools"] },
  { key: "athlete", path: "/athlete", name: "IRON ATHLETE", status: "athleteFull", descriptionKey: "athleteDetail", image: "/ecosystem/athlete.webp", targets: [] },
  { key: "coach", path: "/coach", name: "COACH CENTER", status: "coachFull", descriptionKey: "coachDetail", image: "/ecosystem/coach.webp", targets: [] },
  { key: "room", path: "/room", name: "IRON ROOM", status: "roomFull", descriptionKey: "roomDetail", image: "/ecosystem/room.webp", targets: [] },
  { key: "social", path: "/social", name: "IRON SOCIAL", status: "socialFull", descriptionKey: "social", image: "/ecosystem/social.webp", targets: [] },
  { key: "arena", path: "/arena", name: "IRON ARENA", status: "arenaFull", descriptionKey: "arenaText", image: "/ecosystem/arena.webp", targets: [] },
  { key: "eco", path: "/eco", name: "IRON ECO", status: "ecoFull", descriptionKey: "ecoDetail", image: "/ecosystem/eco.webp", targets: [] },
  { key: "zero", path: "/zero", name: "ZERO EQUIPMENT", status: "fullModule", descriptionKey: "zeroPlan", image: "/ecosystem/zero.webp", targets: [] },
  { key: "will", path: "/will", name: "IRON WILL", status: "willFull", descriptionKey: "willDetail", image: "/ecosystem/will.webp", targets: [] },
  { key: "junior", path: "/junior", name: "IRON JUNIOR", status: "juniorFull", descriptionKey: "juniorDetail", image: "", targets: [] },
  { key: "admin", path: "/admin", name: "ADMIN CENTER", status: "adminFull", descriptionKey: "adminDetail", image: "", targets: [] },
];

interface ModulePageProps {
  react: LocaleReact;
  t: (key: string) => string;
  locale: string;
  mod: ModuleKey | null;
  account: Account;
  api: Api;
  navigate: (path: string) => void;
  openAuth: (role?: string, section?: string) => void;
  roundIcon: RoundIcon;
  children?: ReactNode;
}

export function ModulePage({ react, t, locale, mod, account, api, navigate, openAuth, roundIcon, children }: ModulePageProps) {
  const el = react.createElement;
  const meta = modules.find((item) => item.key === mod) ?? modules[0];
  const rootRef = react.useRef<HTMLDivElement>(null);
  const [isAdmin, setIsAdmin] = react.useState(false);
  const [accessRole, setAccessRole] = react.useState<string | null>(null);

  react.useEffect(() => {
    if (!account?.id) { setIsAdmin(false); setAccessRole(null); return; }
    let alive = true;
    void api("admin/cabinet/access").then((r: any) => { if (alive) { setIsAdmin(!!r?.role); setAccessRole(typeof r?.role === "string" ? r.role : null); } }).catch(() => { if (alive) { setIsAdmin(false); setAccessRole(null); } });
    return () => { alive = false; };
    // eslint-disable-next-line
  }, [account?.id]);

  const isOwner = account?.isOwner === true || accessRole === "owner";

  react.useEffect(() => {
    if (mod === null && account?.id && isOwner) navigate("/admin");
    // eslint-disable-next-line
  }, [mod, account?.id, isOwner]);

  react.useEffect(() => {
    if (!mod || mod === "zero") return;
    const root = rootRef.current;
    if (!root) return;
    let first: Element | null = null;
    for (const id of meta.targets) {
      const node = root.querySelector("#" + id);
      if (!node) continue;
      if (node instanceof HTMLDetailsElement) node.open = true;
      first = first ?? node;
    }
    first?.scrollIntoView();
  }, [mod, account?.id]);

  if (!mod) return children ?? null;

  function scrollToTarget() {
    const root = rootRef.current;
    if (!root) return;
    for (const id of meta.targets) {
      const node = root.querySelector("#" + id);
      if (!node) continue;
      if (node instanceof HTMLDetailsElement) node.open = true;
      node.scrollIntoView();
      return;
    }
    root.scrollIntoView();
  }

  function go(event: { preventDefault: () => void }, path: string) {
    event.preventDefault();
    navigate(path);
  }

  const navLinks = [
    el("a", { key: "home", href: "/", onClick: (event: { preventDefault: () => void }) => go(event, "/") }, t("home")),
    ...(account ? [isOwner
      ? el("a", { key: "admin-center", href: "/admin", onClick: (event: { preventDefault: () => void }) => go(event, "/admin") }, "ADMIN CENTER")
      : el("a", { key: "dashboard", href: "/dashboard", onClick: (event: { preventDefault: () => void }) => go(event, "/dashboard") }, t("account"))] : []),
    ...modules.filter((item) => item.key !== "admin" || isAdmin).map((item) => el("a", {
      key: item.key,
      href: item.path,
      "aria-current": item.key === mod ? "page" : undefined,
      onClick: (event: { preventDefault: () => void }) => go(event, item.path),
    }, item.name)),
  ];

  const roleNote = mod === "will" && account?.role === "coach"
      ? el("small", { key: "role-note" }, t("athleteOnly"))
      : null;

  const cta = mod === "zero"
    ? null
    : account && isOwner
      ? el("a", { key: "cta", className: "button primary", href: "/admin", onClick: (event: { preventDefault: () => void }) => go(event, "/admin") }, "ADMIN CENTER")
      : account
        ? el("button", { key: "cta", className: "button primary", onClick: scrollToTarget }, t("account"))
        : el("button", { key: "cta", className: "button primary", onClick: () => openAuth(mod === "coach" ? "coach" : "athlete", meta.targets[0]) }, t("join"));

  return el("article", { id: mod === "room" ? "community" : mod, className: "module-page", "data-module": mod },
    el("div", { className: "module-hero" },
      meta.image ? el("img", { className: "module-hero-img", src: meta.image, alt: "", loading: "lazy" }) : null,
      el("div", { className: "module-hero-copy" },
        el("span", { className: "eco-state " + meta.status }, t(meta.status)),
        el("h1", null, meta.name),
        el("p", null, t(meta.descriptionKey)),
        mod === "zero" ? el("p", { className: "manifesto" }, t("zeroSlogan")) : null,
        mod === "social" ? el("p", { className: "manifesto" }, t("socialSlogan")) : null,
        mod === "arena" ? el("p", { className: "manifesto" }, t("arenaSlogan")) : null,
        mod === "eco" ? el("p", { className: "manifesto" }, t("ecoSlogan")) : null,
        mod === "coach" ? el("p", { className: "manifesto" }, t("coachSlogan")) : null,
        mod === "room" ? el("p", { className: "manifesto" }, t("roomSlogan")) : null,
        mod === "junior" ? el("p", { className: "manifesto" }, t("juniorSlogan")) : null,
        roleNote,
        mod === "coach" && isAdmin ? el("a", { key: "switch-admin", className: "button secondary", href: "/admin", onClick: (event: { preventDefault: () => void }) => go(event, "/admin") }, "ADMIN CENTER") : null,
        mod === "admin" && account?.role === "coach" ? el("a", { key: "switch-coach", className: "button secondary", href: "/coach", onClick: (event: { preventDefault: () => void }) => go(event, "/coach") }, "COACH CENTER") : null,
        cta,
      ),
    ),
    el("nav", { className: "module-nav", "aria-label": t("platform") }, ...navLinks),
    el("div", { ref: rootRef },
      mod === "zero"
        ? el(ZeroEquipment, { react, t, locale, api, accountId: account?.id ?? null, roundIcon })
        : mod === "ai"
          ? el(IronAiPanel, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "iron-ai-tools") })
          : mod === "athlete"
            ? el(AthleteCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "athlete-cabinet") })
            : mod === "will"
              ? el(WillCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "iron-will") })
              : mod === "social"
                ? el(SocialCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "social-feed") })
                : mod === "arena"
                  ? el(ArenaCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "arena-cabinet") })
                  : mod === "eco"
                    ? el(EcoCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "eco-cabinet") })
                    : mod === "coach"
                      ? el(CoachCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("coach", "coach-cabinet") })
                      : mod === "room"
                        ? el(RoomCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "room-cabinet"), navigate })
                        : mod === "junior"
                          ? el(JuniorCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "junior-cabinet"), navigate })
                          : mod === "admin"
                            ? el(AdminCabinet, { react, t, locale, api, accountId: account?.id ?? null, onLogin: () => openAuth("athlete", "admin-cabinet") })
                : el("div", { className: "module-dashboard", "data-module": mod }, children),
    ),
  );
}

interface PlatformCardsProps {
  react: LocaleReact;
  t: (key: string) => string;
  role?: string;
  navigate: (path: string) => void;
  icons: { ai?: Icon; athlete?: Icon; room?: Icon; arena?: Icon; eco?: Icon; android?: Icon };
}

export function PlatformCards({ react, t, role, navigate, icons }: PlatformCardsProps) {
  const el = react.createElement;
  const base = "/ecosystem/";
  const open = (path: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    navigate(path);
  };
  const state = (status: string) => el("span", { className: "eco-state " + status }, t(status));
  const emblem = (Icon: Icon | undefined) => Icon ? el(Icon, { className: "eco-emblem", size: 24 }) : null;
  const link = (path: string) => el("a", { className: "button primary", href: path, onClick: open(path) }, t("openModule"));

  return el("section", { id: "platform", className: "ecosystem max", "aria-labelledby": "ecosystem-title" },
    el("div", { className: "eco-intro" },
      el("div", { className: "eyebrow" }, el("i"), t("ecosystem")),
      el("h2", { id: "ecosystem-title" }, t("all")),
      el("p", null, t("ecosystemIntro")),
    ),
    el("div", { className: "science-pair" },
      el("article", { id: "ai", className: "eco-immersive ai-banner" },
        el("img", { src: base + "ai.webp", alt: "", loading: "lazy" }),
        el("div", { className: "immersive-content" },
          state("fullModule"),
          emblem(icons.ai),
          el("h3", null, "IRON AI"),
          el("p", null, t("aiCoach")),
          link("/ai"),
        ),
      ),
    ),
    el("article", { id: "athlete", className: "eco-split athlete-banner" },
      el("div", { className: "eco-editorial" },
        state("athleteFull"),
        emblem(icons.athlete),
        el("h3", null, "IRON ATHLETE"),
        el("p", null, t("athleteDetail")),
        link("/athlete"),
      ),
      el("div", { className: "athlete-art" },
        el("img", { src: base + "athlete.webp", alt: "", loading: "lazy" }),
      ),
    ),
    el("div", { className: "team-pair" },
      el("article", { id: "coach", className: "team-banner" },
        el("img", { src: base + "coach.webp", alt: "", loading: "lazy" }),
        el("div", { className: "eco-editorial" },
          state("coachFull"),
          el("h3", null, "COACH CENTER"),
          el("p", null, t("coachDetail")),
          el("small", null, t("coachSlogan")),
          link("/coach"),
        ),
      ),
      el("article", { id: "community", className: "team-banner room-banner" },
        el("img", { src: base + "room.webp", alt: "", loading: "lazy" }),
        el("div", { className: "eco-editorial" },
          state("roomFull"),
          emblem(icons.room),
          el("h3", null, "IRON ROOM"),
          el("p", null, t("roomDetail")),
          el("small", null, t("roomSlogan")),
          link("/room"),
        ),
      ),
    ),
    el("article", { id: "arena", className: "eco-immersive arena-banner" },
      el("img", { src: base + "arena.webp", alt: "", loading: "lazy" }),
      el("div", { className: "immersive-content" },
        state("arenaFull"),
        emblem(icons.arena),
        el("h3", null, "IRON ARENA"),
        el("p", null, t("arenaText")),
        el("small", null, t("arenaSlogan")),
        link("/arena"),
      ),
    ),
    el("article", { id: "eco", className: "eco-split nature-banner" },
      el("img", { src: base + "eco.webp", alt: "", loading: "lazy" }),
      el("div", { className: "eco-editorial" },
        state("ecoFull"),
        emblem(icons.eco),
        el("h3", null, "IRON ECO"),
        el("p", null, t("ecoDetail")),
        el("small", null, t("ecoSlogan")),
        link("/eco"),
      ),
    ),
    el("div", { className: "training-pair" },
      el("article", { id: "zero", className: "training-banner" },
        el("img", { src: base + "zero.webp", alt: "", loading: "lazy" }),
        el("div", { className: "eco-editorial" },
          state("fullModule"),
          el("h3", null, "ZERO EQUIPMENT"),
          el("p", { className: "manifesto" }, t("zeroSlogan")),
          el("p", null, t("zeroPlan")),
          link("/zero"),
        ),
      ),
      el("article", { id: "will", className: "training-banner" },
        el("img", { src: base + "will.webp", alt: "", loading: "lazy" }),
        el("div", { className: "eco-editorial" },
          state("willFull"),
          el("h3", null, "IRON WILL"),
          el("p", { className: "manifesto" }, t("willSlogan")),
          el("p", null, t("willDetail")),
          role === "coach" ? el("small", null, t("athleteOnly")) : link("/will"),
        ),
      ),
    ),
    el("article", { id: "junior", className: "eco-split android-banner" },
      el("div", { className: "eco-editorial" },
        state("juniorFull"),
        el("h3", null, "IRON JUNIOR"),
        el("p", null, t("juniorDetail")),
        link("/junior"),
      ),
    ),
    el("article", { id: "android", className: "eco-split android-banner android-final" },
      el("div", { className: "eco-editorial" },
        state("androidReady"),
        emblem(icons.android),
        el("h3", null, "IRON FORCE", el("br"), "ANDROID"),
        el("p", null, t("androidDetail")),
        el("p", { className: "android-meta" }, t("androidMeta")),
        el("a", { className: "button primary android-download", href: "https://github.com/cheh2019oleg-cloud/IRON-FORCE-DOWNLOAD/releases/download/v1.0.0/IRON_FORCE_1.0.0.apk", download: "IRON_FORCE_1.0.0.apk" }, t("androidDownload")),
        el("small", { className: "android-sha" }, "SHA-256: 3CE9FB2AD823C83F9D35DA5016EBBD96A9DC8E779365E0515E9438ACB99D501B"),
        el("p", null, t("androidInstall")),
        el("p", null, t("androidSync")),
        el("small", null, t("androidUpdate")),
      ),
      el("div", { className: "android-shots" },
        el("img", { src: base + "android-home.webp", alt: t("androidAlt"), loading: "lazy" }),
        el("img", { src: base + "android-ai.webp", alt: t("androidAiAlt"), loading: "lazy" }),
        el("img", { src: base + "android-coach.webp", alt: t("androidCoachAlt"), loading: "lazy" }),
        el("img", { src: base + "android-room.webp", alt: t("androidRoomAlt"), loading: "lazy" }),
      ),
    ),
    el("article", { id: "social", className: "eco-immersive social-banner" },
      el("img", { src: base + "social.webp", alt: "", loading: "lazy" }),
      el("div", { className: "immersive-content" },
        state("socialFull"),
        emblem(icons.room),
        el("h3", null, "IRON SOCIAL"),
        el("p", null, t("social")),
        el("small", null, t("socialSlogan")),
        link("/social"),
      ),
    ),
    el("div", { className: "eco-baseline" },
      el("section", { id: "pricing" },
        el("h3", null, t("pricing")),
        el("p", null, t("pricingText")),
        state("development"),
      ),
    ),
  );
}
