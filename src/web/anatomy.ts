import type { ComponentType, createElement, MouseEvent } from "react";

interface AnatomyProps {
  react: { createElement: typeof createElement; useState: typeof import("react").useState; useEffect: typeof import("react").useEffect };
  label: (key: string) => string;
  theme: "dark" | "light";
  locale: string;
}

type ViewMode = "muscles" | "skeleton" | "combined";
type Exercise = "squat" | "pushup" | "bench" | "pullup" | "deadlift" | "lunge" | "curl" | "raise" | "fly";

interface MuscleGroup {
  id: string;
  name: string;
  primary: boolean;
  secondary: boolean;
  stabilizer: boolean;
}

// Muscle data for exercises
const muscleData: Record<Exercise, { primary: string[]; secondary: string[]; stabilizer: string[] }> = {
  squat: { primary: ["quads", "glutes", "hamstrings"], secondary: ["calves", "core"], stabilizer: ["spine", "abs"] },
  pushup: { primary: ["chest", "triceps"], secondary: ["shoulders", "core"], stabilizer: ["spine", "glutes"] },
  bench: { primary: ["chest", "triceps"], secondary: ["shoulders"], stabilizer: ["spine", "core"] },
  pullup: { primary: ["lats", "biceps"], secondary: ["forearms", "core"], stabilizer: ["spine", "glutes"] },
  deadlift: { primary: ["hamstrings", "glutes", "lowerback"], secondary: ["quads", "traps"], stabilizer: ["core", "spine"] },
  lunge: { primary: ["quads", "glutes"], secondary: ["hamstrings", "calves"], stabilizer: ["core", "spine"] },
  curl: { primary: ["biceps"], secondary: ["forearms"], stabilizer: ["shoulders", "core"] },
  raise: { primary: ["deltoids"], secondary: ["traps", "serratus"], stabilizer: ["core"] },
  fly: { primary: ["chest"], secondary: ["shoulders"], stabilizer: ["triceps", "core"] },
};

const muscleNames: Record<string, string[]> = {
  uk: { quads: "Квадрицепси", glutes: "Сідниці", hamstrings: "Задня поверхня стегna", calves: "Литки", core: "Кор", spine: "Хребет", abs: "Прес", chest: "Груди", triceps: "Трицепси", shoulders: "Плечі", lats: "Широчайші", biceps: "Біцепси", forearams: "Передпліччя", lowerback: "Поперек", traps: "Трапеції", deltoids: "Дельти", serratus: "Зубчасті" },
  en: { quads: "Quadriceps", glutes: "Glutes", hamstrings: "Hamstrings", calves: "Calves", core: "Core", spine: "Spine", abs: "Abs", chest: "Chest", triceps: "Triceps", shoulders: "Shoulders", lats: "Latissimus", biceps: "Biceps", forearams: "Forearms", lowerback: "Lower Back", traps: "Trapezius", deltoids: "Deltoids", serratus: "Serratus" },
  ru: { quads: "Квадрицепсы", glutes: "Ягодицы", hamstrings: "Задняя поверхность бедра", calves: "Икры", core: "Кор", spine: "Позвоночник", abs: "Пресс", chest: "Грудь", triceps: "Трицепсы", shoulders: "Плечи", lats: "Широчайшие", biceps: "Бицепсы", forearams: "Предплечья", lowerback: "Поясница", traps: "Трапеции", deltoids: "Дельты", serratus: "Зубчатые" },
  "zh-Hant": { quads: "股四頭肌", glutes: "臀大肌", hamstrings: "膕繩肌", calves: "小腿", core: "核心", spine: "脊椎", abs: "腹肌", chest: "胸肌", triceps: "三頭肌", shoulders: "肩部", lats: "背闊肌", biceps: "二頭肌", forearams: "前臂", lowerback: "下背", traps: "斜方肌", deltoids: "三角肌", serratus: "鋸肌" },
};

const exercises: { id: Exercise; name: string }[] = [
  { id: "squat", name: "Присідання" },
  { id: "pushup", name: "Віджимання" },
  { id: "bench", name: "Жим лежачи" },
  { id: "pullup", name: "Підтягування" },
  { id: "deadlift", name: "Станова тяга" },
  { id: "lunge", name: "Випади" },
  { id: "curl", name: "Згинання рук" },
  { id: "raise", name: "Піднімання рук" },
  { id: "fly", name: "Розведення рук" },
];

