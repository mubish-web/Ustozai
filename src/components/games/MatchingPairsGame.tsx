import { useMemo, useState } from 'react';
import { Check, RotateCcw, Trophy } from 'lucide-react';
import type { MatchingPair, TeamCount } from '../../types';
import { createTeams, shuffleArray } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface MatchingPairsGameProps {
  pairs: MatchingPair[];
  teamCount: TeamCount;
}

export function MatchingPairsGame({ pairs, teamCount }: MatchingPairsGameProps) {
  const teams = createTeams(teamCount);
  const activePairs = pairs.slice(0, 8);
  const shuffledDefs = useMemo(() => shuffleArray(activePairs), [pairs]);

  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  const isComplete = matchedIds.length === activePairs.length;

  const handleSelectDef = (defId: string) => {
    if (!selectedTermId || matchedIds.includes(defId)) return;

    if (selectedTermId === defId) {
      soundFX.playCorrect();
      const nextMatched = [...matchedIds, defId];
      setMatchedIds(nextMatched);
      setScores((prev) => prev.map((s, idx) => (idx === turnIdx ? s + 100 : s)));
      setSelectedTermId(null);
      if (nextMatched.length === activePairs.length) {
        soundFX.playFanfare();
      }
    } else {
      soundFX.playWrong();
      setWrongFlash(defId);
      setTimeout(() => {
        setWrongFlash(null);
        setSelectedTermId(null);
        if (teamCount > 1) setTurnIdx((t) => (t + 1) % teams.length);
      }, 650);
    }
  };

  const handleRestart = () => {
    soundFX.playClick();
    setMatchedIds([]);
    setSelectedTermId(null);
    setScores(teams.map(() => 0));
    setTurnIdx(0);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((t, idx) => (
          <div
            key={t.id}
            className={`bg-white border rounded-xl p-3.5 ${
              idx === turnIdx && !isComplete ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200'
            }`}
          >
            <div className="text-xs text-slate-500">
              {idx === turnIdx && !isComplete ? 'Navbat' : 'Ishtirokchi'}
            </div>
            <div className="font-semibold text-sm text-slate-900 truncate">{t.name}</div>
            <div className="font-mono text-xl font-bold text-indigo-600 tabular-nums">
              {scores[idx]}
            </div>
          </div>
        ))}
      </div>

      {isComplete ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">Barcha juftliklar topildi!</h3>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Terms */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-500 mb-3">
              1. Atama / Tushunchani tanlang
            </h4>
            {activePairs.map((p) => {
              const isMatched = matchedIds.includes(p.id);
              const isSelected = selectedTermId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isMatched}
                  onClick={() => {
                    soundFX.playClick();
                    setSelectedTermId(p.id);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    isMatched
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 opacity-65'
                      : isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50'
                  }`}
                >
                  <span>{p.term}</span>
                  {isMatched && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Right: Definitions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-500 mb-3">
              2. Mos ta’rifni bosing
            </h4>
            {shuffledDefs.map((p) => {
              const isMatched = matchedIds.includes(p.id);
              const isWrong = wrongFlash === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isMatched || !selectedTermId}
                  onClick={() => handleSelectDef(p.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                    isMatched
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 opacity-65'
                      : isWrong
                      ? 'bg-rose-50 border-rose-500 text-rose-900'
                      : selectedTermId
                      ? 'bg-white border-slate-300 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {p.definition}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
