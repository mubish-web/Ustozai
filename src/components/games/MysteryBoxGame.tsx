import { useMemo, useState } from 'react';
import { ArrowLeftRight, Gift, LockOpen, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { QuizQuestion, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface MysteryBoxGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
}

type BoxContent =
  | { kind: 'question'; question: QuizQuestion }
  | { kind: 'bonus'; points: number }
  | { kind: 'double' }
  | { kind: 'swap' }
  | { kind: 'trap'; points: number };

export function MysteryBoxGame({ questions, teamCount }: MysteryBoxGameProps) {
  const teams = createTeams(teamCount);
  const boxCount = 12;

  const boxes = useMemo<BoxContent[]>(() => {
    const items: BoxContent[] = [];
    for (let i = 0; i < boxCount; i++) {
      if (i === 2) items.push({ kind: 'bonus', points: 250 });
      else if (i === 5) items.push({ kind: 'double' });
      else if (i === 8 && teamCount > 1) items.push({ kind: 'swap' });
      else if (i === 10) items.push({ kind: 'trap', points: 100 });
      else items.push({ kind: 'question', question: questions[i % questions.length] });
    }
    return items.sort(() => Math.random() - 0.5);
  }, [questions, teamCount]);

  const [opened, setOpened] = useState<number[]>([]);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [activeBoxIdx, setActiveBoxIdx] = useState<number | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [eventBanner, setEventBanner] = useState<string>(
    'Xazina sandiqlaridan birini tanlang!'
  );

  const allOpened = opened.length === boxCount && activeBoxIdx === null;

  const handleOpenBox = (idx: number) => {
    if (opened.includes(idx) || activeBoxIdx !== null) return;
    soundFX.playClick();
    const box = boxes[idx];
    setOpened((prev) => [...prev, idx]);

    if (box.kind === 'question') {
      setActiveBoxIdx(idx);
      setSelectedOpt(null);
      setEventBanner(`${teams[turnIdx].name} uchun savol ochildi!`);
      return;
    }

    if (box.kind === 'bonus') {
      soundFX.playCorrect();
      setScores((prev) => prev.map((s, i) => (i === turnIdx ? s + box.points : s)));
      setEventBanner(`Omad! ${teams[turnIdx].name} +${box.points} bonus ball oldi.`);
    } else if (box.kind === 'double') {
      soundFX.playFanfare();
      setScores((prev) =>
        prev.map((s, i) => (i === turnIdx ? (s === 0 ? 300 : s * 2) : s))
      );
      setEventBanner(`Super! ${teams[turnIdx].name} ballari 2 barobar ko‘paydi!`);
    } else if (box.kind === 'swap') {
      soundFX.playTick();
      const targetIdx = (turnIdx + 1) % teams.length;
      setScores((prev) => {
        const copy = [...prev];
        [copy[turnIdx], copy[targetIdx]] = [copy[targetIdx], copy[turnIdx]];
        return copy;
      });
      setEventBanner(
        `Kutilmagan almashuv! ${teams[turnIdx].name} va ${teams[targetIdx].name} ballari almashdi!`
      );
    } else if (box.kind === 'trap') {
      soundFX.playWrong();
      setScores((prev) =>
        prev.map((s, i) => (i === turnIdx ? Math.max(0, s - box.points) : s))
      );
      setEventBanner(`Tuzoq! ${teams[turnIdx].name} ${box.points} ball yo‘qotdi.`);
    }

    if (teamCount > 1) {
      setTurnIdx((t) => (t + 1) % teams.length);
    }
  };

  const handleAnswerQuestion = (optIdx: number) => {
    if (activeBoxIdx === null || selectedOpt !== null) return;
    const box = boxes[activeBoxIdx];
    if (box.kind !== 'question') return;
    setSelectedOpt(optIdx);

    if (optIdx === box.question.correctIndex) {
      soundFX.playCorrect();
      setScores((prev) =>
        prev.map((s, i) => (i === turnIdx ? s + box.question.points : s))
      );
      setEventBanner(`To‘g‘ri! +${box.question.points} ball qo‘shildi.`);
    } else {
      soundFX.playWrong();
      setEventBanner(`Noto‘g‘ri! ${box.question.explanation}`);
    }

    setTimeout(() => {
      setActiveBoxIdx(null);
      setSelectedOpt(null);
      if (teamCount > 1) setTurnIdx((t) => (t + 1) % teams.length);
    }, 1300);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setOpened([]);
    setScores(teams.map(() => 0));
    setTurnIdx(0);
    setActiveBoxIdx(null);
    setSelectedOpt(null);
    setEventBanner('Yangi xazina o‘yini boshlandi!');
  };

  const activeBox = activeBoxIdx !== null ? boxes[activeBoxIdx] : null;
  const maxScore = Math.max(...scores);
  const topTeam = teams[scores.indexOf(maxScore)];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((t, idx) => (
          <div
            key={t.id}
            className={`bg-white border rounded-xl p-3.5 ${
              idx === turnIdx && !allOpened
                ? 'border-indigo-600 ring-2 ring-indigo-100'
                : 'border-slate-200'
            }`}
          >
            <div className="text-xs text-slate-500">
              {idx === turnIdx && !allOpened ? 'Tanlayapti' : 'Ishtirokchi'}
            </div>
            <div className="font-semibold text-sm text-slate-900 truncate">{t.name}</div>
            <div className="font-mono text-xl font-bold text-indigo-600 tabular-nums">
              {scores[idx]}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 text-sm font-medium text-indigo-950 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
        <span>{eventBanner}</span>
      </div>

      {allOpened ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">
            Barcha sandiqlar ochildi! G‘olib: {topTeam.name}
          </h3>
          <p className="text-sm text-slate-600 tabular-nums">Natija: {maxScore} ball</p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta o‘ynash
          </button>
        </div>
      ) : activeBox && activeBox.kind === 'question' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="text-xs font-mono text-indigo-600 tabular-nums">
            Sandiq #{activeBoxIdx! + 1} · {activeBox.question.points} ball
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            {activeBox.question.question}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeBox.question.options.map((opt, idx) => {
              const isCorrect = idx === activeBox.question.correctIndex;
              const isPicked = selectedOpt === idx;
              let cls =
                'bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50 hover:border-indigo-300';
              if (selectedOpt !== null) {
                if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOpt !== null}
                  onClick={() => handleAnswerQuestion(idx)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${cls}`}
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
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3.5">
          {boxes.map((box, idx) => {
            const isOpened = opened.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={isOpened}
                onClick={() => handleOpenBox(idx)}
                className={`h-28 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                  isOpened
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                    : 'bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-700 shadow-sm cursor-pointer'
                }`}
              >
                {isOpened ? (
                  <>
                    {box.kind === 'swap' ? (
                      <ArrowLeftRight className="w-5 h-5" />
                    ) : (
                      <LockOpen className="w-5 h-5" />
                    )}
                    <span className="text-xs font-medium">Ochildi</span>
                  </>
                ) : (
                  <>
                    <Gift className="w-6 h-6" />
                    <span className="font-mono font-bold text-lg tabular-nums">#{idx + 1}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
