import { useMemo, useState } from 'react';
import { HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import type { FillBlankItem, TeamCount } from '../../types';
import { createTeams, shuffleArray } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface FillBlanksGameProps {
  items: FillBlankItem[];
  teamCount: TeamCount;
}

export function FillBlanksGame({ items, teamCount }: FillBlanksGameProps) {
  const teams = createTeams(teamCount);
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [pickedWord, setPickedWord] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const current = items[idx % items.length];

  const options = useMemo(() => {
    const all = [current.blankAnswer, ...current.distractors.slice(0, 3)];
    return shuffleArray(all);
  }, [current]);

  const handleSelectWord = (word: string) => {
    if (pickedWord !== null || finished) return;
    setPickedWord(word);
    const isCorrect =
      word.trim().toLowerCase() === current.blankAnswer.trim().toLowerCase();
    if (isCorrect) {
      soundFX.playCorrect();
      setScores((prev) => prev.map((s, i) => (i === turnIdx ? s + 100 : s)));
    } else {
      soundFX.playWrong();
    }

    setTimeout(() => {
      if (idx + 1 >= items.length) {
        soundFX.playFanfare();
        setFinished(true);
      } else {
        setIdx((i) => i + 1);
        setPickedWord(null);
        setShowHint(false);
        if (teamCount > 1) setTurnIdx((t) => (t + 1) % teams.length);
      }
    }, 1300);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setIdx(0);
    setScores(teams.map(() => 0));
    setTurnIdx(0);
    setPickedWord(null);
    setShowHint(false);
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
            Topshiriq tugadi! G‘olib: {topTeam.name}
          </h3>
          <p className="text-sm text-slate-600 tabular-nums">Ball: {maxScore}</p>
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
              Jumla {idx + 1} / {items.length}
            </span>
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="inline-flex items-center gap-1 text-indigo-600 hover:underline cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Yordam ko‘rish
            </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-lg md:text-xl leading-relaxed text-slate-900 font-medium text-center">
            {current.sentenceBefore}{' '}
            <span
              className={`inline-block min-w-[120px] px-3 py-0.5 mx-1 rounded-lg border-b-2 font-bold ${
                pickedWord === null
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-400'
                  : pickedWord.toLowerCase() === current.blankAnswer.toLowerCase()
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                  : 'bg-rose-50 border-rose-500 text-rose-700'
              }`}
            >
              {pickedWord || '________'}
            </span>{' '}
            {current.sentenceAfter}
          </div>

          {showHint && (
            <div className="text-xs text-center text-amber-800 bg-amber-50 border border-amber-200 rounded-lg py-2 px-3">
              Yordam: {current.hint}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
            {options.map((word, i) => {
              const isCorrect =
                word.trim().toLowerCase() === current.blankAnswer.trim().toLowerCase();
              const isPicked = pickedWord === word;
              let cls =
                'bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50';
              if (pickedWord !== null) {
                if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
              }
              return (
                <button
                  key={i}
                  type="button"
                  disabled={pickedWord !== null}
                  onClick={() => handleSelectWord(word)}
                  className={`px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${cls}`}
                >
                  {word}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
