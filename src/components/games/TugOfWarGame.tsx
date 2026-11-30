import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, RotateCcw, Trophy, Users, XCircle } from 'lucide-react';
import type { GameTimerSeconds, QuizQuestion, TeamCount } from '../../types';
import { soundFX } from '../../utils/sound';

interface TugOfWarGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
  timeLimitSeconds: GameTimerSeconds;
}

function UzbekTugIllustration({ pullingSide }: { pullingSide: 'left' | 'right' | null }) {
  return (
    <svg
      viewBox="0 0 760 220"
      className="w-full max-w-[680px] h-auto select-none"
      aria-label="Arqon tortish musobaqasi"
    >
      <defs>
        <pattern id="blueIkat" width="16" height="24" patternUnits="userSpaceOnUse">
          <rect width="16" height="24" fill="#1D4ED8" />
          <path d="M8 2 L13 12 L8 22 L3 12 Z" fill="#60A5FA" opacity="0.85" />
          <path d="M8 6 L10 12 L8 18 L6 12 Z" fill="#FEF08A" opacity="0.85" />
        </pattern>
        <pattern id="redIkat" width="16" height="24" patternUnits="userSpaceOnUse">
          <rect width="16" height="24" fill="#DC2626" />
          <path d="M8 2 L13 12 L8 22 L3 12 Z" fill="#FBBF24" opacity="0.85" />
          <path d="M8 6 L10 12 L8 18 L6 12 Z" fill="#FEF9C3" opacity="0.9" />
        </pattern>
        <pattern id="doppiPattern" width="12" height="10" patternUnits="userSpaceOnUse">
          <rect width="12" height="10" fill="#111827" />
          <path d="M3 8 Q6 2 9 8" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </pattern>
      </defs>

      <path
        d="M 48 188 Q 22 188 30 155 Q 38 122 86 116 L 674 116 Q 722 122 730 155 Q 738 188 712 188"
        fill="none"
        stroke="#1E293B"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <g transform="translate(380, 116)">
        <circle cx="0" cy="0" r="4.5" fill="#DC2626" />
        <path d="M -2 2 L -8 24 L 0 18 L 6 25 L 3 2 Z" fill="#EF4444" />
      </g>

      {[0, 1].map((idx) => {
        const baseX = idx === 0 ? 110 : 210;
        const lean = pullingSide === 'left' ? -6 : 0;
        return (
          <g
            key={`left-${idx}`}
            transform={`translate(${baseX}, 26) rotate(${lean}, 40, 150)`}
          >
            <path d="M 38 118 L 16 172 L 28 175 L 48 124 Z" fill="#0F172A" />
            <path d="M 10 172 L 30 174 L 26 183 L 4 182 Q 2 175 10 172 Z" fill="#2563EB" />
            <path d="M 50 118 L 68 172 L 80 170 L 62 116 Z" fill="#1E293B" />
            <path d="M 65 171 L 87 170 L 89 180 L 66 181 Q 63 176 65 171 Z" fill="#2563EB" />
            <path d="M 28 60 L 62 58 L 64 122 L 32 122 Z" fill="url(#blueIkat)" />
            <circle cx="48" cy="36" r="15" fill="#FDBA74" />
            <path d="M 33 34 Q 32 24 44 22 Q 40 32 34 38 Z" fill="#111827" />
            <path d="M 31 24 L 63 22 L 60 12 Q 46 8 34 12 Z" fill="url(#doppiPattern)" />
            <rect x="31" y="21" width="32" height="3.5" fill="#E5E7EB" rx="1" />
            <path d="M 52 70 L 86 88 L 83 96 L 46 78 Z" fill="url(#blueIkat)" />
            <circle cx="86" cy="90" r="5.5" fill="#FDBA74" />
          </g>
        );
      })}

      {[0, 1].map((idx) => {
        const baseX = idx === 0 ? 470 : 570;
        const lean = pullingSide === 'right' ? 6 : 0;
        return (
          <g
            key={`right-${idx}`}
            transform={`translate(${baseX}, 26) rotate(${lean}, 40, 150)`}
          >
            <path d="M 46 118 L 68 172 L 56 175 L 36 124 Z" fill="#0F172A" />
            <path d="M 74 172 L 54 174 L 58 183 L 80 182 Q 82 175 74 172 Z" fill="#DC2626" />
            <path d="M 34 118 L 16 172 L 4 170 L 22 116 Z" fill="#1E293B" />
            <path d="M 19 171 L -3 170 L -5 180 L 18 181 Q 21 176 19 171 Z" fill="#DC2626" />
            <path d="M 22 58 L 56 60 L 52 122 L 20 122 Z" fill="url(#redIkat)" />
            <circle cx="36" cy="36" r="15" fill="#FDBA74" />
            <path d="M 51 34 Q 52 24 40 22 Q 44 32 50 38 Z" fill="#111827" />
            <path d="M 21 22 L 53 24 L 50 12 Q 38 8 24 12 Z" fill="url(#doppiPattern)" />
            <rect x="21" y="21" width="32" height="3.5" fill="#E5E7EB" rx="1" />
            <path d="M 32 70 L -2 88 L 1 96 L 38 78 Z" fill="url(#redIkat)" />
            <circle cx="-2" cy="90" r="5.5" fill="#FDBA74" />
          </g>
        );
      })}
    </svg>
  );
}

