"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useDashboard } from "../dashboard-provider";
import { RotateCcw, Clock, Play, Pause, ListPlus, Volume2, VolumeX, Save, Trash2, History } from "lucide-react";
import {
  getTimerLapSessions,
  saveTimerLapSession,
  deleteTimerLapSession,
  type TimerLapSession,
} from "@/lib/db";
import { useStudyTabTitle } from "@/lib/hooks/useStudyTabTitle";
import toast from "react-hot-toast";

type Mode = "stopwatch" | "countdown";

// Format time in ms to MM:SS.d
const formatTime = (ms: number) => {
  const isNegative = ms < 0;
  const absMs = Math.abs(ms);
  const minutes = Math.floor(absMs / 60000);
  const seconds = Math.floor((absMs % 60000) / 1000);
  const tenths = Math.floor((absMs % 1000) / 100);
  return `${isNegative ? "-" : ""}${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
};

export default function TimerPage() {
  const { userId } = useDashboard();
  const [mode, setMode] = useState<Mode>("stopwatch");
  const [isRunning, setIsRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Starting elapsed time (ms) for the stopwatch — non-zero when resuming a saved session.
  const [stopwatchBase, setStopwatchBase] = useState(0);

  // Saved lap sessions (persisted in the `timer_laps` collection)
  const [savedSessions, setSavedSessions] = useState<TimerLapSession[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Countdown specific states
  const [presetMinutes, setPresetMinutes] = useState(5);
  const [countdownStartVal, setCountdownStartVal] = useState(5 * 60000); // 5 mins in ms

  // Anchor timestamps for the browser tab title hook
  const [tabEndTime, setTabEndTime] = useState<number | null>(null);
  const [tabStartTime, setTabStartTime] = useState<number | null>(null);

  useStudyTabTitle({
    isRunning,
    mode,
    endTime: tabEndTime,
    startTime: tabStartTime,
  });

  // Ref to hold the current time to allow "Lap" and "Reset" without parent re-renders
  const timeRef = useRef<number>(0);
  const [resetKey, setResetKey] = useState(0);

  // Load saved lap sessions on mount
  useEffect(() => {
    getTimerLapSessions(userId)
      .then(setSavedSessions)
      .catch(() => {}); // collection may not exist yet
  }, [userId]);

  const audioCtxRef = useRef<AudioContext | null>(null);

  // Sound helper for timer completion
  const playBeep = useCallback(() => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = 880; // A5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      console.warn("Audio Context failed to initialize:", e);
    }
  }, [soundEnabled]);

  const handleStartPause = useCallback(() => {
    if (!isRunning) {
      if (mode === "countdown") {
        setTabEndTime(Date.now() + timeRef.current);
        setTabStartTime(null);
      } else {
        setTabStartTime(Date.now() - timeRef.current);
        setTabEndTime(null);
      }
      setIsRunning(true);
    } else {
      setTabEndTime(null);
      setTabStartTime(null);
      setIsRunning(false);
    }
  }, [isRunning, mode]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    setTabEndTime(null);
    setTabStartTime(null);
    setStopwatchBase(0);
    timeRef.current = mode === "stopwatch" ? 0 : countdownStartVal;
    setLaps([]);
    setResetKey(prev => prev + 1);
  }, [mode, countdownStartVal]);

  const handleLap = useCallback(() => {
    if (mode === "stopwatch") {
      setLaps((prev) => [timeRef.current, ...prev]);
    }
  }, [mode]);

  const toggleMode = useCallback(() => {
    setIsRunning(false);
    setTabEndTime(null);
    setTabStartTime(null);
    setLaps([]);
    setStopwatchBase(0);
    const nextMode = mode === "stopwatch" ? "countdown" : "stopwatch";
    setMode(nextMode);
    timeRef.current = nextMode === "stopwatch" ? 0 : countdownStartVal;
    setResetKey(prev => prev + 1);
  }, [mode, countdownStartVal]);

  // Persist the current stopwatch laps as a reusable session.
  const handleSaveLaps = useCallback(async () => {
    if (laps.length === 0 || isSaving) return;
    setIsSaving(true);
    const name = new Intl.DateTimeFormat(undefined, {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(Date.now());
    const snapshot = laps;
    try {
      const saved = await saveTimerLapSession(userId, name, snapshot);
      setSavedSessions(prev => [saved, ...prev]);
      toast.success("Laps saved");
    } catch {
      toast.error("Failed to save laps");
    } finally {
      setIsSaving(false);
    }
  }, [userId, laps, isSaving]);

  // Resume a saved session: load its laps and continue the stopwatch from the latest lap.
  const handleLoadSession = useCallback((session: TimerLapSession) => {
    setIsRunning(false);
    setTabEndTime(null);
    setTabStartTime(null);
    setMode("stopwatch");
    setLaps(session.laps);
    const base = session.laps[0] ?? 0;
    setStopwatchBase(base);
    timeRef.current = base;
    setResetKey(prev => prev + 1);
    toast.success(`Resumed "${session.name}"`);
  }, []);

  const handleDeleteSession = useCallback(async (id: string) => {
    const previous = savedSessions;
    setSavedSessions(prev => prev.filter(s => s.id !== id));
    try {
      await deleteTimerLapSession(userId, id);
    } catch {
      setSavedSessions(previous);
      toast.error("Failed to delete session");
    }
  }, [userId, savedSessions]);

  const handlePresetChange = useCallback((mins: number) => {
    if (isRunning) return;
    const msVal = mins * 60000;
    setPresetMinutes(mins);
    setCountdownStartVal(msVal);
    timeRef.current = msVal;
    setResetKey(prev => prev + 1);
  }, [isRunning]);

  const handleFinished = useCallback(() => {
    setIsRunning(false);
    setTabEndTime(null);
    setTabStartTime(null);
    timeRef.current = 0;
    playBeep();
  }, [playBeep]);

  return (
    <section className="relative flex flex-1 flex-col items-center justify-center min-h-[500px] rounded-2xl overflow-hidden">
      {/* Cozy Cafe background image */}
      {/* <div 
        className="absolute inset-0 bg-cover bg-center transition-all duration-500 scale-[1.01]"
        style={{ backgroundImage: "url('/cozy_cafe_bg.png')" }}
      /> */}
      
      {/* Dark overlay backdrop */}
      {/* <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] transition-colors" /> */}

      {/* Timer Display Console */}
      <div className="relative z-10 flex flex-col items-center gap-2 text-center text-white w-full max-w-lg px-6">
        
        {/* Giant Timer digits & sub-label (Isolated inside TimerClock) */}
        <TimerClock
          key={`${mode}-${resetKey}`}
          mode={mode}
          isRunning={isRunning}
          presetMs={mode === "stopwatch" ? stopwatchBase : countdownStartVal}
          latestLap={laps[0] ?? 0}
          timeRef={timeRef}
          onFinished={handleFinished}
        />

        {/* Control Button Actions */}
        <div className="flex items-center gap-4 mt-8 flex-wrap justify-center">
          {/* Start/Pause filled button */}
          <button
            onClick={handleStartPause}
            className="flex h-12 min-w-28 items-center justify-center gap-2 rounded-full bg-app-accent px-6 text-sm font-semibold text-black shadow-lg hover:brightness-110 active:scale-95 transition cursor-pointer"
            aria-label={isRunning ? "Pause" : "Start"}
          >
            {isRunning ? (
              <>
                <Pause size={16} fill="black" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={16} fill="black" />
                <span>Start</span>
              </>
            )}
          </button>

          {/* Lap (Stopwatch) / Preset (Countdown) border button */}
          {mode === "stopwatch" ? (
            <button
              onClick={handleLap}
              disabled={!isRunning}
              className="flex h-12 items-center justify-center gap-1.5 rounded-full border border-white/40 bg-black/20 hover:bg-white/10 px-6 text-sm font-semibold text-app-text transition disabled:opacity-40 disabled:pointer-events-none active:scale-95 cursor-pointer"
            >
              <ListPlus size={16} />
              <span>Lap</span>
            </button>
          ) : (
            <div className="flex items-center rounded-full border border-white/40 bg-black/20 px-2 h-12">
              {[1, 5, 10, 25].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handlePresetChange(mins)}
                  disabled={isRunning}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition disabled:opacity-50 ${
                    presetMinutes === mins
                      ? "bg-app-accent text-black"
                      : "text-zinc-300 hover:text-white"
                  } cursor-pointer`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}

          {/* Reload / Reset Circle Button */}
          <button
            onClick={handleReset}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white hover:bg-white/10 active:rotate-45 transition duration-300 cursor-pointer"
            title="Reset timer"
            aria-label="Reset timer"
          >
            <RotateCcw size={18} />
          </button>

          {/* Mode toggle button */}
          <button
            onClick={toggleMode}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white hover:bg-white/10 transition cursor-pointer"
            title={mode === "stopwatch" ? "Switch to Countdown" : "Switch to Stopwatch"}
            aria-label="Switch mode"
          >
            <Clock size={18} />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white hover:bg-white/10 transition cursor-pointer"
            title={soundEnabled ? "Mute beep sound" : "Enable beep sound"}
            aria-label="Toggle beep sound"
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>

        {/* Laps List Panel (Stopwatch mode only) */}
        {mode === "stopwatch" && laps.length > 0 && (
          <div className="mt-8 w-full border border-white/10 bg-black/30 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs text-zinc-400 font-bold uppercase tracking-wider text-left">Laps Log</h4>
              <button
                onClick={handleSaveLaps}
                disabled={isSaving}
                className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-app-text hover:bg-white/10 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Save these laps to resume later"
              >
                <Save size={13} />
                <span>{isSaving ? "Saving…" : "Save laps"}</span>
              </button>
            </div>
            <div className="flex flex-col gap-1.5 text-sm max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {laps.map((lapTime, idx) => {
                const lapNumber = laps.length - idx;
                const prevLap = laps[idx + 1] ?? 0;
                const splitTime = lapTime - prevLap;
                return (
                  <div key={idx} className="flex justify-between items-center py-1 border-b border-white/5 last:border-b-0">
                    <span className="text-zinc-400 font-medium">Lap {lapNumber}</span>
                    <span className="font-mono text-zinc-300">Split: {formatTime(splitTime)}</span>
                    <span className="font-mono font-semibold text-app-accent">{formatTime(lapTime)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Saved Sessions Panel (Stopwatch mode only) */}
        {mode === "stopwatch" && savedSessions.length > 0 && (
          <div className="mt-4 w-full border border-white/10 bg-black/30 rounded-xl p-3">
            <h4 className="flex items-center gap-1.5 text-xs text-zinc-400 font-bold uppercase tracking-wider mb-2 text-left">
              <History size={13} />
              <span>Saved sessions</span>
            </h4>
            <div className="flex flex-col gap-1.5 text-sm max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {savedSessions.map(session => (
                <div key={session.id} className="flex items-center justify-between gap-2 py-1 border-b border-white/5 last:border-b-0">
                  <button
                    onClick={() => handleLoadSession(session)}
                    disabled={isRunning}
                    className="flex-1 flex items-center justify-between gap-3 text-left rounded-md px-2 py-1 hover:bg-white/10 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title={isRunning ? "Pause the timer to resume a session" : "Resume from this session"}
                  >
                    <span className="text-zinc-300 font-medium truncate">{session.name}</span>
                    <span className="font-mono text-xs text-app-accent shrink-0">
                      {formatTime(session.laps[0] ?? 0)} · {session.laps.length} laps
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteSession(session.id)}
                    className="shrink-0 rounded-md p-1.5 text-zinc-500 hover:text-red-400 hover:bg-white/10 transition cursor-pointer"
                    aria-label="Delete saved session"
                    title="Delete saved session"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ── TimerClock Component (Isolated ticking state) ──────────────

interface TimerClockProps {
  mode: Mode;
  isRunning: boolean;
  presetMs: number;
  latestLap: number;
  timeRef: React.MutableRefObject<number>;
  onFinished: () => void;
}

function TimerClock({ mode, isRunning, presetMs, latestLap, timeRef, onFinished }: TimerClockProps) {
  // `presetMs` is the starting value for the current mode (stopwatch base or countdown total).
  const [time, setTime] = useState<number>(presetMs);

  const requestRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const previousTimeRef = useRef<number>(time);

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const updateTimerRef = useRef<(timestamp: number) => void>(undefined);

  const updateTimer = useCallback((timestamp: number) => {
    if (!startTimeRef.current) {
      startTimeRef.current = timestamp;
    }
    const elapsed = timestamp - startTimeRef.current;
    let newTime = 0;

    if (mode === "stopwatch") {
      newTime = previousTimeRef.current + elapsed;
      setTime(newTime);
      timeRef.current = newTime;
    } else {
      newTime = previousTimeRef.current - elapsed;
      if (newTime <= 0) {
        setTime(0);
        timeRef.current = 0;
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
          requestRef.current = null;
        }
        onFinishedRef.current();
        return;
      }
      setTime(newTime);
      timeRef.current = newTime;
    }

    requestRef.current = requestAnimationFrame(tick);
  }, [mode, timeRef]);

  updateTimerRef.current = updateTimer;

  function tick(timestamp: number) {
    if (updateTimerRef.current) {
      updateTimerRef.current(timestamp);
    }
  }

  const timeStateRef = useRef(time);
  timeStateRef.current = time;

  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = 0;
      previousTimeRef.current = timeStateRef.current;
      requestRef.current = requestAnimationFrame(tick);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isRunning]);

  // Derived current lap time
  const currentLapTime = mode === "stopwatch" ? time - latestLap : 0;

  return (
    <>
      {/* Giant Timer digits */}
      <h2 className="font-mono text-7xl text-app-text sm:text-8xl md:text-9xl font-bold tracking-tight select-none">
        {formatTime(time)}
      </h2>

      {/* Sub-label showing lap status / current lap */}
      <div className={`text-app-text font-semibold tracking-wide text-sm md:text-base h-6`}>
        {mode === "stopwatch" ? (
          <span>Current: {formatTime(currentLapTime)}</span>
        ) : (
          <span>Countdown Mode</span>
        )}
      </div>
    </>
  );
}
