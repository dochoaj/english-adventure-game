// src/games/ReviewGame.tsx
import { useMemo, useState } from "react";
import { useGameStore } from "../store";

type Status = "idle" | "correct" | "wrong";

type ReviewItem = {
  id: string;
  // Usa "____" para la parte a completar
  promptBefore?: string;
  promptAfter?: string;
  correct: string;
  choices: string[]; // incluye la correcta + distractores
  // opcionalmente una nota para el adulto
  note?: string;
};

const ITEMS: ReviewItem[] = [
  {
    id: "farm-driving",
    promptBefore: "He is ",
    promptAfter: " a tractor.",
    correct: "driving",
    choices: ["driving", "planting", "feeding"],
    note: "Verbos de granja",
  },
  {
    id: "boat-size",
    promptBefore: "It’s a ",
    promptAfter: " blue boat.",
    correct: "big",
    choices: ["big", "red", "two"],
    note: "Adjetivo de tamaño/color/número",
  },
  {
    id: "plane-modal",
    promptBefore: "I can ",
    promptAfter: " in a plane.",
    correct: "fly",
    choices: ["fly", "drive", "feed"],
    note: "Modal + verbo",
  },
  {
    id: "clothes-wear",
    promptBefore: "She is wearing ",
    promptAfter: ".",
    correct: "a dress",
    choices: ["a dress", "a bus", "a tractor", "a boat"],
    note: "Ropa vs. transporte",
  },
];

export const ReviewGame = () => {
  const { markAnswer } = useGameStore();

  // estado por ítem
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(ITEMS.map((it) => [it.id, ""])),
  );
  const [status, setStatus] = useState<Record<string, Status>>(() =>
    Object.fromEntries(ITEMS.map((it) => [it.id, "idle"])),
  );
  const [focused, setFocused] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ITEMS.map((it) => [it.id, false])),
  );

  // sonido success solo al acertar
  const ok = useMemo(() => new Audio("/src/assets/correct.mp3"), []);

  const setValue = (id: string, v: string) => {
    setValues((prev) => ({ ...prev, [id]: v }));
    // al escribir, no reproducimos audio ni validamos automáticamente
    if (status[id] === "wrong") {
      // si estaba en wrong, al escribir quitamos el shake visual
      setStatus((s) => ({ ...s, [id]: "idle" }));
    }
  };

  const checkOne = (item: ReviewItem) => {
    const typed = (values[item.id] || "").trim().toLowerCase();
    const correct = item.correct.trim().toLowerCase();
    if (typed === correct) {
      markAsCorrect(item);
    } else {
      markWrong(item.id);
    }
  };

  const markAsCorrect = (item: ReviewItem) => {
    setStatus((s) => ({ ...s, [item.id]: "correct" }));
    markAnswer(`review:${item.id}`, true);
    ok.currentTime = 0;
    ok.play().catch(() => {});
  };

  const markWrong = (id: string) => {
    setStatus((s) => ({ ...s, [id]: "wrong" }));
  };

  const onPickChoice = (item: ReviewItem, choice: string) => {
    if (status[item.id] === "correct") return;
    // setea el valor desde el chip y valida inmediatamente
    setValues((prev) => ({ ...prev, [item.id]: choice }));
    const isRight =
      choice.trim().toLowerCase() === item.correct.trim().toLowerCase();
    if (isRight) markAsCorrect(item);
    else markWrong(item.id);
  };

  const allDone = ITEMS.every((it) => status[it.id] === "correct");

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-2 text-center">🧾 Review Test</h2>
      <p className="text-center text-sm text-gray-600 mb-6">
        Completa cada oración. Toca una sugerencia para rellenar el espacio o
        escribe y presiona <strong>Check</strong>.
      </p>

      <div className="space-y-5">
        {ITEMS.map((it) => {
          const st = status[it.id];
          const val = values[it.id] ?? "";
          const showChoices =
            focused[it.id] || val.length > 0 || st === "wrong";

          return (
            <div
              key={it.id}
              className={`p-4 rounded-xl border bg-white ${
                st === "correct"
                  ? "border-green-500 ring-2 ring-green-300"
                  : st === "wrong"
                    ? "border-red-500 animate-[shake_0.2s_2]"
                    : "border-gray-200"
              }`}
            >
              {/* Oración con hueco */}
              <div className="flex flex-wrap items-center gap-2">
                {it.promptBefore && (
                  <span className="text-lg">{it.promptBefore}</span>
                )}

                <input
                  type="text"
                  value={val}
                  onChange={(e) => setValue(it.id, e.target.value)}
                  onFocus={() => setFocused((f) => ({ ...f, [it.id]: true }))}
                  onBlur={() => setFocused((f) => ({ ...f, [it.id]: false }))}
                  className={`min-w-[8ch] px-2 py-1 border-b-2 text-lg font-semibold focus:outline-none uppercase ${
                    st === "correct"
                      ? "border-green-500 text-green-700"
                      : st === "wrong"
                        ? "border-red-500"
                        : "border-gray-400"
                  }`}
                  placeholder="____"
                  disabled={st === "correct"}
                />

                {it.promptAfter && (
                  <span className="text-lg">{it.promptAfter}</span>
                )}
              </div>

              {/* Chips de sugerencias */}
              {showChoices && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {it.choices.map((c) => {
                    const isActive =
                      c.trim().toLowerCase() === val.trim().toLowerCase();
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onPickChoice(it, c)}
                        className={`px-3 py-1 rounded-full border text-sm ${
                          isActive
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white hover:bg-gray-50 border-gray-300"
                        }`}
                        disabled={st === "correct"}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Acciones */}
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => checkOne(it)}
                  className="px-3 py-1.5 rounded-xl border bg-white hover:bg-gray-50"
                  disabled={st === "correct"}
                >
                  Check
                </button>

                {it.note && (
                  <span className="text-xs text-gray-500 italic">
                    {it.note}
                  </span>
                )}

                {st === "correct" && (
                  <span className="ml-auto text-green-700 font-semibold">
                    ✓ Correct
                  </span>
                )}

                {st === "wrong" && (
                  <span className="ml-auto text-red-600 font-semibold">
                    Try again
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary simple */}
      <div className="mt-6 text-center">
        {allDone ? (
          <p className="text-green-700 font-semibold">
            🎉 Great job! All correct.
          </p>
        ) : (
          <p className="text-gray-600 text-sm">
            Completa todas las oraciones para terminar.
          </p>
        )}
      </div>

      {/* keyframes para shake */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  );
};