function getMuscleColor(muscleId: string, exercise: Exercise): string {
  const data = muscleData[exercise];
  if (data.primary.includes(muscleId)) return "#ff7315";
  if (data.secondary.includes(muscleId)) return "#ffc107";
  if (data.stabilizer.includes(muscleId)) return "#4fc3f7";
  return "#666666";
}

function getMuscleName(muscleId: string, locale: string): string {
  const names = muscleNames[locale] || muscleNames.en;
  return names[muscleId] || muscleId;
}

function createHumanFigure(react: AnatomyProps["react"], selectedMuscle: string | null, exercise: Exercise, viewMode: ViewMode) {
  const { createElement: h } = react;
  const colors = {
    skin: "#c8a27a",
    bone: "#f5f5dc",
    muscle: "#cc3333",
    selected: "#ff7315",
    primary: "#ff7315",
    secondary: "#ffc107",
    stabilizer: "#4fc3f7",
    inactive: "#444444",
  };

  const parts = [
    // Head
    h("div", { key: "head", className: "anatomy-head", style: { background: selectedMuscle === "head" ? colors.selected : colors.skin } }),
    // Neck
    h("div", { key: "neck", className: "anatomy-neck", style: { background: selectedMuscle === "neck" ? colors.selected : colors.skin } }),
    // Chest
    h("div", { key: "chest", className: "anatomy-chest", style: { background: getMuscleColor("chest", exercise) } }),
    // Abs
    h("div", { key: "abs", className: "anatomy-abs", style: { background: getMuscleColor("abs", exercise) } }),
    // Left Arm
    h("div", { key: "l-deltoid", className: "anatomy-deltoid anatomy-deltoid-l", style: { background: getMuscleColor("deltoids", exercise) } }),
    h("div", { key: "l-bicep", className: "anatomy-bicep anatomy-bicep-l", style: { background: getMuscleColor("biceps", exercise) } }),
    h("div", { key: "l-tricep", className: "anatomy-tricep anatomy-tricep-l", style: { background: getMuscleColor("triceps", exercise) } },
    h("div", { key: "l-forearm", className: "anatomy-forearm anatomy-forearm-l", style: { background: selectedMuscle === "forearms" ? colors.selected : colors.skin } }),
    // Right Arm
    h("div", { key: "r-deltoid", className: "anatomy-deltoid anatomy-deltoid-r", style: { background: getMuscleColor("deltoids", exercise) } }),
    h("div", { key: "r-bicep", className: "anatomy-bicep anatomy-bicep-r", style: { background: getMuscleColor("biceps", exercise) } }),
    h("div", { key: "r-tricep", className: "anatomy-tricep anatomy-tricep-r", style: { background: getMuscleColor("triceps", exercise) } },
    h("div", { key: "r-forearm", className: "anatomy-forearm anatomy-forearm-r", style: { background: selectedMuscle === "forearms" ? colors.selected : colors.skin } }),
    // Shoulders (traps)
    h("div", { key: "traps", className: "anatomy-traps", style: { background: getMuscleColor("traps", exercise) } }),
    // Back
    h("div", { key: "lats", className: "anatomy-lats", style: { background: getMuscleColor("lats", exercise) } }),
    h("div", { key: "lowerback", className: "anatomy-lowerback", style: { background: getMuscleColor("lowerback", exercise) } }),
    // Hips
    h("div", { key: "hips", className: "anatomy-hips", style: { background: selectedMuscle === "hips" ? colors.selected : colors.skin } }),
    // Left Leg
    h("div", { key: "l-quad", className: "anatomy-quad anatomy-quad-l", style: { background: getMuscleColor("quads", exercise) } }),
    h("div", { key: "l-ham", className: "anatomy-hamstring anatomy-hamstring-l", style: { background: getMuscleColor("hamstrings", exercise) } }),
    h("div", { key: "l-glute", className: "anatomy-glute anatomy-glute-l", style: { background: getMuscleColor("glutes", exercise) } }),
    h("div", { key: "l-calf", className: "anatomy-calf anatomy-calf-l", style: { background: getMuscleColor("calves", exercise) } }),
    // Right Leg
    h("div", { key: "r-quad", className: "anatomy-quad anatomy-quad-r", style: { background: getMuscleColor("quads", exercise) } }),
    h("div", { key: "r-ham", className: "anatomy-hamstring anatomy-hamstring-r", style: { background: getMuscleColor("hamstrings", exercise) } }),
    h("div", { key: "r-glute", className: "anatomy-glute anatomy-glute-r", style: { background: getMuscleColor("glutes", exercise) } }),
    h("div", { key: "r-calf", className: "anatomy-calf anatomy-calf-r", style: { background: getMuscleColor("calves", exercise) } }),
  ];

  return h("div", { className: `anatomy-figure anatomy-${viewMode}` }, parts);
}

export function IronAnatomy({ react, label, theme, locale }: AnatomyProps) {
  const { createElement: h, useState } = react;
  const [viewMode, setViewMode] = useState<ViewMode>("muscles");
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [exercise, setExercise] = useState<Exercise>("squat");
  const [rotation, setRotation] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const handleMuscleClick = (muscleId: string) => {
    setSelectedMuscle(selectedMuscle === muscleId ? null : muscleId);
  };

  const cycleExercise = () => {
    const currentIndex = exercises.findIndex(e => e.id === exercise);
    const nextIndex = (currentIndex + 1) % exercises.length;
    setExercise(exercises[nextIndex].id);
  };

  return h("div", { className: `iron-anatomy ${theme}` },
    // Header
    h("div", { className: "anatomy-header" },
      h("h2", null, label("anatomy")),
      h("div", { className: "anatomy-controls" },
        // View Mode
        h("div", { className: "view-modes" },
          h("button", { className: viewMode === "muscles" ? "active" : "", onClick: () => setViewMode("muscles") }, label("muscles")),
          h("button", { className: viewMode === "skeleton" ? "active" : "", onClick: () => setViewMode("skeleton") }, label("skeleton")),
          h("button", { className: viewMode === "combined" ? "active" : "", onClick: () => setViewMode("combined") }, label("combined")),
        ),
      ),
    ),

    // Main viewport
    h("div", { className: "anatomy-viewport" },
      h("div", { className: "anatomy-canvas", style: { transform: `rotateY(${rotation}deg)` } },
        createHumanFigure(react, selectedMuscle, exercise, viewMode)
      ),
      // Rotation controls
      h("div", { className: "rotation-controls" },
        h("button", { onClick: () => setRotation(r => r - 45), "aria-label": "Rotate left" }, "◀"),
        h("button", { onClick: () => setRotation(0) }, label("front")),
        h("button", { onClick: () => setRotation(180) }, label("back")),
        h("button", { onClick: () => setRotation(r => r + 45), "aria-label": "Rotate right" }, "▶"),
      ),
    ),

    // Exercise selector
    h("div", { className: "exercise-selector" },
      h("button", { className: "exercise-btn", onClick: cycleExercise }, label("exercise") + ": " + exercises.find(e => e.id === exercise)?.name),
    ),

    // Animation controls
    h("div", { className: "animation-controls" },
      h("button", { onClick: () => setIsPlaying(!isPlaying), className: isPlaying ? "playing" : "" },
        isPlaying ? "⏸" : "▶", " ", label("animate")
      ),
      h("div", { className: "speed-control" },
        h("label", null, label("speed")),
        h("input", { type: "range", min: "0.5", max: "2", step: "0.25", value: speed, onChange: (e: Event) => setSpeed(parseFloat((e.target as HTMLInputElement).value)) }),
        h("span", null, speed + "x"),
      ),
    ),

    // Muscle info panel
    selectedMuscle && h("div", { className: "muscle-info" },
      h("h3", null, getMuscleName(selectedMuscle, locale)),
      h("p", null, label("function") + ": " + label(`function_${selectedMuscle}`)),
    ),

    // Legend
    h("div", { className: "anatomy-legend" },
      h("div", { className: "legend-item" }, h("span", { className: "legend-color primary" }), " ", label("primary")),
      h("div", { className: "legend-item" }, h("span", { className: "legend-color secondary" }), " ", label("secondary")),
      h("div", { className: "legend-item" }, h("span", { className: "legend-color stabilizer" }), " ", label("stabilizer")),
      h("div", { className: "legend-item" }, h("span", { className: "legend-color inactive" }), " ", label("inactive")),
    ),
  );
}