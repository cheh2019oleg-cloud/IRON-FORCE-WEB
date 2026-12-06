import type { ChangeEvent, createElement, useRef } from "react";

interface Props {
  react: { createElement: typeof createElement; useRef: typeof useRef };
  locale: string;
  nameLabel: string;
}

const choices = {
  uk: [
    "Шаблон звички", "Власна назва", "День без тютюну й вейпу", "День без алкоголю",
    "День без азартних ігор", "Дотримано ліміту екранного часу", "Дотримано плану харчування",
    "День без солодких напоїв", "Зроблено перерви для руху", "Дотримано часу сну",
  ],
  en: [
    "Habit template", "Custom name", "Day without smoking or vaping", "Alcohol-free day",
    "Gambling-free day", "Kept to screen-time limit", "Followed my meal plan",
    "Day without sugary drinks", "Took movement breaks", "Kept to bedtime",
  ],
  ru: [
    "Шаблон привычки", "Своё название", "День без табака и вейпа", "День без алкоголя",
    "День без азартных игр", "Соблюдён лимит экранного времени", "Соблюдён план питания",
    "День без сладких напитков", "Сделаны перерывы для движения", "Соблюдено время сна",
  ],
  "zh-Hant": [
    "習慣範本", "自訂名稱", "今天不吸菸或使用電子菸", "今天不喝酒",
    "今天不賭博", "遵守螢幕時間上限", "遵循飲食計畫",
    "今天不喝含糖飲料", "完成活動休息", "按時就寢",
  ],
} as const;

export function HabitName({ react, locale, nameLabel }: Props) {
  const { createElement: el, useRef } = react;
  const input = useRef<HTMLInputElement>(null);
  const [templateLabel, custom, ...templates] = Object.hasOwn(choices, locale)
    ? choices[locale as keyof typeof choices]
    : choices.uk;

  function useTemplate(event: ChangeEvent<HTMLSelectElement>) {
    const field = input.current;
    if (field && event.currentTarget.value) {
      field.value = event.currentTarget.value;
      field.focus();
    }
  }

  return el("div", { className: "functional-fieldset" },
    el("label", null, templateLabel,
      el("select", { onChange: useTemplate, defaultValue: "" },
        el("option", { value: "" }, custom),
        ...templates.map((template) => el("option", { key: template, value: template }, template)),
      ),
    ),
    el("label", null, nameLabel,
      el("input", { ref: input, name: "habit", required: true, maxLength: 70 }),
    ),
  );
}
