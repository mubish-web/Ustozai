import { useEffect, useState } from 'react';
import { HelpCircle, RotateCcw, Shuffle, Timer, Trophy } from 'lucide-react';
import type { AnagramEntry } from '../../types';
import { shuffleArray } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface AnagramGameProps {
  words: AnagramEntry[];
}

export function AnagramGame({ words }: AnagramGameProps) {
  const cleanWords = words.map((w) => ({
    ...w,
    word: w.word.toUpperCase().replace(/[^A-Z]/g, '') || 'TERM',
  }));

  const [wordIdx, setWordIdx] = useState(0);
  const [tiles, setTiles] = useState<Array<{ id: number; char: string; used: boolean }>>([]);
  const [answerIds, setAnswerIds] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [status, setStatus] = useState<'playing' | 'correct' | 'finished'>('playing');
  const [showHint, setShowHint] = useState(false);

  const current = cleanWords[wordIdx % cleanWords.length];

  const loadWord = (idx: number) => {
    const target = cleanWords[idx % cleanWords.length].word;
    let chars = target.split('').map((char, i) => ({ id: i, char, used: false }));
    chars = shuffleArray(chars);
    if (chars.map((c) => c.char).join('') === target && chars.length > 1) {
      [chars[0], chars[1]] = [chars[1], chars[0]];
    }
    setTiles(chars);
    setAnswerIds([]);
    setShowHint(false);
    setStatus('playing');
  };

  useEffect(() => {
    loadWord(0);
  }, [words]);

  useEffect(() => {
    if (status === 'finished') return;
    if (timeLeft <= 0) {
      soundFX.playFanfare();
      setStatus('finished');
      return;
    }
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, status]);

  const handlePickTile = (tileId: number) => {
    if (status !== 'playing') return;
    const tile = tiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;
    soundFX.playClick();

    const nextTiles = tiles.map((t) => (t.id === tileId ? { ...t, used: true } : t));
    const nextAnswerIds = [...answerIds, tileId];
    setTiles(nextTiles);
    setAnswerIds(nextAnswerIds);

    if (nextAnswerIds.length === current.word.length) {
      const formed = nextAnswerIds
        .map((id) => nextTiles.find((t) => t.id === id)?.char || '')
        .join('');
      if (formed === current.word) {
        soundFX.playCorrect();
        setScore((s) => s + (showHint ? 100 : 150));
        setStatus('correct');
        setTimeout(() => {
          if (wordIdx + 1 >= cleanWords.length) {
            soundFX.playFanfare();
            setStatus('finished');
          } else {
            const next = wordIdx + 1;
            setWordIdx(next);
            loadWord(next);
          }
        }, 1100);
      } else {
        soundFX.playWrong();
      }
    }
  };

  const handleRemoveFromAnswer = (tileId: number) => {
    if (status !== 'playing') return;
    soundFX.playClick();
    setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, used: false } : t)));
    setAnswerIds((prev) => prev.filter((id) => id !== tileId));
  };

  const handleReshuffle = () => {
    soundFX.playClick();
    setTiles((prev) => shuffleArray(prev.map((t) => ({ ...t, used: false }))));
    setAnswerIds([]);
  };

  const handleRestart = () => {
    soundFX.playClick();
    setScore(0);
    setTimeLeft(90);
    setWordIdx(0);
    loadWord(0);
  };

  if (status === 'finished') {
    return (
      <div className="bg-white border border-indigo-200 rounded-xl p-8 text-center space-y-4">
        <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
        <h3 className="text-2xl font-bold text-slate-900">Anagramma yakunlandi!</h3>
        <p className="text-sm text-slate-600 tabular-nums">
          To‘plangan ball: <strong className="text-indigo-600">{score}</strong>
        </p>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Qayta o‘ynash
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="text-sm text-slate-600 tabular-nums">
          So‘z {wordIdx + 1} / {cleanWords.length} · Kategoriya:{' '}
          <strong className="text-slate-900">{current.category}</strong>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono font-bold text-indigo-600 tabular-nums">
            {score} ball
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold px-3 py-1 rounded-lg bg-slate-100 text-slate-800 tabular-nums">
            <Timer className="w-4 h-4" />
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Answer Slots */}
      <div className="flex flex-wrap justify-center gap-2.5 min-h-[60px]">
        {Array.from({ length: current.word.length }).map((_, idx) => {
          const tileId = answerIds[idx];
          const tile = tileId !== undefined ? tiles.find((t) => t.id === tileId) : null;
          return (
            <button
              key={idx}
              type="button"
              disabled={!tile}
              onClick={() => tile && handleRemoveFromAnswer(tile.id)}
              className={`w-12 h-14 rounded-xl border-2 font-mono text-xl font-bold flex items-center justify-center transition-all ${
                status === 'correct'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : tile
                  ? 'bg-indigo-600 border-indigo-600 text-white cursor-pointer hover:bg-indigo-700'
                  : 'bg-slate-50 border-dashed border-slate-300 text-slate-300'
              }`}
            >
              {tile ? tile.char : ''}
            </button>
          );
        })}
      </div>

      {/* Scrambled Letter Pool */}
      <div className="flex flex-wrap justify-center gap-2.5">
        {tiles.map((tile) => (
          <button
            key={tile.id}
            type="button"
            disabled={tile.used || status !== 'playing'}
            onClick={() => handlePickTile(tile.id)}
            className={`w-12 h-14 rounded-xl border font-mono text-xl font-bold transition-all ${
              tile.used
                ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-default'
                : 'bg-white border-slate-300 text-slate-900 shadow-sm hover:border-indigo-500 hover:bg-indigo-50 cursor-pointer'
            }`}
          >
            {tile.char}
          </button>
        ))}
      </div>

      {showHint && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-sm text-amber-900 text-center">
          Yordam: {current.hint}
        </div>
      )}

      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowHint(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Tavsifni ko‘rish
        </button>
        <button
          type="button"
          onClick={handleReshuffle}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Aralashtirish
        </button>
      </div>
    </div>
  );
}
