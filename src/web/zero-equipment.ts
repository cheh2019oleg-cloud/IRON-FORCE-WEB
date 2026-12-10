import type { ComponentType, createElement, useEffect, useRef, useState } from "react";

type Locale = "uk" | "en" | "ru" | "zh-Hant";

interface ZeroReact {
  createElement: typeof createElement;
  useEffect: typeof useEffect;
  useRef: typeof useRef;
  useState: typeof useState;
}

interface CircuitStep {
  exerciseId: string;
  workSeconds: number;
  restSeconds: number;
}

interface Circuit {
  id: string;
  name: string;
  instructions: string;
  steps: CircuitStep[];
}

interface PendingWorkout {
  id: string;
  operationId: string;
  title: string;
  minutes: number;
  date: string;
  rounds: number;
  reps: Record<string, number>;
}

type Api = (path: string, method: string, body?: object) => Promise<unknown>;

interface Props {
  react: ZeroReact;
  t: (key: string) => string;
  locale: string;
  api: Api;
  accountId: string | null;
  circuits: Circuit[];
  exerciseName: (exerciseId: string) => string;
  roundIcon: ComponentType<{ size: number }>;
}

const copy = {
  voiceOn: ["Голосовий супровід: увімкнено", "Voice guidance: on", "Голосовое сопровождение: включено", "語音導覽：開啟"],
  voiceOff: ["Голосовий супровід: вимкнено", "Voice guidance: off", "Голосовое сопровождение: выключено", "語音導覽：關閉"],
  addRep: ["Додати повторення", "Add repetition", "Добавить повторение", "增加次數"],
  removeRep: ["Прибрати повторення", "Remove repetition", "Убрать повторение", "減少次數"],
  finish: ["Завершити тренування", "Finish workout", "Завершить тренировку", "結束訓練"],
  savedToJournal: ["Тренування збережено в журналі спортсмена.", "Workout saved to the athlete log.", "Тренировка сохранена в журнале спортсмена.", "訓練已儲存到運動員日誌。"],
  loginToSave: ["Увійдіть або зареєструйтесь, щоб зберегти результат у журналі. Після входу тренування збережеться автоматично.", "Sign in or join to save this result to your log. After signing in, the workout will be saved automatically.", "Войдите или зарегистрируйтесь, чтобы сохранить результат в журнале. После входа тренировка сохранится автоматически.", "請登入或註冊以將結果儲存到日誌，登入後將自動儲存本次訓練。"],
  workoutDone: ["Тренування завершено", "Workout complete", "Тренировка завершена", "訓練完成"],
  roundComplete: ["Коло завершено", "Round complete", "Круг завершён", "本輪完成"],
} as const;

const speechLang: Record<string, string> = {
  uk: "uk-UA",
  en: "en-US",
  ru: "ru-RU",
  "zh-Hant": "zh-TW",
};

const pendingKey = "iron-zero-pending";

function text(key: keyof typeof copy, locale: string): string {
  const locales: Locale[] = ["uk", "en", "ru", "zh-Hant"];
  const index = Math.max(0, locales.indexOf(locale as Locale));
  return copy[key][index];
}

