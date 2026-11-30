import { useState } from 'react';
import { BarChart3, PhoneCall, RotateCcw, Split, Trophy } from 'lucide-react';
import type { QuizQuestion } from '../../types';
import { soundFX } from '../../utils/sound';

interface MillionaireGameProps {
  questions: QuizQuestion[];
}

const PRIZE_LADDER = [
  '100 000',
  '200 000',
  '300 000',
  '500 000',
  '1 000 000',
  '2 000 000',
  '4 000 000',
  '8 000 000',
  '16 000 000',
  '50 000 000',
];

export function MillionaireGame({ questions }: MillionaireGameProps) {
  const totalSteps = Math.min(10, questions.length);
  const activeLadder = PRIZE_LADDER.slice(0, totalSteps);

  const [step, setStep] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [used5050, setUsed5050] = useState(false);
  const [hiddenOpts, setHiddenOpts] = useState<number[]>([]);
  const [usedAudience, setUsedAudience] = useState(false);
  const [audiencePoll, setAudiencePoll] = useState<number[] | null>(null);
  const [usedPhone, setUsedPhone] = useState(false);
  const [phoneHint, setPhoneHint] = useState<string | null>(null);

  const currentQ = questions[step % questions.length];

  const handle5050 = () => {
    if (used5050 || selectedOpt !== null) return;
    soundFX.playClick();
    setUsed5050(true);
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQ.correctIndex);
    const shuffled = wrongIndices.sort(() => Math.random() - 0.5);
    setHiddenOpts(shuffled.slice(0, 2));
  };

  const handleAudience = () => {
    if (usedAudience || selectedOpt !== null) return;
    soundFX.playClick();
    setUsedAudience(true);
    const poll = [10, 10, 10, 10];
    poll[currentQ.correctIndex] = 62;
    let rem = 100 - 62;
    for (let i = 0; i < 4; i++) {
      if (i === currentQ.correctIndex) continue;
      const val = i === 3 ? rem : Math.floor(Math.random() * rem);
      poll[i] = val;
      rem -= val;
    }
    if (rem > 0) poll[currentQ.correctIndex] += rem;
    setAudiencePoll(poll);
  };

  const handlePhone = () => {
    if (usedPhone || selectedOpt !== null) return;
    soundFX.playClick();
    setUsedPhone(true);
    const letter = ['A', 'B', 'C', 'D'][currentQ.correctIndex];
    setPhoneHint(
      `Do‘stingiz maslahati: "Menimcha to‘g‘ri javob ${letter} varianti. Sababi: ${currentQ.explanation}"`
    );
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null || hiddenOpts.includes(optIdx)) return;
    setSelectedOpt(optIdx);

    if (optIdx === currentQ.correctIndex) {
      soundFX.playCorrect();
      setTimeout(() => {
        if (step + 1 >= totalSteps) {
          soundFX.playFanfare();
          setStatus('won');
        } else {
          setStep((s) => s + 1);
          setSelectedOpt(null);
          setHiddenOpts([]);
          setAudiencePoll(null);
          setPhoneHint(null);
        }
      }, 1300);
    } else {
      soundFX.playWrong();
      setTimeout(() => {
        setStatus('lost');
      }, 1300);
    }
  };

  const handleRestart = () => {
    soundFX.playClick();
    setStep(0);
    setSelectedOpt(null);
    setStatus('playing');
    setUsed5050(false);
    setHiddenOpts([]);
    setUsedAudience(false);
    setAudiencePoll(null);
    setUsedPhone(false);
    setPhoneHint(null);
  };

  return (
    <div className="bg-slate-950 text-white rounded-xl p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Broadcast Stage */}
      <div className="lg:col-span-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-mono text-amber-300 tabular-nums">
            Bosqich {step + 1} / {totalSteps} · Mukofot: {activeLadder[step]} so‘m
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={used5050 || status !== 'playing'}
              onClick={handle5050}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-indigo-400/50 bg-indigo-900/60 hover:bg-indigo-800 disabled:opacity-35 cursor-pointer"
            >
              <Split className="w-3.5 h-3.5" />
              50/50
            </button>
            <button
              type="button"
              disabled={usedAudience || status !== 'playing'}
              onClick={handleAudience}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-indigo-400/50 bg-indigo-900/60 hover:bg-indigo-800 disabled:opacity-35 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Zal yordami
            </button>
            <button
              type="button"
              disabled={usedPhone || status !== 'playing'}
              onClick={handlePhone}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-indigo-400/50 bg-indigo-900/60 hover:bg-indigo-800 disabled:opacity-35 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Qo‘ng‘iroq
            </button>
          </div>
        </div>

        {status !== 'playing' ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-4">
            <Trophy
              className={`w-12 h-12 mx-auto ${
                status === 'won' ? 'text-amber-400' : 'text-slate-400'
              }`}
            />
            <h3 className="text-2xl font-bold">
              {status === 'won'
                ? `Tabriklaymiz! Siz ${activeLadder[totalSteps - 1]} so‘m yutdingiz!`
                : `O‘yin tugadi! Erishilgan pog‘ona: ${step > 0 ? activeLadder[step - 1] : '0'} so‘m`}
            </h3>
            <p className="text-sm text-slate-300">{currentQ.explanation}</p>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Qayta o‘ynash
            </button>
          </div>
        ) : (
          <>
            <div className="bg-slate-900 border border-indigo-500/40 rounded-xl p-6 text-center">
              <h3 className="text-lg md:text-xl font-semibold leading-snug">
                {currentQ.question}
              </h3>
            </div>

            {audiencePoll && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-4 gap-3">
                {audiencePoll.map((pct, i) => (
                  <div key={i} className="text-center space-y-1">
                    <div className="h-16 bg-slate-800 rounded-md flex items-end justify-center p-1">
                      <div
                        className="w-full bg-indigo-500 rounded-sm"
                        style={{ height: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                    <div className="text-xs font-mono text-slate-300 tabular-nums">
                      {['A', 'B', 'C', 'D'][i]}: {pct}%
                    </div>
                  </div>
                ))}
              </div>
            )}

            {phoneHint && (
              <div className="bg-indigo-950 border border-indigo-700 rounded-xl p-4 text-sm text-indigo-100">
                {phoneHint}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentQ.options.map((opt, idx) => {
                const isHidden = hiddenOpts.includes(idx);
                const isCorrect = idx === currentQ.correctIndex;
                const isPicked = selectedOpt === idx;
                let cls =
                  'bg-slate-900 border-slate-700 text-slate-100 hover:border-amber-400 hover:bg-slate-800';
                if (selectedOpt !== null) {
                  if (isCorrect) cls = 'bg-emerald-600 border-emerald-400 text-white font-semibold';
                  else if (isPicked) cls = 'bg-rose-600 border-rose-400 text-white';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isHidden || selectedOpt !== null}
                    onClick={() => handleAnswer(idx)}
                    className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isHidden ? 'opacity-15 cursor-not-allowed' : cls
                    }`}
                  >
                    <span className="font-mono text-amber-400 font-bold mr-2">
                      {['A', 'B', 'C', 'D'][idx]}:
                    </span>
                    {isHidden ? '---' : opt}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Prize Ladder */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1.5">
        <div className="text-xs font-semibold text-slate-400 mb-2 px-2">Yutuq zinapoyasi</div>
        {[...activeLadder].reverse().map((prize, revIdx) => {
          const actualIdx = activeLadder.length - 1 - revIdx;
          const isCurrent = actualIdx === step && status === 'playing';
          const isPassed = actualIdx < step || status === 'won';
          const isCheckpoint = actualIdx === 4 || actualIdx === totalSteps - 1;
          return (
            <div
              key={actualIdx}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums ${
                isCurrent
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : isPassed
                  ? 'bg-emerald-900/40 text-emerald-300'
                  : isCheckpoint
                  ? 'text-amber-300 font-semibold'
                  : 'text-slate-400'
              }`}
            >
              <span>{actualIdx + 1}</span>
              <span>{prize} so‘m</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
