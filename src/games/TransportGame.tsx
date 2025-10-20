import { useEffect, useMemo, useRef, useState } from "react";
import { useGameStore } from "../store";

import plane from "../assets/transport/plane.png";
import bus from "../assets/transport/bus.png";
import boat from "../assets/transport/boat.png";
import baloon from "../assets/transport/baloon.png";
import car from "../assets/transport/car.png";
import helicopter from "../assets/transport/helicopter.png";
import sailboat from "../assets/transport/sailboat.png";
import ship from "../assets/transport/ship.png";
import submarine from "../assets/transport/submarine.png";

type Item = { id: string; name: string; img: string };
type Stage = "WORD_TO_IMAGE" | "IMAGE_TO_WORD" | "IMAGE_TO_INPUT";

const ALL_VEHICLES: Item[] = [
  { id: "plane", name: "Plane", img: plane },
  { id: "bus", name: "Bus", img: bus },
  { id: "boat", name: "Boat", img: boat },
  { id: "baloon", name: "Air Baloon", img: baloon },
  { id: "car", name: "Car", img: car },
  { id: "helicopter", name: "Helicopter", img: helicopter },
  { id: "sailboat", name: "Sailboat", img: sailboat },
  { id: "ship", name: "Ship", img: ship },
  { id: "submarine", name: "Submarine", img: submarine },
];

const shuffle = <T,>(arr: T[]) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Speech
const speakNow = (text: string) => {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  u.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
};

export const TransportGame = () => {
  const { markAnswer } = useGameStore();

  const [stage, setStage] = useState<Stage>("WORD_TO_IMAGE");
  const [cards, setCards] = useState<Item[]>(() => shuffle(ALL_VEHICLES));
  const [target, setTarget] = useState<Item | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [inputs, setInputs] = useState<string[]>([]);

  const ok = useMemo(() => new Audio("/src/assets/correct.mp3"), []);

  const roundRef = useRef(0);
  const speakTimeoutRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  const randomStage = (): Stage => {
    const modes: Stage[] = ["WORD_TO_IMAGE", "IMAGE_TO_WORD", "IMAGE_TO_INPUT"];
    return modes[Math.floor(Math.random() * modes.length)];
  };

  const clearSpeechAndTimers = () => {
    if (speakTimeoutRef.current) {
      clearTimeout(speakTimeoutRef.current);
      speakTimeoutRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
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
    const shuffled = shuffle(ALL_VEHICLES);
    const next = shuffled[Math.floor(Math.random() * shuffled.length)];
    const roundId = roundRef.current + 1;
    roundRef.current = roundId;

    setCards(shuffled);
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
  }, []);

  const handleCorrect = (key: string) => {
    if (!target) return;
    setStatus("correct");
    markAnswer(`transport:${key}`, true);
    ok.currentTime = 0;
    ok.play().catch(() => {});
    speakNow(target.name);
    const next = randomStage();
    window.setTimeout(() => newRound(next), 1000);
  };

  const handlePick = (picked: Item) => {
    if (!target) return;
    setSelectedId(picked.id);
    if (picked.id === target.id) handleCorrect(target.id);
    else setStatus("wrong");
  };

  const handlePickWord = (word: string) => {
    if (!target) return;
    setSelectedId(word);
    if (word === target.name) handleCorrect(target.id);
    else setStatus("wrong");
  };

  // Input: solo letras, mayúsculas, foco al escribir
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

  const handleFail = () => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const guess = inputs.join("").toLowerCase();
    if (guess === target.name.toLowerCase()) handleCorrect(target.id);
    else handleFail();
  };

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-2">✈️ Transport</h2>
      <p className="mb-3">
        {stage === "WORD_TO_IMAGE"
          ? "Select the picture that matches the word."
          : stage === "IMAGE_TO_WORD"
            ? "Select the word that matches the picture."
            : "Type the word that matches the picture."}
      </p>

      {stage !== "WORD_TO_IMAGE" && target && (
        <div className="mb-5 flex items-center justify-center">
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
        </div>
      )}

      {stage === "WORD_TO_IMAGE" && (
        <>
          <div
            className={`inline-block px-4 py-2 rounded-xl border mb-5 text-lg font-semibold
              ${status === "correct" ? "bg-green-100 border-green-400 text-green-700" : ""}
              ${status === "wrong" ? "bg-red-100 border-red-400 text-red-700" : ""}
            `}
          >
            Find: <span className="underline">{target?.name ?? "..."}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
            {cards.map((c) => {
              const isSelected = selectedId === c.id;
              const isCorrect =
                target && c.id === target.id && status === "correct";
              const isWrong = isSelected && status === "wrong";
              return (
                <button
                  key={c.id}
                  onClick={() => handlePick(c)}
                  className={`p-3 border rounded-xl bg-white transition hover:bg-blue-50
                    ${isCorrect ? "ring-4 ring-green-400 border-green-500" : ""}
                    ${isWrong ? "ring-4 ring-red-400 border-red-500 animate-[shake_0.2s_2]" : ""}
                  `}
                >
                  <img
                    src={c.img}
                    alt={c.name}
                    className="w-full h-40 object-contain"
                  />
                  <p className="mt-2 font-semibold">{c.name}</p>
                </button>
              );
            })}
          </div>
        </>
      )}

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
                  hover:bg-blue-50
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

      {stage === "IMAGE_TO_INPUT" && (
        <form
          onSubmit={handleSubmit}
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
