'use client';

interface QuizOverlayProps {
  questions: Array<{
    questionId: string;
    prompt: string;
    choices: string[];
    correctIndex: number;
  }> | undefined;
  currentQuestionIndex: number;
  phase: string;
  answered: boolean;
  lastQuestionCorrect: boolean | null;
}

export default function QuizOverlay({
  questions,
  currentQuestionIndex,
  phase,
  answered,
  lastQuestionCorrect,
}: QuizOverlayProps) {
  if (phase !== 'PLAYING') return null;
  if (!questions || questions.length === 0) return null;

  const q = questions[currentQuestionIndex];
  if (!q) return null;

  const totalQuestions = questions.length;

  return (
    <div className="absolute inset-0 z-15 flex flex-col items-center justify-center px-6 py-8 bg-gradient-to-b from-blue-900/60 to-purple-900/60">
      {/* Progress header */}
      <div className="text-white/80 text-sm font-semibold mb-4 tracking-wide">
        Soru {currentQuestionIndex + 1}/{totalQuestions}
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-md h-1.5 bg-white/20 rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full transition-all duration-300"
          style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
        />
      </div>

      {/* Question prompt */}
      <div className="text-white text-xl md:text-2xl font-bold text-center mb-8 max-w-lg leading-relaxed drop-shadow-lg">
        {q.prompt}
      </div>

      {/* Answer feedback banner */}
      {answered && lastQuestionCorrect !== null && (
        <div
          className={`text-lg font-bold mb-4 px-4 py-2 rounded-full transition-all duration-300 ${
            lastQuestionCorrect
              ? 'text-green-300 bg-green-500/20'
              : 'text-red-300 bg-red-500/20'
          }`}
        >
          {lastQuestionCorrect ? 'Dogru!  (sonraki soru...)' : 'Yanlis!  (sonraki soru...)'}
        </div>
      )}

      {/* Choice buttons as cards */}
      <div className="w-full max-w-md flex flex-col gap-3">
        {q.choices.map((choice, idx) => {
          const isCorrect = idx === q.correctIndex;
          let buttonClass =
            'w-full py-4 px-6 rounded-xl text-lg font-semibold transition-all duration-200 border-2 text-center ';

          if (answered) {
            if (isCorrect) {
              buttonClass +=
                'bg-green-500/30 border-green-400 text-green-200';
            } else {
              buttonClass +=
                'bg-red-500/20 border-red-400/30 text-red-200/60';
            }
          } else {
            buttonClass +=
              'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/40 active:scale-95';
          }

          return (
            <div key={idx} className={buttonClass}>
              <span className="mr-2 opacity-60">
                {String.fromCharCode(65 + idx)}.
              </span>
              {choice}
            </div>
          );
        })}
      </div>

      <style jsx>{`
        @keyframes quiz-fade-in {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
