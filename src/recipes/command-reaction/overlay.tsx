'use client';

interface CommandReactionOverlayProps {
  commands: Array<{ prompt: string; expectedMotion: string; successScore: number; failPenalty: number }> | undefined;
  currentCommandIndex: number;
  phase: string;
}

export default function CommandReactionOverlay({ commands, currentCommandIndex, phase }: CommandReactionOverlayProps) {
  if (phase !== 'PLAYING' || !commands || commands.length === 0) return null;

  const command = commands[currentCommandIndex % commands.length];
  if (!command) return null;

  return (
    <div className="absolute inset-0 z-15 pointer-events-none flex items-center justify-center">
      <div className="bg-yellow-400 text-black px-12 py-8 rounded-2xl shadow-2xl animate-pulse">
        <span className="text-6xl font-bold tracking-wide drop-shadow-md">
          {command.prompt}
        </span>
      </div>
    </div>
  );
}
