import { useEffect, useState } from "react";
import type { Participant, Settings, Spin } from "../types";
import { DEMO_MEMBERS, TEAM_MEMBERS } from "../data/team";

// Demo data gets its own keys so it never mixes with local team data.
// Settings (theme, sound) are shared.
const keysFor = (demo: boolean) => {
  const prefix = demo ? "spin-the-demo:demo:" : "spin-the-demo:";
  return {
    participants: `${prefix}participants`,
    spins: `${prefix}spins`,
    settings: "spin-the-demo:settings",
  };
};

const createDefaultParticipants = (demo = false): Participant[] => {
  const createdAt = Date.now();
  const members = demo ? DEMO_MEMBERS : TEAM_MEMBERS;
  return members.map((member, index) => ({
    id: String(index + 1),
    ...member,
    active: true,
    createdAt: new Date(createdAt + index).toISOString(),
  }));
};

const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  themeMode: "dark",
};

function now() {
  return new Date().toISOString();
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

/**
 * localStorage-backed store. `demo` switches to the sample roster and separate
 * keys. It is read once on mount, so remount (change `key`) to switch modes.
 */
export function useLocalStore(demo = false) {
  const [keys] = useState(() => keysFor(demo));
  const [participants, setParticipants] = useState<Participant[]>(() =>
    load(keys.participants, createDefaultParticipants(demo)),
  );
  const [spins, setSpins] = useState<Spin[]>(() => load(keys.spins, []));
  const [settings, setSettings] = useState<Settings>(() =>
    load(keys.settings, DEFAULT_SETTINGS),
  );

  useEffect(() => save(keys.participants, participants), [keys, participants]);
  useEffect(() => save(keys.spins, spins), [keys, spins]);
  useEffect(() => save(keys.settings, settings), [keys, settings]);

  const addParticipant = (name: string, emoji: string) =>
    setParticipants((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name, emoji, active: true, createdAt: now() },
    ]);

  const updateParticipant = (id: string, patch: Partial<Participant>) =>
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );

  const deleteParticipant = (id: string) =>
    setParticipants((prev) => prev.filter((p) => p.id !== id));

  const setActive = (id: string, active: boolean) =>
    updateParticipant(id, { active });

  const recordSpin = (participant: Participant) =>
    setSpins((prev) => [
      {
        id: crypto.randomUUID(),
        participantId: participant.id,
        participantName: participant.name,
        spunAt: now(),
      },
      ...prev,
    ]);

  const clearHistory = () => setSpins([]);

  const deleteSpin = (id: string) =>
    setSpins((prev) => prev.filter((s) => s.id !== id));

  const resetRound = () => {
    setParticipants(createDefaultParticipants(demo));
    setSpins([]);
  };

  const updateSettings = (patch: Partial<Settings>) =>
    setSettings((prev) => ({ ...prev, ...patch }));

  const resetAll = () => {
    setParticipants(createDefaultParticipants(demo));
    setSpins([]);
    setSettings(DEFAULT_SETTINGS);
  };

  return {
    participants,
    spins,
    settings,
    addParticipant,
    updateParticipant,
    deleteParticipant,
    setActive,
    recordSpin,
    clearHistory,
    deleteSpin,
    resetRound,
    updateSettings,
    resetAll,
  };
}
