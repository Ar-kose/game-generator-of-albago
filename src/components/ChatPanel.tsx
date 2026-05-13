'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { ChatMessage, AlbaGoGamePackage } from '@/lib/types';
import type { SessionInfo } from '@/hooks/useGameSession';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (prompt: string) => void;
  onRefine: (feedback: string) => void;
  onTest: (pkg: AlbaGoGamePackage) => void;
  onLoadPackage: (jsonStr: string) => { success: boolean; error?: string };
  onClearSession: () => void;
  loading: boolean;
  hasPackage: boolean;
  hasSavedSession: boolean;
  // Multi-session
  sessions: SessionInfo[];
  activeSessionId: string;
  onSwitchSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
}

export default function ChatPanel({
  messages, onSend, onRefine, onTest,
  onLoadPackage, onClearSession,
  loading, hasPackage, hasSavedSession,
  sessions, activeSessionId, onSwitchSession, onNewSession, onDeleteSession,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clear input and errors when switching sessions
  useEffect(() => {
    setInput('');
    setLoadError(null);
  }, [activeSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  const handleFileLoad = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const result = onLoadPackage(text);
      if (!result.success) setLoadError(result.error || 'Yükleme başarısız');
      else setLoadError(null);
    };
    reader.onerror = () => setLoadError('Dosya okunamadı.');
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [onLoadPackage]);

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-700">
      {/* Session Tabs */}
      <div className="flex items-center bg-gray-850 border-b border-gray-700 overflow-x-auto">
        <div className="flex items-center flex-1 min-w-0">
          {sessions.map(s => (
            <button
              key={s.id}
              onClick={() => onSwitchSession(s.id)}
              className={`group flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap border-r border-gray-700 transition-colors flex-shrink-0 max-w-[160px] ${
                s.id === activeSessionId
                  ? 'bg-gray-900 text-white border-b-2 border-b-blue-500'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-750 hover:text-gray-200'
              }`}
            >
              <span className="truncate">{s.name}</span>
              {sessions.length > 1 && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(s.id);
                  }}
                  className="text-gray-600 hover:text-red-400 flex-shrink-0 ml-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={onNewSession}
          className="px-2 py-2 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors flex-shrink-0 text-lg leading-none"
          title="Yeni sohbet sekmesi"
        >
          +
        </button>
      </div>

      {/* Header */}
      <div className="px-3 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {hasSavedSession && messages.length > 0 && (
            <span className="text-[10px] text-green-500">● kaydedildi</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <input ref={fileInputRef} type="file" accept=".json,.albago-game.json" onChange={handleFileLoad} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="px-2 py-1 text-[10px] bg-gray-700 hover:bg-gray-600 text-gray-300 rounded" title="JSON yükle">📂</button>
          {messages.length > 0 && (
            <button
              onClick={() => { if (confirm('Bu sekmedeki sohbet silinecek. Emin misin?')) onClearSession(); }}
              className="px-2 py-1 text-[10px] bg-gray-700 hover:bg-red-700 text-gray-300 rounded" title="Sohbeti temizle"
            >🗑️</button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {loadError && (
          <div className="bg-red-900/40 text-red-400 text-xs p-2 rounded">⚠️ {loadError}</div>
        )}

        {messages.length === 0 && (
          <div className="text-gray-500 text-sm text-center mt-8">
            <p className="text-lg mb-2">🎮</p>
            <p>Oyun fikrini doğal dille yaz.</p>
            <p className="text-xs mt-1 text-gray-600">Örnek: "Meyve kesme oyunu yap, jumping jack ile kesilsin squat ile bonus gelsin"</p>
            <div className="mt-4 pt-4 border-t border-gray-700/50">
              <p className="text-xs text-gray-500 mb-2">veya önceden indirdiğin paketi yükle:</p>
              <button onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded">📂 .albago-game.json Yükle</button>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`p-3 rounded-lg max-w-[90%] ${msg.role === 'user' ? 'bg-blue-600 text-white ml-auto' : 'bg-gray-800 text-gray-200'}`}>
            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            {msg.package && (
              <button onClick={() => onTest(msg.package!)} className="mt-2 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-xs rounded transition-colors">
                Paketi Canlı Test Et
              </button>
            )}
            <span className="text-[10px] text-gray-400 block mt-1">{new Date(msg.timestamp).toLocaleTimeString('tr-TR')}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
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
            <button type="submit" disabled={!input.trim() || loading} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 text-white text-sm rounded transition-colors disabled:cursor-not-allowed">
              {hasPackage ? 'Düzelt' : 'Gönder'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
