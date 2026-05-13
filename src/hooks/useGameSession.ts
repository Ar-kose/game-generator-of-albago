'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { AlbaGoGamePackage, ChatMessage, Checklist } from '@/lib/types';
import { validatePackage } from '@/lib/validator';
import { createSimState, tickSimulation, type SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

const STORAGE_KEY = 'albago-sessions';
const OLD_STORAGE_KEY = 'albago-session';

interface SessionData {
  id: string;
  name: string;
  messages: ChatMessage[];
  package: AlbaGoGamePackage | null;
  msgIdCounter: number;
  createdAt: string;
}

interface StoredSessions {
  sessions: Record<string, SessionData>;
  activeSessionId: string;
  globalMsgCounter: number;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function loadSessions(): StoredSessions | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.sessions && data.activeSessionId) return data;
    }

    // Migrate from old single-session format
    const oldRaw = localStorage.getItem(OLD_STORAGE_KEY);
    if (oldRaw) {
      const old = JSON.parse(oldRaw);
      const id = generateId();
      const sessions: Record<string, SessionData> = {};
      sessions[id] = {
        id,
        name: old.currentPackage?.game?.title || 'Kaydedilmiş Oyun',
        messages: old.messages || [],
        package: old.currentPackage || null,
        msgIdCounter: old.msgIdCounter || 0,
        createdAt: new Date().toISOString(),
      };
      const result: StoredSessions = { sessions, activeSessionId: id, globalMsgCounter: old.msgIdCounter || 0 };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      localStorage.removeItem(OLD_STORAGE_KEY);
      return result;
    }
    return null;
  } catch {
    return null;
  }
}

function saveSessions(data: StoredSessions) {
  if (typeof window === 'undefined') return;
  try {
    const trimmed: Record<string, SessionData> = {};
    for (const [id, s] of Object.entries(data.sessions)) {
      trimmed[id] = { ...s, messages: s.messages.slice(-50) };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, sessions: trimmed }));
  } catch {
    // storage full
  }
}

function createEmptySession(id: string, name: string): SessionData {
  return {
    id,
    name,
    messages: [],
    package: null,
    msgIdCounter: 0,
    createdAt: new Date().toISOString(),
  };
}

export interface SessionInfo {
  id: string;
  name: string;
  messageCount: number;
  hasPackage: boolean;
}

interface UseGameSessionReturn {
  // Current session state
  messages: ChatMessage[];
  currentPackage: AlbaGoGamePackage | null;
  checklist: Checklist;
  simState: SimState;
  testActive: boolean;
  loading: boolean;
  error: string | null;

  // Actions
  sendPrompt: (prompt: string) => Promise<void>;
  refinePackage: (feedback: string) => Promise<void>;
  startTest: (pkg: AlbaGoGamePackage) => void;
  stopTest: () => void;
  tickTest: (motionResult: MotionResult, deltaMs: number) => void;
  loadPackageFromJSON: (jsonStr: string) => { success: boolean; error?: string };
  clearSession: () => void;

  // Multi-session
  sessions: SessionInfo[];
  activeSessionId: string;
  switchSession: (id: string) => void;
  newSession: () => void;
  deleteSession: (id: string) => void;

  hasSavedSession: boolean;
}

