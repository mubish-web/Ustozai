import { useEffect, useState } from 'react';
import { Flame, Play, QrCode, RotateCcw, Timer, Trophy, UserPlus, Users } from 'lucide-react';
import type { QuizQuestion, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface LiveKahootGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
}

interface PlayerEntry {
  id: string;
  name: string;
  score: number;
  streak: number;
  isHuman: boolean;
}

const SHAPE_STYLES = [
  { bg: 'bg-rose-600 hover:bg-rose-700', symbol: '▲', label: 'A' },
  { bg: 'bg-blue-600 hover:bg-blue-700', symbol: '◆', label: 'B' },
  { bg: 'bg-amber-500 hover:bg-amber-600', symbol: '●', label: 'C' },
  { bg: 'bg-emerald-600 hover:bg-emerald-700', symbol: '■', label: 'D' },
];

export function LiveKahootGame({ questions, teamCount }: LiveKahootGameProps) {
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'podium'>('lobby');
  const [pin] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [newPlayerName, setNewPlayerName] = useState('');
  const [players, setPlayers] = useState<PlayerEntry[]>(() => {
    const teams = createTeams(teamCount);
    const list: PlayerEntry[] = teams.map((t, i) => ({
      id: `t-${i}`,
      name: t.name,
      score: 0,
      streak: 0,
      isHuman: i === 0,
    }));
    if (list.length < 3) {
      list.push(
        { id: 'bot-1', name: 'Aziza (Sinf)', score: 0, streak: 0, isHuman: false },
        { id: 'bot-2', name: 'Sardor (Sinf)', score: 0, streak: 0, isHuman: false }
      );
    }
    return list;
  });

  const [activePlayerIdx, setActivePlayerIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  const currentQ = questions[qIdx % questions.length];

  useEffect(() => {
    if (phase !== 'playing' || selectedOpt !== null) return;
    if (timeLeft <= 0) {
      handleSelectOption(-1);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, timeLeft, selectedOpt, qIdx]);

  const handleAddPlayer = () => {
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    soundFX.playClick();
    setPlayers((prev) => [
      ...prev,
      { id: `p-${Date.now()}`, name: trimmed, score: 0, streak: 0, isHuman: true },
    ]);
    setNewPlayerName('');
  };

  const handleStart = () => {
    soundFX.playFanfare();
    setPhase('playing');
    setQIdx(0);
    setTimeLeft(15);
    setSelectedOpt(null);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === currentQ.correctIndex;
    if (isCorrect) soundFX.playCorrect();
    else soundFX.playWrong();

    setPlayers((prev) =>
      prev.map((p, idx) => {
        if (idx === activePlayerIdx) {
          const nextStreak = isCorrect ? p.streak + 1 : 0;
          const bonus = isCorrect ? 200 + timeLeft * 20 + nextStreak * 50 : 0;
          return { ...p, score: p.score + bonus, streak: nextStreak };
        }
        // Other classroom participants simulate realistic round outcomes
        const simulatedHit = Math.random() > 0.35;
        const simStreak = simulatedHit ? p.streak + 1 : 0;
        const simBonus = simulatedHit ? 180 + Math.floor(Math.random() * 180) : 0;
        return { ...p, score: p.score + simBonus, streak: simStreak };
      })
    );

    setTimeout(() => {
      if (qIdx + 1 >= questions.length) {
        soundFX.playFanfare();
        setPhase('podium');
        return;
      }
      setQIdx((i) => i + 1);
      setTimeLeft(15);
      setSelectedOpt(null);
      setActivePlayerIdx((idx) => (idx + 1) % players.length);
    }, 1400);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0, streak: 0 })));
    setPhase('lobby');
    setQIdx(0);
    setTimeLeft(15);
    setSelectedOpt(null);
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  if (phase === 'lobby') {
    return (
      <div className="bg-slate-900 text-white rounded-xl p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 bg-slate-800 border border-slate-700 rounded-xl p-6 text-center space-y-4">
            <div className="text-xs font-medium text-indigo-300">Sinfga ulanish PIN kodi</div>
            <div className="text-4xl font-mono font-bold tracking-widest text-white tabular-nums">
              {pin}
            </div>
            <div className="w-32 h-32 mx-auto bg-white rounded-xl p-2 flex items-center justify-center text-slate-900">
              <QrCode className="w-24 h-24 stroke-[1.5]" />
            </div>
            <p className="text-xs text-slate-400">
              Interaktiv doskada o‘quvchilar navbatma-navbat yoki guruh bo‘lib qatnashadilar
            </p>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                Ishtirokchilar ({players.length})
              </h3>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddPlayer()}
                placeholder="Yangi o‘quvchi yoki guruh nomi..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddPlayer}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Qo‘shish
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-44 overflow-y-auto">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-medium truncate"
                >
                  {p.name}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Jonli viktorinani boshlash
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'podium') {
    const podium = sortedPlayers.slice(0, 3);
    return (
      <div className="bg-slate-900 text-white rounded-xl p-8 text-center space-y-6">
        <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
        <h3 className="text-2xl font-bold">G‘oliblar shohsupasi</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto items-end">
          {podium.map((p, idx) => (
            <div
              key={p.id}
              className={`rounded-xl p-5 border ${
                idx === 0
                  ? 'bg-indigo-600 border-indigo-400 md:order-2 md:py-8'
                  : idx === 1
                  ? 'bg-slate-800 border-slate-700 md:order-1'
                  : 'bg-slate-800 border-slate-700 md:order-3'
              }`}
            >
              <div className="text-xs font-mono text-amber-300 mb-1">
                {idx + 1}-o‘rin
              </div>
              <div className="font-bold text-lg truncate">{p.name}</div>
              <div className="font-mono text-xl font-bold mt-2 tabular-nums">
                {p.score} ball
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Yangi sessiya
        </button>
      </div>
    );
  }

  const activePlayer = players[activePlayerIdx];

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Savol {qIdx + 1} / {questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-sm font-semibold text-indigo-700">
            Navbat: {activePlayer.name}
          </span>
          {activePlayer.streak > 1 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
              <Flame className="w-3.5 h-3.5" />
              {activePlayer.streak} ketma-ket!
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
            {activePlayer.score} ball
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono text-sm font-bold px-3 py-1 rounded-lg tabular-nums ${
              timeLeft <= 5 ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            <Timer className="w-4 h-4" />
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <h3 className="text-xl font-bold text-slate-900">{currentQ.question}</h3>
      </div>

      {/* Kahoot-style 4 Color + Shape Answer Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {currentQ.options.map((opt, idx) => {
          const style = SHAPE_STYLES[idx];
          const isCorrect = idx === currentQ.correctIndex;
          const isPicked = selectedOpt === idx;
          const opacity =
            selectedOpt !== null && !isCorrect && !isPicked ? 'opacity-40' : 'opacity-100';
          const ring =
            selectedOpt !== null && isCorrect ? 'ring-4 ring-emerald-400' : '';

          return (
            <button
              key={idx}
              type="button"
              disabled={selectedOpt !== null}
              onClick={() => handleSelectOption(idx)}
              className={`${style.bg} ${opacity} ${ring} text-white rounded-xl p-5 flex items-center gap-4 text-left transition-all cursor-pointer shadow-sm`}
            >
              <span className="w-10 h-10 rounded-lg bg-black/20 flex items-center justify-center text-lg font-bold shrink-0">
                {style.symbol}
              </span>
              <span className="text-base font-semibold leading-snug">{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