interface TeamRoundState {
  qIdx: number;
  selectedOpt: number | null;
  status: 'idle' | 'correct' | 'wrong';
}

export function TugOfWarGame({ questions, teamCount, timeLimitSeconds }: TugOfWarGameProps) {
  const leftName = teamCount === 1 ? 'Sizning jamoangiz' : '1-guruh (Ko‘k)';
  const rightName = teamCount === 1 ? 'Virtual raqib' : '2-guruh (Qizil)';

  // Strictly separate non-overlapping question pools for Left vs Right teams
  const { leftPool, rightPool } = useMemo(() => {
    if (questions.length <= 1) {
      return { leftPool: questions, rightPool: questions };
    }
    const left = questions.filter((_, idx) => idx % 2 === 0);
    const right = questions.filter((_, idx) => idx % 2 === 1);
    return {
      leftPool: left.length > 0 ? left : questions,
      rightPool: right.length > 0 ? right : questions,
    };
  }, [questions]);

  const [ropeOffset, setRopeOffset] = useState(0); // -5 to +5
  const [pullingSide, setPullingSide] = useState<'left' | 'right' | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(timeLimitSeconds);
  const [scores, setScores] = useState({ left: 0, right: 0 });
  const [winner, setWinner] = useState<string | null>(null);

  // Completely independent states for each team!
  const [leftState, setLeftState] = useState<TeamRoundState>({
    qIdx: 0,
    selectedOpt: null,
    status: 'idle',
  });
  const [rightState, setRightState] = useState<TeamRoundState>({
    qIdx: 0,
    selectedOpt: null,
    status: 'idle',
  });

  useEffect(() => {
    setTimeLeft(timeLimitSeconds);
  }, [timeLimitSeconds]);

  // Countdown Timer (when timeLimitSeconds > 0)
  useEffect(() => {
    if (winner || timeLimitSeconds === 0) return;
    if (timeLeft <= 0) {
      soundFX.playFanfare();
      if (ropeOffset < 0) setWinner(leftName);
      else if (ropeOffset > 0) setWinner(rightName);
      else if (scores.left > scores.right) setWinner(leftName);
      else if (scores.right > scores.left) setWinner(rightName);
      else setWinner('Durang natija!');
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, timeLimitSeconds, winner, ropeOffset, scores, leftName, rightName]);

  const formatClock = (secs: number) => {
    if (timeLimitSeconds === 0) return 'Cheksiz';
    const mins = Math.floor(Math.max(0, secs) / 60);
    const rem = Math.max(0, secs) % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleRestart = () => {
    soundFX.playClick();
    setRopeOffset(0);
    setPullingSide(null);
    setTimeLeft(timeLimitSeconds);
    setScores({ left: 0, right: 0 });
    setWinner(null);
    setLeftState({ qIdx: 0, selectedOpt: null, status: 'idle' });
    setRightState({ qIdx: 0, selectedOpt: null, status: 'idle' });
  };

  // Independent answer handler for Left Team (does NOT affect Right Team!)
  const handleLeftAnswer = (optIdx: number) => {
    if (leftState.selectedOpt !== null || winner) return;
    const q = leftPool[leftState.qIdx % leftPool.length];
    const isCorrect = optIdx === q.correctIndex;

    setLeftState((prev) => ({
      ...prev,
      selectedOpt: optIdx,
      status: isCorrect ? 'correct' : 'wrong',
    }));

    if (isCorrect) {
      soundFX.playCorrect();
      setPullingSide('left');
      setScores((prev) => ({ ...prev, left: prev.left + q.points }));
      setRopeOffset((prevOffset) => {
        const next = Math.max(-5, prevOffset - 1);
        if (next <= -5) {
          setTimeout(() => {
            soundFX.playFanfare();
            setWinner(leftName);
          }, 500);
        }
        return next;
      });
    } else {
      soundFX.playWrong();
    }

    setTimeout(() => {
      setPullingSide((cur) => (cur === 'left' ? null : cur));
      setLeftState((prev) => ({
        qIdx: prev.qIdx + 1,
        selectedOpt: null,
        status: 'idle',
      }));
    }, 650);
  };

  // Independent answer handler for Right Team (does NOT affect Left Team!)
  const handleRightAnswer = (optIdx: number) => {
    if (rightState.selectedOpt !== null || winner) return;
    const q = rightPool[rightState.qIdx % rightPool.length];
    const isCorrect = optIdx === q.correctIndex;

    setRightState((prev) => ({
      ...prev,
      selectedOpt: optIdx,
      status: isCorrect ? 'correct' : 'wrong',
    }));

    if (isCorrect) {
      soundFX.playCorrect();
      setPullingSide('right');
      setScores((prev) => ({ ...prev, right: prev.right + q.points }));
      setRopeOffset((prevOffset) => {
        const next = Math.min(5, prevOffset + 1);
        if (next >= 5) {
          setTimeout(() => {
            soundFX.playFanfare();
            setWinner(rightName);
          }, 500);
        }
        return next;
      });
    } else {
      soundFX.playWrong();
    }

    setTimeout(() => {
      setPullingSide((cur) => (cur === 'right' ? null : cur));
      setRightState((prev) => ({
        qIdx: prev.qIdx + 1,
        selectedOpt: null,
        status: 'idle',
      }));
    }, 650);
  };

  const leftQ = leftPool[leftState.qIdx % leftPool.length];
  const rightQ = rightPool[rightState.qIdx % rightPool.length];

  return (
    <div className="space-y-5">
      {/* Top Scoreboard Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="bg-blue-600 text-white rounded-2xl px-5 py-3.5 flex items-center justify-between shadow-sm border-b-4 border-blue-800">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-blue-100" />
            <div>
              <div className="text-[11px] text-blue-100 font-medium">Mustaqil savollar</div>
              <div className="font-bold text-sm md:text-base">{leftName}</div>
            </div>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums">{scores.left}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-center">
          <div className="text-xs font-medium text-slate-500">
            Ikkala jamoa alohida savollarga parallel javob beradi
          </div>
          <div className="font-mono text-sm font-bold text-indigo-700 mt-0.5 tabular-nums">
            Marragacha: 5 qadam
          </div>
        </div>

        <div className="bg-rose-600 text-white rounded-2xl px-5 py-3.5 flex items-center justify-between shadow-sm border-b-4 border-rose-800">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-rose-100" />
            <div>
              <div className="text-[11px] text-rose-100 font-medium">Mustaqil savollar</div>
              <div className="font-bold text-sm md:text-base">{rightName}</div>
            </div>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums">{scores.right}</div>
        </div>
      </div>

      {/* Animated Tug-of-War Whiteboard Arena */}
      <div className="relative bg-white border-2 border-slate-200 rounded-3xl shadow-sm pt-12 pb-6 px-4 md:px-8 overflow-hidden">
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 bg-white border border-slate-200 shadow-md rounded-full px-5 py-1.5">
          <Clock
            className={`w-4 h-4 ${
              timeLimitSeconds > 0 && timeLeft <= 15 ? 'text-rose-600' : 'text-sky-600'
            }`}
          />
          <span
            className={`font-mono text-lg font-bold tabular-nums ${
              timeLimitSeconds > 0 && timeLeft <= 15 ? 'text-rose-600' : 'text-sky-600'
            }`}
          >
            {formatClock(timeLeft)}
          </span>
        </div>

        <div
          className="absolute top-12 bottom-4 left-1/2 -translate-x-1/2 border-l-4 border-dashed border-slate-400/70 pointer-events-none"
          aria-hidden="true"
        />

        <div className="flex justify-between text-xs font-semibold px-2 mb-2 relative z-10">
          <span className="text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
            {leftName} marrasi
          </span>
          <span className="text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg">
            {rightName} marrasi
          </span>
        </div>

        <div className="relative z-10 flex justify-center py-2">
          <motion.div
            animate={{
              x: ropeOffset * 32,
              scale: pullingSide ? 1.015 : 1,
            }}
            transition={{ type: 'spring', stiffness: 180, damping: 16 }}
            className="w-full flex justify-center"
          >
            <UzbekTugIllustration pullingSide={pullingSide} />
          </motion.div>
        </div>

        <div className="max-w-md mx-auto mt-2 relative z-10">
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
            <div
              className="bg-blue-600 transition-all duration-300"
              style={{ width: `${50 - ropeOffset * 10}%` }}
            />
            <div
              className="bg-rose-600 transition-all duration-300"
              style={{ width: `${50 + ropeOffset * 10}%` }}
            />
          </div>
        </div>
      </div>

      {/* Independent Dual-Team Question Panels */}
      {winner ? (
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">G‘olib: {winner}</h3>
          <p className="text-sm text-slate-600 tabular-nums">
            Yakuniy hisob — {leftName}: {scores.left} ball · {rightName}: {scores.right} ball
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="btn-3d inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-4 border-indigo-800 hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta musobaqa
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-5 ${
            teamCount === 1 ? 'grid-cols-1 max-w-2xl mx-auto' : 'grid-cols-1 lg:grid-cols-2'
          }`}
        >
          {/* LEFT TEAM: Independent Question + Independent Lock */}
          <div className="bg-blue-50/80 border-2 border-blue-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-blue-800">
              <span>{leftName} · Savol #{leftState.qIdx + 1}</span>
              {leftState.status === 'correct' && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" /> To‘g‘ri! Arqon tortildi
                </span>
              )}
              {leftState.status === 'wrong' && (
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <XCircle className="w-4 h-4" /> Noto‘g‘ri
                </span>
              )}
            </div>

            <div className="bg-white border border-blue-200 rounded-xl p-4 min-h-[76px] flex items-center">
              <h3 className="text-base font-bold text-slate-900 leading-snug">{leftQ.question}</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {leftQ.options.map((opt, idx) => {
                const isPicked = leftState.selectedOpt === idx;
                const isCorrect = idx === leftQ.correctIndex;
                let btnCls =
                  'bg-white text-slate-800 border border-blue-300 border-b-blue-400 hover:bg-blue-600 hover:text-white';
                if (leftState.selectedOpt !== null) {
                  if (isCorrect) btnCls = 'bg-emerald-600 text-white border-emerald-800';
                  else if (isPicked) btnCls = 'bg-rose-600 text-white border-rose-800';
                  else btnCls = 'bg-white/60 text-slate-400 border-slate-200';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={leftState.selectedOpt !== null}
                    onClick={() => handleLeftAnswer(idx)}
                    className={`btn-3d text-left px-3.5 py-3 rounded-xl border-b-2 text-sm font-medium transition-all cursor-pointer ${btnCls}`}
                  >
                    <span className="font-mono font-bold mr-1.5">
                      {['A', 'B', 'C', 'D'][idx]})
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT TEAM: Completely Different Question + Independent Lock */}
          {teamCount > 1 && (
            <div className="bg-rose-50/80 border-2 border-rose-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-rose-800">
                <span>{rightName} · Savol #{rightState.qIdx + 1}</span>
                {rightState.status === 'correct' && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> To‘g‘ri! Arqon tortildi
                  </span>
                )}
                {rightState.status === 'wrong' && (
                  <span className="inline-flex items-center gap-1 text-rose-700">
                    <XCircle className="w-4 h-4" /> Noto‘g‘ri
                  </span>
                )}
              </div>

              <div className="bg-white border border-rose-200 rounded-xl p-4 min-h-[76px] flex items-center">
                <h3 className="text-base font-bold text-slate-900 leading-snug">{rightQ.question}</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {rightQ.options.map((opt, idx) => {
                  const isPicked = rightState.selectedOpt === idx;
                  const isCorrect = idx === rightQ.correctIndex;
                  let btnCls =
                    'bg-white text-slate-800 border border-rose-300 border-b-rose-400 hover:bg-rose-600 hover:text-white';
                  if (rightState.selectedOpt !== null) {
                    if (isCorrect) btnCls = 'bg-emerald-600 text-white border-emerald-800';
                    else if (isPicked) btnCls = 'bg-rose-700 text-white border-rose-900';
                    else btnCls = 'bg-white/60 text-slate-400 border-slate-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={rightState.selectedOpt !== null}
                      onClick={() => handleRightAnswer(idx)}
                      className={`btn-3d text-left px-3.5 py-3 rounded-xl border-b-2 text-sm font-medium transition-all cursor-pointer ${btnCls}`}
                    >
                      <span className="font-mono font-bold mr-1.5">
                        {['A', 'B', 'C', 'D'][idx]})
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