export function useGameSession(): UseGameSessionReturn {
  // Start empty for SSR
  const [sessionsData, setSessionsData] = useState<Record<string, SessionData>>({});
  const [activeId, setActiveId] = useState<string>('');
  const [hydrated, setHydrated] = useState(false);
  const [globalCounter, setGlobalCounter] = useState(0);

  const [simState, setSimState] = useState<SimState>(createSimState());
  const [testActive, setTestActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pkgRef = useRef<AlbaGoGamePackage | null>(null);
  const simStateRef = useRef<SimState>(simState);
  const sessionsRef = useRef<Record<string, SessionData>>({});
  const activeIdRef = useRef<string>('');

  // Derived from current session
  const session = sessionsData[activeId];
  const messages = session?.messages || [];
  const currentPackage = session?.package || null;
  const checklist = currentPackage ? validatePackage(currentPackage).checklist : [];

  // Hydrate from localStorage
  useEffect(() => {
    const saved = loadSessions();
    if (saved && Object.keys(saved.sessions).length > 0) {
      setSessionsData(saved.sessions);
      sessionsRef.current = saved.sessions;
      setActiveId(saved.activeSessionId);
      activeIdRef.current = saved.activeSessionId;
      setGlobalCounter(saved.globalMsgCounter || 0);
      const active = saved.sessions[saved.activeSessionId];
      if (active?.package) {
        pkgRef.current = active.package;
      }
    } else {
      // Create default session
      const id = generateId();
      const sesh = createEmptySession(id, 'Oyun 1');
      const data: Record<string, SessionData> = { [id]: sesh };
      setSessionsData(data);
      sessionsRef.current = data;
      setActiveId(id);
      activeIdRef.current = id;
    }
    setHydrated(true);
  }, []);

  // Auto-save
  useEffect(() => {
    if (!hydrated) return;
    saveSessions({
      sessions: sessionsData,
      activeSessionId: activeId,
      globalMsgCounter: globalCounter,
    });
  }, [sessionsData, activeId, hydrated, globalCounter]);

  const getNextMsgId = useCallback(() => {
    const next = globalCounter + 1;
    setGlobalCounter(next);
    return String(next);
  }, [globalCounter]);

  const updateSession = useCallback((id: string, updater: (s: SessionData) => SessionData) => {
    setSessionsData(prev => {
      const next = { ...prev };
      next[id] = updater(prev[id] || createEmptySession(id, 'Yeni Oyun'));
      sessionsRef.current = next;
      return next;
    });
  }, []);

  const addMessage = useCallback((role: 'user' | 'agent', content: string, pkg?: AlbaGoGamePackage) => {
    const msg: ChatMessage = {
      id: getNextMsgId(),
      role,
      content,
      timestamp: Date.now(),
      package: pkg,
    };
    updateSession(activeIdRef.current, s => ({
      ...s,
      messages: [...s.messages, msg],
    }));
  }, [getNextMsgId, updateSession]);

  const sendPrompt = useCallback(async (prompt: string) => {
    setLoading(true);
    setError(null);
    addMessage('user', prompt);

    try {
      const cp = pkgRef.current;
      const body: any = { prompt };
      if (cp) body.contextPackage = cp;

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        pkgRef.current = pkg;
        updateSession(activeIdRef.current, s => ({
          ...s,
          package: pkg,
          name: pkg.game.title || s.name,
        }));

        const { checklist: cl } = validatePackage(pkg);
        const templateName = pkg.game.template;
        const summary = `✅ **${pkg.game.title}** paketi üretildi!\n\nTemplate: **${templateName}**\nKategori: **${pkg.game.category}**\nSüre: **${pkg.game.durationSec}s**\nHareketler: ${pkg.validation.requiredMotions.join(', ')}\n\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.\n\nPaketi canlı test etmek için butona tıkla.`;

        addMessage('agent', summary, pkg);
      } else {
        const errorMsg = `❌ **Paket üretilemedi**\n\n${data.error || 'Bilinmeyen hata'}`;
        const suggestion = data.suggestion ? `\n\n💡 ${data.suggestion}` : '';
        const raw = data.rawResponse ? `\n\n\`\`\`\n${data.rawResponse.slice(0, 300)}\n\`\`\`` : '';
        addMessage('agent', errorMsg + suggestion + raw);
        setError(data.error);
      }
    } catch (err: any) {
      addMessage('agent', `❌ **Bağlantı hatası**\n\nSunucuya erişilemedi: ${err.message}\n\nSebep: İnternet bağlantını veya \`.env.local\` dosyasındaki API key\'i kontrol et.`);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [addMessage, updateSession]);

  const refinePackage = useCallback(async (feedback: string) => {
    if (!pkgRef.current) return;
    setLoading(true);
    setError(null);
    addMessage('user', `Düzeltme: ${feedback}`);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refine', currentPackage: pkgRef.current, feedback }),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        pkgRef.current = pkg;
        updateSession(activeIdRef.current, s => ({
          ...s,
          package: pkg,
          name: pkg.game.title || s.name,
        }));
        const { checklist: cl } = validatePackage(pkg);
        addMessage('agent', `✅ Paket güncellendi: **${pkg.game.title}**\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.`, pkg);
      } else {
        addMessage('agent', `❌ Düzeltme başarısız: ${data.error || 'Bilinmeyen hata'}`);
      }
    } catch (err: any) {
      addMessage('agent', `❌ Bağlantı hatası: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [addMessage, updateSession]);

  const startTest = useCallback((pkg: AlbaGoGamePackage) => {
    pkgRef.current = pkg;
    setSimState(createSimState());
    simStateRef.current = createSimState();
    setTestActive(true);
    addMessage('agent', `🎥 Kamera testi başlatılıyor... Kamera izni verin ve tüm vücudunuzu kadraja alın.`);
  }, [addMessage]);

  const stopTest = useCallback(() => {
    setTestActive(false);
    const state = simStateRef.current;
    const summary = state.summary || `Test sonlandı. Skor: ${state.score}`;
    addMessage('agent', `🛑 Test durduruldu.\n${summary}`);
  }, [addMessage]);

  const tickTest = useCallback((motionResult: MotionResult, deltaMs: number) => {
    if (!pkgRef.current) return;
    setSimState(prev => {
      const next = tickSimulation(prev, motionResult, pkgRef.current!, deltaMs);
      simStateRef.current = next;
      return next;
    });
  }, []);

  const loadPackageFromJSON = useCallback((jsonStr: string): { success: boolean; error?: string } => {
    try {
      const pkg = JSON.parse(jsonStr);
      if (!pkg.packageType || pkg.packageType !== 'ALBAGO_GAME_PACKAGE') {
        return { success: false, error: 'Bu geçerli bir AlbaGo oyun paketi değil.' };
      }
      pkgRef.current = pkg;
      updateSession(activeIdRef.current, s => ({
        ...s,
        package: pkg,
        name: pkg.game?.title || s.name,
      }));
      const { checklist: cl, errors } = validatePackage(pkg);
      addMessage('agent',
        `📂 **${pkg.game?.title || 'Paket'}** yüklendi!\nTemplate: **${pkg.game?.template || '?'}**\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.\nDüzeltme için sohbetten talimat yazabilirsin.`,
        pkg
      );
      return { success: true };
    } catch (e: any) {
      return { success: false, error: `JSON parse hatası: ${e.message}` };
    }
  }, [addMessage, updateSession]);

  const clearSession = useCallback(() => {
    updateSession(activeIdRef.current, s => ({
      ...s,
      messages: [],
      package: null,
    }));
    pkgRef.current = null;
    addMessage('agent', '🗑️ Sohbet temizlendi. Yeni bir oyun fikri yazabilirsin.');
  }, [addMessage, updateSession]);

  // Multi-session management
  const switchSession = useCallback((id: string) => {
    setActiveId(id);
    activeIdRef.current = id;
    const s = sessionsRef.current[id];
    pkgRef.current = s?.package || null;
  }, []);

  const newSession = useCallback(() => {
    const id = generateId();
    const num = Object.keys(sessionsRef.current).length + 1;
    const sesh = createEmptySession(id, `Oyun ${num}`);
    setSessionsData(prev => {
      const next = { ...prev, [id]: sesh };
      sessionsRef.current = next;
      return next;
    });
    setActiveId(id);
    activeIdRef.current = id;
    pkgRef.current = null;
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessionsData(prev => {
      const next = { ...prev };
      delete next[id];
      const remaining = Object.keys(next);
      if (remaining.length === 0) {
        // Don't delete last session
        return prev;
      }
      sessionsRef.current = next;
      if (activeIdRef.current === id) {
        const newActive = remaining[0];
        setActiveId(newActive);
        activeIdRef.current = newActive;
        pkgRef.current = next[newActive]?.package || null;
      }
      return next;
    });
  }, []);

  // Build session list for UI
  const sessions: SessionInfo[] = Object.values(sessionsData)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(s => ({
      id: s.id,
      name: s.name,
      messageCount: s.messages.length,
      hasPackage: !!s.package,
    }));

  return {
    messages,
    currentPackage,
    checklist,
    simState,
    testActive,
    loading,
    error,
    sendPrompt,
    refinePackage,
    startTest,
    stopTest,
    tickTest,
    loadPackageFromJSON,
    clearSession,
    sessions,
    activeSessionId: activeId,
    switchSession,
    newSession,
    deleteSession,
    hasSavedSession: hydrated && Object.keys(sessionsData).length > 0,
  };
}
