import { useEffect, useMemo, useRef, useState } from "react";
import { useGameStore } from "../store";

type Shape = "circle" | "square";
type Stage = "WORD_TO_IMAGE" | "IMAGE_TO_WORD" | "IMAGE_TO_INPUT";

type Item = {
  id: string; // "red"
  name: string; // "Red"
  css: string; // tailwind utility for bg color
  hex: string; // for inline style (fallback)
  border?: boolean; // e.g., white needs border
};

const COLORS: Item[] = [
  { id: "red", name: "Red", css: "bg-red-500", hex: "#ef4444" },
  { id: "black", name: "Black", css: "bg-black", hex: "#000000" },
  { id: "yellow", name: "Yellow", css: "bg-yellow-400", hex: "#facc15" },
  { id: "blue", name: "Blue", css: "bg-blue-500", hex: "#3b82f6" },
  { id: "green", name: "Green", css: "bg-green-500", hex: "#22c55e" },
  { id: "brown", name: "Brown", css: "", hex: "#795548" }, // café
  { id: "pink", name: "Pink", css: "bg-pink-400", hex: "#f472b6" },
  { id: "white", name: "White", css: "bg-white", hex: "#ffffff", border: true },
  { id: "orange", name: "Orange", css: "bg-orange-400", hex: "#ffa500" },
  { id: "purple", name: "Purple", css: "bg-purple-400", hex: "#800080" },
];

const shuffle = <T,>(arr: T[]) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ---- Speech helpers ----
const speakNow = (text: string) => {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  u.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
};

// random shape for each card/target
const randomShape = (): Shape => (Math.random() < 0.5 ? "circle" : "square");

