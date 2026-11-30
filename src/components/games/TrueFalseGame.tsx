import { useState } from 'react';
import { CheckCircle2, Flame, RotateCcw, Trophy, XCircle } from 'lucide-react';
import type { TeamCount, TrueFalseItem } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface TrueFalseGameProps {
  items: TrueFalseItem[];
  teamCount: TeamCount;
}

export function TrueFalseGame({ items, teamCount }: TrueFalseGameProps) {
  const teams = createTeams(teamCount);
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [finished, setFinished] = useState(false);

  const current = items[idx % items.length];

  const handleChoice = (choice: boolean) => {
    if (picked !== null || finished) return;
    setPicked(choice);
    const isCorrect = choice === current.isTrue;
    if (isCorrect) {
      soundFX.playCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScores((prev) =>
        prev.map((s, i) => (i === turnIdx ? s + 100 + (nextStreak > 1 ? 25 : 0) : s))
      );
    } else {
      soundFX.playWrong();
      setStreak(0);
    }
  };

  const handleNext = () => {
    soundFX.playClick();
    if (idx + 1 >= items.length) {
      soundFX.playFanfare();
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    if (teamCount > 1) setTurnIdx((t) => (t + 1) % teams.length);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setIdx(0);
    setScores(teams.map(() => 0));
    setTurnIdx(0);
    setStreak(0);
    setPicked(null);
    setFinished(false);
  };

  const maxScore = Math.max(...scores);
  const topTeam = teams[scores.indexOf(maxScore)];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((t, i) => (
          <div
            key={t.id}
            className={`bg-white border rounded-xl p-3.5 ${
              i === turnIdx && !finished
                ? 'border-indigo-600 ring-2 ring-indigo-100'
                : 'border-slate-200'
            }`}
          >
            <div className="text-xs text-slate-500">
              {i === turnIdx && !finished ? 'Navbat' : 'Ishtirokchi'}
            </div>
            <div className="font-semibold text-sm text-slate-900 truncate">{t.name}</div>
            <div className="font-mono text-xl font-bold text-indigo-600 tabular-nums">
              {scores[i]}
            </div>
          </div>
        ))}
      </div>

      {finished ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">
            Blits yakunlandi! G‘olib: {topTeam.name}
          </h3>
          <p className="text-sm text-slate-600 tabular-nums">Eng yuqori ball: {maxScore}</p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta o‘ynash
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              Tasdiq {idx + 1} / {items.length}
            </span>
            {streak > 1 && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                <Flame className="w-3.5 h-3.5" />
                {streak} ketma-ket to‘g‘ri
              </span>
            )}
          </div>

          <h3 className="text-xl font-semibold text-slate-900 text-center py-4">
            {current.statement}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
            <button
              type="button"
              disabled={picked !== null}
              onClick={() => handleChoice(true)}
              className={`py-4 px-5 rounded-xl border-2 font-semibold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                picked !== null && current.isTrue
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : picked === true && !current.isTrue
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              To‘g‘ri
            </button>

            <button
              type="button"
              disabled={picked !== null}
              onClick={() => handleChoice(false)}
              className={`py-4 px-5 rounded-xl border-2 font-semibold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                picked !== null && !current.isTrue
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : picked === false && current.isTrue
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100'
              }`}
            >
              <XCircle className="w-5 h-5" />
              Noto‘g‘ri
            </button>
          </div>

          {picked !== null && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-slate-700">
                <strong className="text-slate-900">
                  {picked === current.isTrue ? 'Barakalla!' : 'Izoh:'}
                </strong>{' '}
                {current.explanation}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer shrink-0"
              >
                {idx + 1 >= items.length ? 'Natijani ko‘rish' : 'Keyingi savol'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
