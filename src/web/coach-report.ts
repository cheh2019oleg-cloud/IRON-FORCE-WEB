import type { createElement, useState } from "react";

interface Guidance {
  mode: "coach";
  engine: "model" | "rules";
  focus?: "sessions" | "minutes" | "consistency";
  report: {
    sessions: number;
    minutes: number;
    recentSessions: number;
    previousSessions: number;
  };
}

interface Props {
  react: { createElement: typeof createElement; useState: typeof useState };
  assignment: string;
  locale: string;
  api: (path: string, method: "POST", input: object) => Promise<Guidance>;
  t: (key: string) => string;
}

const copy = {
  uk: ["Звіт IRON AI", "Звіт доступний за чинною згодою спортсмена."],
  en: ["IRON AI report", "The report requires the athlete’s active consent."],
  ru: ["Отчёт IRON AI", "Отчёт доступен при действующем согласии спортсмена."],
  "zh-Hant": ["IRON AI 報告", "查看報告需要運動員目前有效的同意。"],
} as const;

export function CoachReport({ react, assignment, locale, api, t }: Props) {
  const { createElement: el, useState } = react;
  const [result, setResult] = useState<Guidance>();
  const [status, setStatus] = useState<"idle" | "loading" | "unavailable">("idle");
  const strings = Object.hasOwn(copy, locale) ? copy[locale as keyof typeof copy] : copy.uk;

  async function load() {
    setResult(undefined);
    setStatus("loading");
    try {
      const guidance = await api("training/guidance", "POST", { assignment, locale, model: true });
      if (guidance.mode !== "coach") throw new Error("Invalid report");
      setResult(guidance);
      setStatus("idle");
    } catch {
      setStatus("unavailable");
    }
  }

  function metric(key: string, value: number, highlighted: boolean) {
    return el(highlighted ? "strong" : "span", null, t(key), " ", value);
  }

  return el("div", null,
    el("button", { type: "button", className: "button secondary", disabled: status === "loading", onClick: load }, strings[0]),
    status === "loading" && el("p", { role: "status" }, t("loading")),
    status === "unavailable" && el("p", { role: "alert" }, strings[1], " ", t("error")),
    result && el("div", { role: "status" },
      el("p", null, t(result.engine === "model" ? "modelResult" : "rulesResult")),
      el("p", null, metric("sessions", result.report.sessions, result.focus === "sessions"), " · ",
        metric("minutes", result.report.minutes, result.focus === "minutes")),
      el("p", null, metric("trainingFortnight", result.report.recentSessions, result.focus === "consistency"), " · ",
        metric("previousFortnight", result.report.previousSessions, result.focus === "consistency")),
    ),
  );
}
