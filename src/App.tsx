import { motion } from "framer-motion";
import { useGameStore } from "./store";
import { StartScreen } from "./games/StartScreen";
import { ClothesGame } from "./games/ClothesGame";
import { FarmGame } from "./games/FarmGame";
import { TransportGame } from "./games/TransportGame";
import { ReviewGame } from "./games/ReviewGame";
import { FreePractice } from "./games/FreePractice";
import { ReviewSummary } from "./games/ReviewSummary";
import { TeacherPanel } from "./components/TeacherPanel";
import { ColorsGame } from "./games/ColorsGame";

export default function App() {
  const { step, next } = useGameStore();
  const stages = [
    <StartScreen key="start" />,
    <ClothesGame key="clothes" />,
    <ColorsGame key="colors" />,
    <FarmGame key="farm" />,
    <TransportGame key="transport" />,
    <ReviewGame key="review" />,
    <FreePractice key="free" />,
    <ReviewSummary key="summary" />,
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 border-8 border-primary/30 rounded-3xl">
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-2xl"
      >
        {stages[step] || <StartScreen />}
        {step < stages.length - 1 && step > 0 && (
          <button
            onClick={next}
            className="mt-6 bg-sky-500 text-white px-4 py-2 rounded-xl float-right"
          >
            Next
          </button>
        )}
      </motion.div>
      <TeacherPanel />
    </div>
  );
}
