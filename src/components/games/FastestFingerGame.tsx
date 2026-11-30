import { useEffect, useState } from 'react';
import { BellRing, RotateCcw, Timer, Trophy } from 'lucide-react';
import type { QuizQuestion, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface FastestFingerGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
}

export function FastestFingerGame({ questions, teamCount }: FastestFingerGameProps) {
  const teams = createTeams(teamCount);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(12);
  const [buzzedTeam, setBuzzedTeam] = useState<number | null>(teamCount === 1 ? 0 : null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const currentQ = questions[qIdx % questions.length];

  useEffect(() => {
    if (finished || selectedOpt !== null) return;
    if (timeLeft <= 0) {
      soundFX.playWrong();
      const timer = setTimeout(() => advanceQuestion(), 1200);
      return () => clearTimeout(timer);
    }
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 4 && t > 1) soundFX.playTick();
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, finished, selectedOpt, qIdx]);

  useEffect(() => {
    if (teamCount === 1 || finished || buzzedTeam !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= teams.length) {
        soundFX.playClick();
        setBuzzedTeam(n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [teamCount, finished, buzzedTeam, teams.length]);

  const advanceQuestion = () => {
    if (qIdx + 1 >= questions.length) {
      soundFX.playFanfare();
      setFinished(true);
      return;
    }
    setQIdx((i) => i + 1);
    setTimeLeft(12);
    setBuzzedTeam(teamCount === 1 ? 0 : null);
    setSelectedOpt(null);
  };

  const handleAnswer = (optIdx: number) => {
    if (buzzedTeam === null || selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    if (optIdx === currentQ.correctIndex) {
      soundFX.playCorrect();
      const speedBonus = 100 + timeLeft * 15;
      setScores((prev) =>
        prev.map((s, idx) => (idx === buzzedTeam ? s + speedBonus : s))
      );
    } else {
      soundFX.playWrong();
    }
    setTimeout(() => advanceQuestion(), 1300);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setScores(teams.map(() => 0));
    setQIdx(0);
    setTimeLeft(12);
    setBuzzedTeam(teamCount === 1 ? 0 : null);
    setSelectedOpt(null);
    setFinished(false);
  };

  const topScore = Math.max(...scores);
  const winner = teams[scores.indexOf(topScore)];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((t, idx) => (
          <div
            key={t.id}
            className={`bg-white border rounded-xl p-3.5 ${
              buzzedTeam === idx ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200'
            }`}
          >
            <div className="text-xs text-slate-500">Tugma [{idx + 1}]</div>
            <div className="font-semibold text-sm text-slate-900 truncate">{t.name}</div>
            <div className="font-mono text-xl font-bold text-indigo-600 mt-1 tabular-nums">
              {scores[idx]}
            </div>
          </div>
        ))}
      </div>

      {finished ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">Tezkor raund g‘olibi: {winner.name}</h3>
          <p className="text-sm text-slate-600 tabular-nums">Jami ball: {topScore}</p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta boshlash
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Savol {qIdx + 1} / {questions.length}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3 py-1 rounded-lg ${
                timeLeft <= 4 ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              <Timer className="w-4 h-4" />
              {timeLeft} soniya
            </span>
          </div>

          <h3 className="text-xl font-semibold text-slate-900">{currentQ.question}</h3>

          {buzzedTeam === null ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
              <p className="text-sm text-slate-600 text-center">
                Birinchi bo‘lib javob bermoqchi bo‘lgan jamoa tugmasini bosing (yoki klaviaturada 1–{teams.length} raqamini bosing):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {teams.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      setBuzzedTeam(idx);
                    }}
                    className={`py-4 px-4 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer ${t.accentBg}`}
                  >
                    <BellRing className="w-4 h-4" />
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-indigo-700">
                Javob beruvchi: {teams[buzzedTeam].name}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => {
                  const isCorrect = idx === currentQ.correctIndex;
                  const isPicked = selectedOpt === idx;
                  let cls =
                    'bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50 hover:border-indigo-300';
                  if (selectedOpt !== null) {
                    if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                    else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedOpt !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${cls}`}
                    >
                      <span className="font-mono font-semibold mr-2">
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
