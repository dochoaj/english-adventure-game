// src/games/FreePractice.tsx
import { useEffect, useMemo, useRef, useState } from "react";

// ---- ASSETS (ajusta extensiones .png/.svg según tus archivos) ----
// Clothes
import dress from "../assets/clothes/dress.png";
import shirt from "../assets/clothes/shirt.png";
import trousers from "../assets/clothes/trousers.png";
import hat from "../assets/clothes/hat.png";
import shoes from "../assets/clothes/shoes.png";
import skirt from "../assets/clothes/skirt.png";
import glasses from "../assets/clothes/glasses.png";
import jacket from "../assets/clothes/jacket.png";

// Farm
import planting from "../assets/farm/planting.png";
import picking from "../assets/farm/picking.png";
import driving from "../assets/farm/driving.png";

// Transport
import plane from "../assets/transport/plane.png";
import bus from "../assets/transport/bus.png";
import boat from "../assets/transport/boat.png";

type Item = {
  id: string;
  name: string;
  img: string;
  group: "clothes" | "farm" | "transport";
};
type Stage = "WORD_TO_IMAGE" | "IMAGE_TO_WORD" | "IMAGE_TO_INPUT";

const CLOTHES: Item[] = [
  { id: "dress", name: "Dress", img: dress, group: "clothes" },
  { id: "shirt", name: "Shirt", img: shirt, group: "clothes" },
  { id: "trousers", name: "Trousers", img: trousers, group: "clothes" },
  { id: "hat", name: "Hat", img: hat, group: "clothes" },
  { id: "shoes", name: "Shoes", img: shoes, group: "clothes" },
  { id: "skirt", name: "Skirt", img: skirt, group: "clothes" },
  { id: "glasses", name: "Glasses", img: glasses, group: "clothes" },
  { id: "jacket", name: "Jacket", img: jacket, group: "clothes" },
];

const FARM: Item[] = [
  { id: "planting", name: "Planting", img: planting, group: "farm" },
  { id: "picking", name: "Picking", img: picking, group: "farm" },
  { id: "driving", name: "Driving", img: driving, group: "farm" },
];

const TRANSPORT: Item[] = [
  { id: "plane", name: "Plane", img: plane, group: "transport" },
  { id: "bus", name: "Bus", img: bus, group: "transport" },
  { id: "boat", name: "Boat", img: boat, group: "transport" },
];

const ALL: Item[] = [...CLOTHES, ...FARM, ...TRANSPORT];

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

