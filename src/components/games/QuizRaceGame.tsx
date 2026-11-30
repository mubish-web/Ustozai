import { useEffect, useMemo, useState } from 'react';
import { Clock, Flag, Rocket, RotateCcw, Trophy } from 'lucide-react';
import type { GameTimerSeconds, QuizQuestion, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface QuizRaceGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
  timeLimitSeconds: GameTimerSeconds;
}

export function QuizRaceGame({ questions, teamCount, timeLimitSeconds }: QuizRaceGameProps) {
  const baseTeams = createTeams(teamCount);
  const racers =
    teamCount === 1
      ? [
          ...baseTeams,
          {
            id: 1,
            name: 'AI Poygachi',
            accentBg: 'bg-slate-700',
            accentText: 'text-slate-700',
            accentBorder: 'border-slate-300',
            barColor: '#475569',
          },
        ]
      : baseTeams;

  // Give each team its own distinct non-overlapping question pool
  const teamPools = useMemo(() => {
    return racers.map((_, rIdx) => {
      const slice = questions.filter((__, qIdx) => qIdx % racers.length === rIdx);
      return slice.length > 0 ? slice : questions;
    });
  }, [questions, racers.length]);

  const targetSteps = 5;
  const [steps, setSteps] = useState<number[]>(() => racers.map(() => 0));
  const [teamQIndices, setTeamQIndices] = useState<number[]>(() => racers.map(() => 0));
  const [teamSelected, setTeamSelected] = useState<(number | null)[]>(() =>
    racers.map(() => null)
  );
  const [timeLeft, setTimeLeft] = useState<number>(timeLimitSeconds);
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
    setTimeLeft(timeLimitSeconds);
  }, [timeLimitSeconds]);

  useEffect(() => {
    if (winner || timeLimitSeconds === 0) return;
    if (timeLeft <= 0) {
      soundFX.playFanfare();
      const maxStep = Math.max(...steps);
      setWinner(racers[steps.indexOf(maxStep)].name);
      return;
    }
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, timeLimitSeconds, winner, steps, racers]);

  const formatClock = (secs: number) => {
    if (timeLimitSeconds === 0) return 'Cheksiz';
    const mins = Math.floor(Math.max(0, secs) / 60);
    const rem = Math.max(0, secs) % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleRestart = () => {
    soundFX.playClick();
    setSteps(racers.map(() => 0));
    setTeamQIndices(racers.map(() => 0));
    setTeamSelected(racers.map(() => null));
    setTimeLeft(timeLimitSeconds);
    setWinner(null);
  };

  // Independent answer per team — answering on one team never interrupts another team
  const handleTeamAnswer = (rIdx: number, optIdx: number) => {
    if (teamSelected[rIdx] !== null || winner) return;
    const pool = teamPools[rIdx];
    const q = pool[teamQIndices[rIdx] % pool.length];
    const isCorrect = optIdx === q.correctIndex;

    setTeamSelected((prev) => prev.map((v, idx) => (idx === rIdx ? optIdx : v)));

    if (isCorrect) {
      soundFX.playCorrect();
      setSteps((prev) => {
        const next = prev.map((s, idx) => (idx === rIdx ? s + 1 : s));
        if (next[rIdx] >= targetSteps) {
          setTimeout(() => {
            soundFX.playFanfare();
            setWinner(racers[rIdx].name);
          }, 450);
        }
        return next;
      });
    } else {
      soundFX.playWrong();
      if (teamCount === 1) {
        setSteps((prev) => {
          const next = prev.map((s, idx) => (idx === 1 ? s + 1 : s));
          if (next[1] >= targetSteps) {
            setTimeout(() => {
              soundFX.playFanfare();
              setWinner(racers[1].name);
            }, 450);
          }
          return next;
        });
      }
    }

    setTimeout(() => {
      setTeamQIndices((prev) => prev.map((qIdx, idx) => (idx === rIdx ? qIdx + 1 : qIdx)));
      setTeamSelected((prev) => prev.map((v, idx) => (idx === rIdx ? null : v)));
    }, 650);
  };

  const playableRacers = teamCount === 1 ? [racers[0]] : racers;

  return (
    <div className="space-y-6">
      {/* Race Track */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <span>Start chizig‘i · Har bir jamoa alohida savollarga javob beradi</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono font-bold text-sky-300 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {formatClock(timeLeft)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Flag className="w-3.5 h-3.5" />
              Marra ({targetSteps} qadam)
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {racers.map((racer, idx) => {
            const pct = Math.min(100, Math.round((steps[idx] / targetSteps) * 100));
            return (
              <div key={racer.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-white">{racer.name}</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {steps[idx]} / {targetSteps}
                  </span>
                </div>
                <div className="h-9 bg-slate-800 rounded-lg border border-slate-700 relative overflow-hidden flex items-center px-2">
                  <div
                    className="h-full absolute left-0 top-0 opacity-25 transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: racer.barColor }}
                  />
                  <div
                    className="relative z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-white transition-all duration-500"
                    style={{
                      backgroundColor: racer.barColor,
                      transform: `translateX(${Math.min(82, pct * 0.82)}%)`,
                    }}
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {winner ? (
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">Marraga birinchi keldi: {winner}</h3>
          <button
            type="button"
            onClick={handleRestart}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta poyga
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-4 ${
            playableRacers.length === 1
              ? 'grid-cols-1 max-w-2xl mx-auto'
              : playableRacers.length === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {playableRacers.map((racer, rIdx) => {
            const pool = teamPools[rIdx];
            const q = pool[teamQIndices[rIdx] % pool.length];
            const picked = teamSelected[rIdx];
            return (
              <div
                key={racer.id}
                className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-bold ${racer.accentText}`}>{racer.name}</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    Savol #{teamQIndices[rIdx] + 1}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 min-h-[48px]">{q.question}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = oIdx === q.correctIndex;
                    const isPicked = picked === oIdx;
                    let cls =
                      'bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50 hover:border-indigo-300';
                    if (picked !== null) {
                      if (isCorrect)
                        cls = 'bg-emerald-600 border-emerald-800 text-white font-semibold';
                      else if (isPicked) cls = 'bg-rose-600 border-rose-800 text-white';
                      else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => handleTeamAnswer(rIdx, oIdx)}
                        className={`btn-3d text-left px-3 py-2.5 rounded-xl border border-b-2 text-xs font-medium transition-colors cursor-pointer ${cls}`}
                      >
                        <span className="font-mono font-bold mr-1">
                          {['A', 'B', 'C', 'D'][oIdx]})
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
