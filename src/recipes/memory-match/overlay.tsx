'use client';

interface MemoryMatchOverlayProps {
  pairs: any[] | undefined;
  cards: any[] | undefined;
  currentIndex: number;
  flipped: boolean;
  matched: number;
  totalCards: number;
  mode: string;
  phase: string;
}

export default function MemoryMatchOverlay({
  pairs,
  cards,
  currentIndex,
  flipped,
  matched,
  totalCards,
  mode,
  phase,
}: MemoryMatchOverlayProps) {
  if (phase !== 'PLAYING') return null;

  // ==================== FLASHCARD MODE ====================
  if (mode === 'FLASHCARD') {
    const card = cards?.[currentIndex];
    if (!card) {
      return (
        <div className="absolute inset-0 z-15 flex items-center justify-center">
          <div className="text-white/40 text-lg">Kart bulunamadı</div>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 z-15 flex flex-col items-center justify-center p-8">
        {/* Progress bar */}
        <div className="w-full max-w-md mb-6">
          <div className="flex justify-between text-white/50 text-xs mb-1">
            <span>
              Kart {currentIndex + 1} / {totalCards}
            </span>
            <span>Tamamlanan: {matched}</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-400 rounded-full transition-all duration-500"
              style={{
                width: `${totalCards > 0 ? ((currentIndex + (flipped ? 0.5 : 0)) / totalCards) * 100 : 0}%`,
              }}
            />
          </div>
        </div>

        {/* Card */}
        <div
          className="relative w-full max-w-md aspect-[3/4] cursor-pointer select-none"
          style={{ perspective: '1000px' }}
        >
          <div
            className={`absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-8 transition-all duration-500 ${
              flipped
                ? 'bg-gradient-to-br from-indigo-700 to-purple-800 border-2 border-indigo-400 shadow-xl shadow-indigo-500/20'
                : 'bg-gradient-to-br from-white/10 to-white/5 border-2 border-white/20 shadow-lg'
            }`}
          >
            {/* Label */}
            <div className="absolute top-4 left-4">
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                  flipped
                    ? 'bg-indigo-500/40 text-indigo-200'
                    : 'bg-white/10 text-white/50'
                }`}
              >
                {flipped ? 'Cevap' : 'Soru'}
              </span>
            </div>

            {/* Content */}
            <div className="text-center">
              <div className="text-4xl font-bold text-white drop-shadow-lg mb-4 leading-relaxed">
                {flipped ? card.backText : card.frontText}
              </div>
              <div className="text-white/40 text-sm">
                {flipped
                  ? 'Bir sonraki karta geçiliyor...'
                  : 'Çevirmek için bekle veya dokun'}
              </div>
            </div>

            {/* Decorative corner accents */}
            <div
              className={`absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 rounded-tr ${
                flipped ? 'border-indigo-400' : 'border-white/20'
              }`}
            />
            <div
              className={`absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 rounded-bl ${
                flipped ? 'border-indigo-400' : 'border-white/20'
              }`}
            />
          </div>
        </div>
      </div>
    );
  }

  // ==================== MEMORY_MATCH / MATCH_PAIRS MODE ====================
  const pairList = pairs || [];
  if (pairList.length === 0) {
    return (
      <div className="absolute inset-0 z-15 flex items-center justify-center">
        <div className="text-white/40 text-lg">Eşleştirilecek çift bulunamadı</div>
      </div>
    );
  }

  const gridCols =
    pairList.length <= 4 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className="absolute inset-0 z-15 flex flex-col p-6">
      {/* Header */}
      <div className="text-center mb-5">
        <div className="flex justify-center gap-6 text-sm">
          <span className="text-white/50">
            Eşleşen:{' '}
            <span className="text-indigo-300 font-bold">{matched}</span>
          </span>
          <span className="text-white/50">
            Toplam:{' '}
            <span className="text-white font-bold">{totalCards}</span>
          </span>
        </div>
      </div>

      {/* Grid */}
      <div
        className={`grid ${gridCols} gap-3 flex-1 content-center max-w-lg mx-auto w-full`}
      >
        {pairList.map((pair: any, idx: number) => {
          const isActive = idx === currentIndex;
          const showContent = flipped && isActive;

          return (
            <div
              key={pair.pairId || idx}
              className={`rounded-xl flex flex-col items-center justify-center p-4 transition-all duration-500 min-h-[110px] ${
                showContent
                  ? 'bg-gradient-to-br from-indigo-700 to-purple-800 border-2 border-indigo-400 scale-105 shadow-lg shadow-indigo-500/20'
                  : isActive
                    ? 'bg-white/20 border-2 border-white/50'
                    : 'bg-white/[0.04] border border-white/[0.08]'
              }`}
            >
              {showContent ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-white text-lg font-bold">
                    {pair.left?.text}
                  </span>
                  <span className="text-indigo-300 text-sm font-medium">&#8596;</span>
                  <span className="text-white text-lg font-bold">
                    {pair.right?.text}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`text-2xl ${isActive ? 'text-white/60' : 'text-white/20'}`}
                  >
                    ?
                  </span>
                  <span className="text-white/20 text-xs">Çift {idx + 1}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
