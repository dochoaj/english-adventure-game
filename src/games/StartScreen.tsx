import { motion } from "framer-motion";
import { useGameStore } from "../store";
import teacher from "../assets/teacher.png";

export const StartScreen = () => {
  const { next } = useGameStore();

  return (
    <div className="flex flex-col items-center text-center">
      <motion.img
        src={teacher}
        alt="teacher"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-48 mb-4"
      />
      <motion.h1
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-3xl font-bold mb-4 text-sky-600"
      >
        English Adventure Game
      </motion.h1>
      <div className="flex gap-4">
        <button
          onClick={next}
          className="bg-sky-500 text-white px-5 py-2 rounded-xl"
        >
          Start Game
        </button>
        <button
          onClick={() => (location.href = "#free")}
          className="bg-green-400 text-white px-5 py-2 rounded-xl"
        >
          Free Practice
        </button>
      </div>
    </div>
  );
};