export const FreePractice = () => {
  // estado base
  const [stage, setStage] = useState<Stage>("WORD_TO_IMAGE");
  const [pool, setPool] = useState<Item[]>(() => shuffle(ALL));
  const [cards, setCards] = useState<Item[]>([]);
  const [target, setTarget] = useState<Item | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");

  // ahorcado
  const [inputs, setInputs] = useState<string[]>([]);

  // sonido OK
  const ok = useMemo(() => new Audio("/src/assets/correct.mp3"), []);

  // sincronía / race-safety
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
      if (nextStage === "WORD_TO_IMAGE") speakNow(`Find the ${next.name}!`);
      else if (nextStage === "IMAGE_TO_WORD") speakNow(`What is this?`);
      else speakNow(`Type the word for this`);
    }, 500);
  };

  const newRound = (nextStage: Stage = stage) => {
    clearSpeechAndTimers();

    // si el pool se “gasta”, lo rearmamos para práctica infinita
    const source = pool.length ? pool : shuffle(ALL);
    const shuffled = shuffle(source);
    const next = shuffled[0];
    const rest = shuffled.slice(1);

    // Para el grid: mezcla con distractores del conjunto completo
    const distractors = shuffle(ALL.filter((i) => i.id !== next.id)).slice(
      0,
      5,
    );
    const newCards = shuffle([next, ...distractors]);

    const roundId = roundRef.current + 1;
    roundRef.current = roundId;

    setPool(rest);
    setCards(newCards);
    setTarget(next);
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

  // --------- handlers comunes ----------
  const handleCorrect = () => {
    if (!target) return;
    setStatus("correct");
    ok.currentTime = 0;
    ok.play().catch(() => {});
    speakNow(target.name);
    const next = randomStage();
    window.setTimeout(() => newRound(next), 1000);
  };

  const handlePickCard = (item: Item) => {
    if (!target) return;
    setSelectedId(item.id);
    if (item.id === target.id) handleCorrect();
    else setStatus("wrong");
  };

  const handlePickWord = (word: string) => {
    if (!target) return;
    setSelectedId(word);
    if (word === target.name) handleCorrect();
    else setStatus("wrong");
  };

  // ---- Ahorcado: solo letras, mayúsculas, permite borrar, foco avanza al escribir ----
  const handleInputChange = (value: string, index: number) => {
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

  const handleFailInput = () => {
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
      const randomIndex =
        unrevealed[Math.floor(Math.random() * unrevealed.length)];
      reveal[randomIndex] = word[randomIndex];
    }

    setTimeout(() => {
      setInputs(reveal.map((c, i) => (word[i] === c ? c : "")));
      setStatus("idle");
    }, 1000);
  };

  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const guess = inputs.join("").toLowerCase();
    if (guess === target.name.toLowerCase()) handleCorrect();
    else handleFailInput();
  };

  // ---- UI ----
  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-2">🎮 Free Practice</h2>
      <p className="mb-3">
        {stage === "WORD_TO_IMAGE"
          ? "Select the picture that matches the word."
          : stage === "IMAGE_TO_WORD"
            ? "Select the word that matches the picture."
            : "Type the word that matches the picture."}
      </p>

      {/* Indicador / Target visual */}
      {stage === "WORD_TO_IMAGE" ? (
        <div
          className={`inline-block px-4 py-2 rounded-xl border mb-5 text-lg font-semibold
            ${status === "correct" ? "bg-green-100 border-green-400 text-green-700" : ""}
            ${status === "wrong" ? "bg-red-100 border-red-400 text-red-700" : ""}
          `}
        >
          Find: <span className="underline">{target?.name ?? "..."}</span>
          {target && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-gray-100 border">
              {target.group}
            </span>
          )}
        </div>
      ) : (
        <div className="mb-5 flex items-center justify-center">
          {target && (
            <img
              src={target.img}
              alt={target.name}
              className={`w-40 h-40 object-contain select-none rounded-xl border ${
                status === "correct"
                  ? "ring-4 ring-green-400 border-green-500"
                  : status === "wrong"
                    ? "ring-4 ring-red-400 border-red-500"
                    : ""
              }`}
              draggable={false}
            />
          )}
        </div>
      )}

      {/* Modo 1: palabra → imagen */}
      {stage === "WORD_TO_IMAGE" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-2">
          {cards.map((c) => {
            const isSelected = selectedId === c.id;
            const isCorrect =
              target && c.id === target.id && status === "correct";
            const isWrong = isSelected && status === "wrong";
            return (
              <button
                key={c.id}
                onClick={() => handlePickCard(c)}
                className={`p-3 border rounded-xl bg-white transition hover:bg-sky-50
                  ${isCorrect ? "ring-4 ring-green-400 border-green-500" : ""}
                  ${isWrong ? "ring-4 ring-red-400 border-red-500 animate-[shake_0.2s_2]" : ""}
                `}
              >
                <img
                  src={c.img}
                  alt={c.name}
                  className="w-full h-32 object-contain select-none"
                  draggable={false}
                />
                <p className="mt-2 font-semibold">{c.name}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Modo 2: imagen → palabra */}
      {stage === "IMAGE_TO_WORD" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg mx-auto">
          {cards.map((c) => {
            const isSelected = selectedId === c.name;
            const isCorrect =
              target && c.name === target.name && status === "correct";
            const isWrong = isSelected && status === "wrong";
            return (
              <button
                key={c.id}
                onClick={() => handlePickWord(c.name)}
                className={`px-3 py-2 rounded-xl border text-base font-semibold
                  hover:bg-sky-50
                  ${isCorrect ? "ring-4 ring-green-400 border-green-500" : ""}
                  ${isWrong ? "ring-4 ring-red-400 border-red-500 animate-[shake_0.2s_2]" : ""}
                `}
              >
                {c.name}
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-gray-100 border">
                  {c.group}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Modo 3: ahorcado */}
      {stage === "IMAGE_TO_INPUT" && (
        <form
          onSubmit={handleSubmitInput}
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
                onChange={(e) => handleInputChange(e.target.value, i)}
                maxLength={1}
                className={`w-10 text-center text-xl font-bold border-b-2 focus:outline-none uppercase ${
                  status === "wrong"
                    ? "border-red-400 animate-[shake_0.2s_2]"
                    : "border-gray-400"
                } ${
                  char !== "" && target && target.name[i].toUpperCase() === char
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

      {/* Skip opcional */}
      <div className="mt-6">
        <button
          onClick={() => newRound(randomStage())}
          className="px-4 py-2 rounded-xl border bg-white hover:bg-gray-50"
        >
          Next Round
        </button>
      </div>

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
