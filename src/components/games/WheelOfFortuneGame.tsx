import { useState } from 'react';
import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { QuizQuestion, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface WheelOfFortuneGameProps {
  questions: QuizQuestion[];
  teamCount: TeamCount;
}

interface WheelSegment {
  label: string;
  type: 'points' | 'double' | 'bankrupt' | 'bonus';
  value: number;
  color: string;
}

const SEGMENTS: WheelSegment[] = [
  { label: '100', type: 'points', value: 100, color: '#4F46E5' },
  { label: '300', type: 'points', value: 300, color: '#0284C7' },
  { label: '2x Ball', type: 'double', value: 200, color: '#059669' },
  { label: '200', type: 'points', value: 200, color: '#7C3AED' },
  { label: 'Bankrot', type: 'bankrupt', value: 0, color: '#DC2626' },
  { label: '500', type: 'points', value: 500, color: '#D97706' },
  { label: '150', type: 'points', value: 150, color: '#2563EB' },
  { label: 'Bonus +250', type: 'bonus', value: 250, color: '#0D9488' },
];

export function WheelOfFortuneGame({ questions, teamCount }: WheelOfFortuneGameProps) {
  const teams = createTeams(teamCount);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedSegment, setLandedSegment] = useState<WheelSegment | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Charxpalakni aylantiring va savolga javob bering!'
  );
  const [roundsPlayed, setRoundsPlayed] = useState(0);

  const isFinished = roundsPlayed >= questions.length;
  const currentQ = questions[qIdx % questions.length];

  const handleSpin = () => {
    if (spinning || landedSegment || isFinished) return;
    soundFX.playClick();
    setSpinning(true);
    setSelectedOpt(null);

    const segIndex = Math.floor(Math.random() * SEGMENTS.length);
    const sliceDeg = 360 / SEGMENTS.length;
    // Pointer is at top (0 deg). Align target slice center with top.
    const extraTurns = 5 * 360;
    const targetAngle = 360 - (segIndex * sliceDeg + sliceDeg / 2);
    const nextRotation = rotation - (rotation % 360) + extraTurns + targetAngle;

    setRotation(nextRotation);

    setTimeout(() => {
      setSpinning(false);
      const seg = SEGMENTS[segIndex];
      if (seg.type === 'bankrupt') {
        soundFX.playWrong();
        setScores((prev) => prev.map((s, idx) => (idx === turnIdx ? 0 : s)));
        setStatusMessage(`${teams[turnIdx].name} "Bankrot"ga tushdi! Ballar nolga tushdi.`);
        setRoundsPlayed((r) => r + 1);
        setTurnIdx((t) => (t + 1) % teams.length);
      } else {
        soundFX.playTick();
        setLandedSegment(seg);
        setStatusMessage(
          `Sektor: ${seg.label}! ${teams[turnIdx].name} uchun savol ochildi.`
        );
      }
    }, 2800);
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null || !landedSegment) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === currentQ.correctIndex;

    if (isCorrect) {
      soundFX.playCorrect();
      setScores((prev) =>
        prev.map((s, idx) => {
          if (idx !== turnIdx) return s;
          if (landedSegment.type === 'double') return s === 0 ? 200 : s * 2;
          return s + landedSegment.value;
        })
      );
      setStatusMessage(`Barakalla! ${teams[turnIdx].name} ballarga ega bo‘ldi.`);
    } else {
      soundFX.playWrong();
      setStatusMessage(`Xato javob! ${currentQ.explanation}`);
    }

    setTimeout(() => {
      setLandedSegment(null);
      setSelectedOpt(null);
      setQIdx((i) => i + 1);
      setRoundsPlayed((r) => r + 1);
      setTurnIdx((t) => (t + 1) % teams.length);
    }, 1500);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setScores(teams.map(() => 0));
    setTurnIdx(0);
    setLandedSegment(null);
    setSelectedOpt(null);
    setQIdx(0);
    setRoundsPlayed(0);
    setStatusMessage('Yangi o‘yin boshlandi! Charxpalakni aylantiring.');
  };

  const maxScore = Math.max(...scores);
  const topTeam = teams[scores.indexOf(maxScore)];

  return (
    <div className="space-y-6">
      {/* Teams Scoreboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((team, idx) => (
          <div
            key={team.id}
            className={`bg-white border rounded-xl p-3.5 transition-colors ${
              idx === turnIdx && !isFinished
                ? 'border-indigo-600 ring-2 ring-indigo-100'
                : 'border-slate-200'
            }`}
          >
            <div className="text-xs font-medium text-slate-500">
              {idx === turnIdx && !isFinished ? 'Navbatdagi jamoa' : 'Ishtirokchi'}
            </div>
            <div className="font-semibold text-sm text-slate-900 mt-0.5 truncate">
              {team.name}
            </div>
            <div className="font-mono text-xl font-bold text-indigo-600 mt-1 tabular-nums">
              {scores[idx]} ball
            </div>
          </div>
        ))}
      </div>

      {isFinished ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
          <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
          <h3 className="text-2xl font-bold text-slate-900">
            O‘yin yakunlandi! G‘olib: {topTeam.name}
          </h3>
          <p className="text-sm text-slate-600 tabular-nums">Eng yuqori natija: {maxScore} ball</p>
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Wheel Stage */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center">
            <div className="relative w-64 h-64 md:w-72 md:h-72 mb-5">
              {/* Top Pointer */}
              <div
                className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-slate-900"
                aria-hidden="true"
              />
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full drop-shadow-md"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 2.8s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
                }}
              >
                {SEGMENTS.map((seg, i) => {
                  const angle = 360 / SEGMENTS.length;
                  const startDeg = i * angle - 90;
                  const endDeg = startDeg + angle;
                  const startRad = (startDeg * Math.PI) / 180;
                  const endRad = (endDeg * Math.PI) / 180;
                  const x1 = 100 + 96 * Math.cos(startRad);
                  const y1 = 100 + 96 * Math.sin(startRad);
                  const x2 = 100 + 96 * Math.cos(endRad);
                  const y2 = 100 + 96 * Math.sin(endRad);
                  const textAngle = startDeg + angle / 2;

                  return (
                    <g key={i}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 96 96 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.color}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x="100"
                        y="100"
                        fill="#FFFFFF"
                        fontSize="9.5"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textAngle}, 100, 100) translate(62, 0)`}
                      >
                        {seg.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="16" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
              </svg>
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || Boolean(landedSegment)}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {spinning ? 'Aylanmoqda...' : 'Charxpalakni aylantirish'}
            </button>
            <p className="text-xs text-slate-500 mt-3 text-center tabular-nums">
              Raund {roundsPlayed + 1} / {questions.length}
            </p>
          </div>

          {/* Question & Status Panel */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5 min-h-[340px] flex flex-col justify-center">
            <div className="text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-2.5">
              {statusMessage}
            </div>

            {landedSegment ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900">{currentQ.question}</h3>
                <div className="grid grid-cols-1 gap-2.5">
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
                        className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${cls}`}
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
              <div className="text-center py-8 text-slate-500 text-sm">
                Savol ochilishi uchun chap tarafdagi <strong>Charxpalakni aylantirish</strong> tugmasini bosing.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
