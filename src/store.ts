import { create } from "zustand";
import { persist } from "zustand/middleware";

interface GameState {
  step: number;
  score: number;
  answers: Record<string, boolean>;
  next: () => void;
  reset: () => void;
  markAnswer: (id: string, correct: boolean) => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      step: 0,
      score: 0,
      answers: {},
      next: () => set((s) => ({ step: s.step + 1 })),
      reset: () => set({ step: 0, score: 0, answers: {} }),
      markAnswer: (id, correct) =>
        set((s) => ({
          answers: { ...s.answers, [id]: correct },
          score: correct ? s.score + 1 : s.score,
        })),
    }),
    { name: "english-adventure-game" },
  ),
);