export const ColorsGame = () => {
  const { markAnswer } = useGameStore();

  const [stage, setStage] = useState<Stage>("WORD_TO_IMAGE");
  const [cards, setCards] = useState<Item[]>(() => shuffle(COLORS));
  const [target, setTarget] = useState<Item | null>(null);
  const [shapes, setShapes] = useState<Record<string, Shape>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");

  // ahorcado
  const [inputs, setInputs] = useState<string[]>([]);

  // sonido OK
  const ok = useMemo(() => new Audio("/src/assets/correct.mp3"), []);

  // sincronía
  const roundRef = useRef(0);
  const speakTimeoutRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  const clearSpeechAndTimers = () => {
    if (speakTimeoutRef.current) {
      clearTimeout(speakTimeoutRef.current);
      speakTimeoutRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  const randomStage = (): Stage => {
    const modes: Stage[] = ["WORD_TO_IMAGE", "IMAGE_TO_WORD", "IMAGE_TO_INPUT"];
    return modes[Math.floor(Math.random() * modes.length)];
  };

  const scheduleInstruction = (
    roundId: number,
    next: Item,
    nextStage: Stage,
  ) => {
    speakTimeoutRef.current = window.setTimeout(() => {
      if (roundRef.current !== roundId) return;
      if (nextStage === "WORD_TO_IMAGE")
        speakNow(`Find the color ${next.name}.`);
      else if (nextStage === "IMAGE_TO_WORD") speakNow(`What color is this?`);
      else speakNow(`Type the color for this.`);
    }, 500);
  };

  const newRound = (nextStage: Stage = stage) => {
    clearSpeechAndTimers();

    const shuffled = shuffle(COLORS);
    const next = shuffled[Math.floor(Math.random() * shuffled.length)];
    const roundId = roundRef.current + 1;
    roundRef.current = roundId;

    // asignar forma aleatoria por tarjeta (y para el target)
    const newShapes: Record<string, Shape> = {};
    shuffled.forEach((c) => (newShapes[c.id] = randomShape()));
    // asegurar que target también tiene forma definida
    newShapes[next.id] = newShapes[next.id] || randomShape();

    setCards(shuffled);
    setTarget(next);
    setShapes(newShapes);
    setSelectedId(null);
    setStatus("idle");
    setStage(nextStage);
    setInputs(Array(next.name.length).fill(""));

    scheduleInstruction(roundId, next, nextStage);
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    newRound("WORD_TO_IMAGE");
    return () => clearSpeechAndTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --------- handlers ----------
  const handleCorrect = () => {
    if (!target) return;
    setStatus("correct");
    markAnswer(`colors:${target.id}`, true);
    ok.currentTime = 0;
    ok.play().catch(() => {});
    speakNow(target.name);
    const next = randomStage();
    window.setTimeout(() => newRound(next), 1000);
  };

  // Modo 1: palabra → figura
  const onPickCard = (item: Item) => {
    if (!target) return;
    setSelectedId(item.id);
    if (item.id === target.id) handleCorrect();
    else setStatus("wrong");
  };

  // Modo 2: figura → palabra
  const onPickWord = (word: string) => {
    if (!target) return;
    setSelectedId(word);
    if (word === target.name) handleCorrect();
    else setStatus("wrong");
  };

  // Ahorcado: solo letras, mayúsculas, permite borrar, foco avanza al escribir
  const onInputChange = (value: string, index: number) => {
    if (!target) return;
    const newInputs = [...inputs];

    if (value === "") {
      newInputs[index] = "";
      setInputs(newInputs);
      return;
    }

    const letter = value.slice(-1).toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;

    newInputs[index] = letter;
    setInputs(newInputs);

    const nextInput = document.querySelector<HTMLInputElement>(
      `input[data-index="${index + 1}"]`,
    );
    if (nextInput) nextInput.focus();
  };

  const onSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const guess = inputs.join("").toLowerCase();
    if (guess === target.name.toLowerCase()) handleCorrect();
    else onFailInput();
  };

  const onFailInput = () => {
    setStatus("wrong");
    if (!target) return;

    speakNow(`It’s ${target.name}.`);

    const word = target.name.toUpperCase();
    const reveal = [...inputs];
    const unrevealed = word
      .split("")
      .map((c, i) => (reveal[i].toUpperCase() === c ? null : i))
      .filter((i) => i !== null) as number[];

    if (unrevealed.length > 0) {
      const ri = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      reveal[ri] = word[ri];
    }

    setTimeout(() => {
      setInputs(reveal.map((c, i) => (word[i] === c ? c : "")));
      setStatus("idle");
    }, 1000);
  };

  // --------- UI helpers ----------
  const ShapeBlock = ({ item, size = 96 }: { item: Item; size?: number }) => {
    const shape: Shape = shapes[item.id] || "square";
    const radius = shape === "circle" ? "9999px" : "12px";
    const borderClass = item.border ? "border border-gray-300" : "";
    // para brown, usamos inline style porque no hay clase tailwind por defecto
    const bgStyle = item.css ? undefined : { backgroundColor: item.hex };

    return (
      <div
        className={`${item.css || ""} ${borderClass}`}
        style={{
          ...bgStyle,
          width: size,
          height: size,
          borderRadius: radius,
        }}
      />
    );
  };

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-2">🎨 Colors</h2>
      <p className="mb-3">
        {stage === "WORD_TO_IMAGE"
          ? "Select the shape that matches the color word."
          : stage === "IMAGE_TO_WORD"
            ? "Select the word that matches the color."
            : "Type the color word."}
      </p>

      {/* Indicador/target */}
      {stage === "WORD_TO_IMAGE" ? (
        <div
          className={`inline-block px-4 py-2 rounded-xl border mb-5 text-lg font-semibold
            ${status === "correct" ? "bg-green-100 border-green-400 text-green-700" : ""}
            ${status === "wrong" ? "bg-red-100 border-red-400 text-red-700" : ""}
          `}
        >
          Find: <span className="underline">{target?.name ?? "..."}</span>
        </div>
      ) : (
        <div className="mb-5 flex items-center justify-center">
          {target && (
            <div
              className={`p-4 rounded-xl border bg-white inline-flex ${
                status === "correct"
                  ? "ring-4 ring-green-400 border-green-500"
                  : status === "wrong"
                    ? "ring-4 ring-red-400 border-red-500"
                    : ""
              }`}
            >
              <ShapeBlock item={target} size={112} />
            </div>
          )}
        </div>
      )}

      {/* Modo 1: palabra → figura */}
      {stage === "WORD_TO_IMAGE" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
          {cards.map((c) => {
            const isSelected = selectedId === c.id;
            const isCorrect =
              target && c.id === target.id && status === "correct";
            const isWrong = isSelected && status === "wrong";
            return (
              <button
                key={c.id}
                onClick={() => onPickCard(c)}
                className={`p-4 border rounded-xl bg-white transition hover:bg-gray-50 flex flex-col items-center
                  ${isCorrect ? "ring-4 ring-green-400 border-green-500" : ""}
                  ${isWrong ? "ring-4 ring-red-400 border-red-500 animate-[shake_0.2s_2]" : ""}
                `}
              >
                <ShapeBlock item={c} />
                <p className="mt-2 font-semibold">{c.name}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Modo 2: figura → palabra */}
      {stage === "IMAGE_TO_WORD" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
          {cards.map((c) => {
            const isSelected = selectedId === c.name;
            const isCorrect =
              target && c.name === target.name && status === "correct";
            const isWrong = isSelected && status === "wrong";
            return (
              <button
                key={c.id}
                onClick={() => onPickWord(c.name)}
                className={`px-3 py-2 rounded-xl border text-base font-semibold
                  hover:bg-gray-50
                  ${isCorrect ? "ring-4 ring-green-400 border-green-500" : ""}
                  ${isWrong ? "ring-4 ring-red-400 border-red-500 animate-[shake_0.2s_2]" : ""}
                `}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Modo 3: ahorcado */}
      {stage === "IMAGE_TO_INPUT" && (
        <form
          onSubmit={onSubmitInput}
          className="mt-4 flex flex-col items-center"
        >
          <div className="flex gap-2 justify-center">
            {inputs.map((char, i) => (
              <input
                key={i}
                data-index={i}
                type="text"
                inputMode="text"
                pattern="[A-Za-z]"
                autoComplete="off"
                value={char}
                onChange={(e) => onInputChange(e.target.value, i)}
                maxLength={1}
                className={`w-10 text-center text-xl font-bold border-b-2 focus:outline-none uppercase ${
                  status === "wrong"
                    ? "border-red-400 animate-[shake_0.2s_2]"
                    : "border-gray-400"
                } ${
                  char !== "" && target?.name[i].toUpperCase() === char
                    ? "text-green-600"
                    : ""
                }`}
              />
            ))}
          </div>
          <button
            type="submit"
            className="mt-4 px-4 py-2 rounded-xl border bg-white hover:bg-gray-50"
          >
            Check
          </button>
        </form>
      )}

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
