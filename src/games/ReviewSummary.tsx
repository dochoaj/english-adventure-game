import { useGameStore } from "../store";

export const ReviewSummary = () => {
  const { score, answers, reset } = useGameStore();
  const total = Object.keys(answers).length;

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-4">🎉 Review Summary</h2>
      <p className="text-lg mb-2">
        Your final score: {score} / {total}
      </p>
      <p className="mb-4">Well done! Keep practicing and learning!</p>
      <button
        onClick={reset}
        className="bg-sky-500 text-white px-5 py-2 rounded-xl"
      >
        Play Again
      </button>
    </div>
  );
};