function readPending(): PendingWorkout | null {
  try {
    const raw = localStorage.getItem(pendingKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as PendingWorkout;
    if (!value || typeof value.id !== "string" || typeof value.operationId !== "string" || typeof value.title !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

function storePending(value: PendingWorkout | null): void {
  try {
    if (value) localStorage.setItem(pendingKey, JSON.stringify(value));
    else localStorage.removeItem(pendingKey);
  } catch {
    // Storage may be unavailable; the in-memory pending workout still saves in this session.
  }
}

function today(): string {
  return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function ZeroEquipment({ react, t, locale, api, accountId, circuits, exerciseName, roundIcon: RoundIcon }: Props) {
  const { createElement: el, useEffect, useRef, useState } = react;
  const [circuitIndex, setCircuitIndex] = useState(0);
  const circuit = circuits[circuitIndex] ?? circuits[0];
  const [manualRounds, setManualRounds] = useState(0);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  const [nowTick, setNowTick] = useState(0);
  const [repsByExercise, setRepsByExercise] = useState<Record<string, number>>({});
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "login" | "error">("idle");
  const [savedSummary, setSavedSummary] = useState("");
  const [pending, setPending] = useState<PendingWorkout | null>(() => readPending());
  const announcedPhase = useRef<string | undefined>(undefined);
  const savingPendingId = useRef<string | undefined>(undefined);
  const voiceRef = useRef(voiceOn);
  voiceRef.current = voiceOn;

  const running = startedAt !== undefined;
  const elapsedMs = accumulatedMs + (running ? Math.max(0, nowTick - startedAt) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const roundSeconds = circuit.steps.reduce((total, step) => total + step.workSeconds + step.restSeconds, 0);
  const autoRounds = roundSeconds > 0 ? Math.floor(elapsedSeconds / roundSeconds) : 0;
  const rounds = manualRounds + autoRounds;

  let position = roundSeconds > 0 ? elapsedSeconds % roundSeconds : 0;
  let stepIndex = 0;
  let step = circuit.steps[0];
  for (let index = 0; index < circuit.steps.length; index += 1) {
    const candidate = circuit.steps[index];
    const span = candidate.workSeconds + candidate.restSeconds;
    if (position < span || index === circuit.steps.length - 1) {
      step = candidate;
      stepIndex = index;
      break;
    }
    position -= span;
  }
  const working = position < step.workSeconds;
  const remaining = (working ? step.workSeconds : step.workSeconds + step.restSeconds) - position;
  const currentExercise = step.exerciseId;
  const currentReps = repsByExercise[currentExercise] ?? 0;
  const totalReps = Object.values(repsByExercise).reduce((total, value) => total + value, 0);
  const phaseKey = `${circuit.id}:${stepIndex}:${working ? "work" : "rest"}:${autoRounds}`;

  function speak(value: string) {
    try {
      const synth = window.speechSynthesis;
      if (!synth || !voiceRef.current) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = speechLang[locale] ?? "uk-UA";
      utterance.rate = 1;
      synth.speak(utterance);
    } catch {
      // Voice guidance is optional; the visual timer remains authoritative.
    }
  }

  function stopSpeaking() {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // See speak().
    }
  }

  useEffect(() => {
    if (!running || !voiceOn) return;
    if (announcedPhase.current === phaseKey) return;
    announcedPhase.current = phaseKey;
    const phaseText = `${working ? t("workInterval") : t("restInterval")}: ${exerciseName(currentExercise)}`;
    speak(autoRounds > 0 && stepIndex === 0 && working ? `${text("roundComplete", locale)} ${autoRounds + 1}. ${phaseText}` : phaseText);
    // exerciseName and t are stable for a given locale render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseKey, running, voiceOn]);

  useEffect(() => () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // See speak().
    }
  }, []);

  async function savePending(value: PendingWorkout, account: string): Promise<number> {
    await api("sync/push", "POST", {
      entity: "workout",
      id: value.id,
      baseVersion: 0,
      operationId: value.operationId,
      expectedAccountId: account,
      action: "upsert",
      data: { title: value.title, minutes: value.minutes, date: value.date },
    });
    let savedSets = 0;
    for (const [exerciseId, reps] of Object.entries(value.reps)) {
      if (!reps) continue;
      try {
        await api(`workouts/${value.id}/sets`, "POST", { exerciseId, reps, weightGrams: 0 });
        savedSets += 1;
      } catch {
        // Sets are athlete-only diary records; the workout itself is already saved.
      }
    }
    return savedSets;
  }

  function resetWorkout(clearPending: boolean) {
    setManualRounds(0);
    setAccumulatedMs(0);
    setStartedAt(undefined);
    setNowTick(0);
    setRepsByExercise({});
    announcedPhase.current = undefined;
    if (clearPending) {
      setPending(null);
      storePending(null);
    }
  }

  useEffect(() => {
    if (!accountId || !pending || savingPendingId.current === pending.id) return;
    const value = pending;
    savingPendingId.current = value.id;
    setStatus("saving");
    void savePending(value, accountId)
      .then(() => {
        if (savingPendingId.current === value.id) savingPendingId.current = undefined;
        storePending(null);
        setPending(null);
        setSavedSummary(value.title);
        setStatus("saved");
        resetWorkout(false);
      })
      .catch(() => {
        if (savingPendingId.current === value.id) savingPendingId.current = undefined;
        setStatus("error");
      });
    // resetWorkout only touches stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, pending]);

  function changeCircuit(index: number) {
    stopSpeaking();
    setCircuitIndex(index);
    setStatus("idle");
    setSavedSummary("");
    resetWorkout(false);
  }

  function toggleTimer() {
    const now = Date.now();
    if (!running) {
      setNowTick(now);
      setStartedAt(now);
    } else {
      setAccumulatedMs(accumulatedMs + Math.max(0, now - startedAt));
      setStartedAt(undefined);
      stopSpeaking();
    }
  }

  function changeReps(delta: number) {
    setRepsByExercise((previous) => {
      const next = Math.max(0, Math.min(200, (previous[currentExercise] ?? 0) + delta));
      return { ...previous, [currentExercise]: next };
    });
  }

  async function finishWorkout() {
    if (running) {
      setAccumulatedMs(elapsedMs);
      setStartedAt(undefined);
    }
    stopSpeaking();
    speak(text("workoutDone", locale));
    const minutes = Math.max(1, Math.round(elapsedMs / 60000));
    const title = `ZERO EQUIPMENT · ${t(circuit.name)} · ${rounds} ${t("round")} · ${totalReps} ${t("reps")}`.slice(0, 120);
    const date = today();
    const reusable = pending && pending.title === title && pending.minutes === minutes && pending.date === date ? pending : null;
    const value: PendingWorkout = reusable ?? {
      id: crypto.randomUUID(),
      operationId: crypto.randomUUID(),
      title,
      minutes,
      date,
      rounds,
      reps: { ...repsByExercise },
    };
    setPending(value);
    storePending(value);
    if (!accountId) {
      setStatus("login");
      return;
    }
    if (savingPendingId.current === value.id) return;
    savingPendingId.current = value.id;
    setStatus("saving");
    try {
      await savePending(value, accountId);
      savingPendingId.current = undefined;
      storePending(null);
      setPending(null);
      setSavedSummary(title);
      setStatus("saved");
      resetWorkout(false);
    } catch {
      savingPendingId.current = undefined;
      setStatus("error");
    }
  }

  const busy = status === "saving";
  const hasActivity = elapsedMs > 0 || manualRounds > 0 || totalReps > 0;
  const statusText = status === "saving"
    ? t("loading")
    : status === "saved"
      ? `${text("savedToJournal", locale)} ${savedSummary}`
      : status === "login"
        ? text("loginToSave", locale)
        : status === "error"
          ? t("error")
          : "";

  return el("details", { className: "zero-details" },
    el("summary", null, t(circuit.name)),
    el("label", null, t("trainingCircuit"),
      el("select", {
        value: circuitIndex,
        onChange: (event: { currentTarget: HTMLSelectElement }) => changeCircuit(Number(event.currentTarget.value)),
      }, ...circuits.map((item, index) => el("option", { key: item.id, value: index }, t(item.name)))),
    ),
    el("p", null, t(circuit.instructions)),
    el("ol", { className: "functional-list" },
      ...circuit.steps.map((item) => el("li", { key: item.exerciseId },
        exerciseName(item.exerciseId), " · ", item.workSeconds, "/", item.restSeconds, " ", t("seconds"))),
    ),
    el("p", { "aria-live": "polite" },
      el(RoundIcon, { size: 15 }), t("round"), ": ", rounds,
    ),
    el("div", null,
      el("span", { "aria-live": "polite" }, `${working ? t("workInterval") : t("restInterval")} · ${exerciseName(currentExercise)}`),
      " · ",
      el("output", { "aria-live": "off" }, `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`),
    ),
    el("div", null,
      el("span", { "aria-live": "polite" }, `${t("reps")} · ${exerciseName(currentExercise)}: ${currentReps}`),
      " ",
      el("button", { type: "button", className: "eco-link", "aria-label": text("addRep", locale), disabled: currentReps >= 200, onClick: () => changeReps(1) }, "+"),
      " ",
      el("button", { type: "button", className: "eco-link", "aria-label": text("removeRep", locale), disabled: currentReps === 0, onClick: () => changeReps(-1) }, "−"),
    ),
    el("div", null,
      el("button", {
        type: "button", className: "eco-link",
        onClick: toggleTimer,
        children: t(running ? "pause" : "startTimer"),
      }),
      " ",
      el("button", { type: "button", className: "eco-link", onClick: () => setManualRounds(manualRounds + 1) }, t("countRound")),
      " ",
      el("button", {
        type: "button", className: "eco-link",
        disabled: !hasActivity && !running && status === "idle" && !pending,
        onClick: () => {
          stopSpeaking();
          setStatus("idle");
          setSavedSummary("");
          resetWorkout(true);
        },
      }, t("reset")),
      " ",
      el("button", {
        type: "button", className: "eco-link", "aria-pressed": voiceOn,
        onClick: () => {
          const next = !voiceOn;
          setVoiceOn(next);
          voiceRef.current = next;
          if (!next) stopSpeaking();
          else announcedPhase.current = undefined;
        },
      }, text(voiceOn ? "voiceOn" : "voiceOff", locale)),
    ),
    el("div", null,
      el("button", {
        type: "button", className: "button primary", disabled: busy || !hasActivity,
        onClick: () => void finishWorkout(),
      }, text("finish", locale)),
    ),
    statusText && el("p", { role: status === "error" ? "alert" : "status", className: status === "error" ? "error" : undefined }, statusText),
  );
}
