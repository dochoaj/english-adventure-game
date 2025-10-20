import { useGameStore } from "../store";

export const TeacherPanel = () => {
  const { score, answers, step, reset } = useGameStore();
  const total = Object.keys(answers).length;
  const accuracy = total ? Math.round((score / total) * 100) : 0;

  return (
    <div className="fixed bottom-4 right-4 bg-white/90 border shadow-lg rounded-2xl p-4 w-64 text-sm">
      <h3 className="font-bold text-lg mb-1">📊 Teacher Panel</h3>
      <p>Stage: {step + 1}</p>
      <p>Score: {score}</p>
      <p>Accuracy: {accuracy}%</p>
      <hr className="my-2" />
      <div className="max-h-32 overflow-y-auto">
        {Object.entries(answers).map(([k, v]) => (
          <div key={k} className={v ? "text-green-600" : "text-red-600"}>
            {k}: {v ? "✓" : "✗"}
          </div>
        ))}
      </div>
      <button
        onClick={reset}
        className="mt-3 w-full bg-gray-200 hover:bg-gray-300 py-1 rounded-xl"
      >
        Reset
      </button>
    </div>
  );
};
