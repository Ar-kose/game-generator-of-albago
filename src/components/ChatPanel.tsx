'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatMessage, AlbaGoGamePackage } from '@/lib/types';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (prompt: string) => void;
  onRefine: (feedback: string) => void;
  onTest: (pkg: AlbaGoGamePackage) => void;
  loading: boolean;
  hasPackage: boolean;
}

export default function ChatPanel({ messages, onSend, onRefine, onTest, loading, hasPackage }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-700">
      <div className="p-3 bg-gray-800 border-b border-gray-700">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Oyun Sohbeti</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-gray-500 text-sm text-center mt-8">
            <p className="text-lg mb-2">🎮</p>
            <p>Oyun fikrini doğal dille yaz.</p>
            <p className="text-xs mt-1 text-gray-600">Örnek: "Meyve kesme oyunu yap, jumping jack ile kesilsin squat ile bonus gelsin"</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-lg max-w-[90%] ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white ml-auto'
                : 'bg-gray-800 text-gray-200'
            }`}
          >
            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            {msg.package && (
              <button
                onClick={() => onTest(msg.package!)}
                className="mt-2 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-xs rounded transition-colors"
              >
                Paketi Canlı Test Et
              </button>
            )}
            <span className="text-[10px] text-gray-400 block mt-1">
              {new Date(msg.timestamp).toLocaleTimeString('tr-TR')}
            </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-gray-800 border-t border-gray-700">
        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm p-2">
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
            Paket üretiliyor...
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={hasPackage ? 'Düzeltme iste...' : 'Oyun fikrini yaz...'}
              className="flex-1 bg-gray-700 text-white text-sm px-3 py-2 rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 text-white text-sm rounded transition-colors disabled:cursor-not-allowed"
            >
              {hasPackage ? 'Düzelt' : 'Gönder'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
