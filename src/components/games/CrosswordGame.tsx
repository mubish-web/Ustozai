import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Delete, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import type { CrosswordEntry, TeamCount } from '../../types';
import { createTeams } from './gameHelpers';
import { soundFX } from '../../utils/sound';

interface CrosswordGameProps {
  entries: CrosswordEntry[];
  teamCount: TeamCount;
}

interface PlacedWord {
  word: string;
  clue: string;
  row: number;
  col: number;
  dir: 'across' | 'down';
  number: number;
}

interface GridData {
  rows: number;
  cols: number;
  solution: (string | null)[][];
  numbers: (number | null)[][];
  placed: PlacedWord[];
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

function buildCrosswordGrid(rawEntries: CrosswordEntry[]): GridData {
  const cleaned = rawEntries
    .map((e) => ({
      word: e.word.toUpperCase().replace(/[^A-Z]/g, ''),
      clue: e.clue,
    }))
    .filter((e) => e.word.length >= 3 && e.word.length <= 12)
    .sort((a, b) => b.word.length - a.word.length)
    .slice(0, 8);

  const SIZE = 18;
  const board: (string | null)[][] = Array.from({ length: SIZE }, () =>
    Array(SIZE).fill(null)
  );
  const placed: Omit<PlacedWord, 'number'>[] = [];

  if (cleaned.length > 0) {
    const first = cleaned[0];
    const startCol = Math.floor((SIZE - first.word.length) / 2);
    const startRow = Math.floor(SIZE / 2);
    for (let i = 0; i < first.word.length; i++) {
      board[startRow][startCol + i] = first.word[i];
    }
    placed.push({
      word: first.word,
      clue: first.clue,
      row: startRow,
      col: startCol,
      dir: 'across',
    });
  }

  for (let wIdx = 1; wIdx < cleaned.length; wIdx++) {
    const entry = cleaned[wIdx];
    let didPlace = false;

    outer: for (let r = 1; r < SIZE - 1; r++) {
      for (let c = 1; c < SIZE - 1; c++) {
        const cellChar = board[r][c];
        if (!cellChar) continue;

        for (let i = 0; i < entry.word.length; i++) {
          if (entry.word[i] !== cellChar) continue;

          const vStartR = r - i;
          if (vStartR >= 0 && vStartR + entry.word.length <= SIZE) {
            let valid = true;
            if (vStartR > 0 && board[vStartR - 1][c] !== null) valid = false;
            if (
              vStartR + entry.word.length < SIZE &&
              board[vStartR + entry.word.length][c] !== null
            ) {
              valid = false;
            }
            for (let k = 0; k < entry.word.length; k++) {
              const rr = vStartR + k;
              const existing = board[rr][c];
              if (existing !== null && existing !== entry.word[k]) {
                valid = false;
                break;
              }
              if (existing === null) {
                if (c > 0 && board[rr][c - 1] !== null) valid = false;
                if (c < SIZE - 1 && board[rr][c + 1] !== null) valid = false;
              }
            }
            if (valid) {
              for (let k = 0; k < entry.word.length; k++) {
                board[vStartR + k][c] = entry.word[k];
              }
              placed.push({
                word: entry.word,
                clue: entry.clue,
                row: vStartR,
                col: c,
                dir: 'down',
              });
              didPlace = true;
              break outer;
            }
          }

          const hStartC = c - i;
          if (hStartC >= 0 && hStartC + entry.word.length <= SIZE) {
            let valid = true;
            if (hStartC > 0 && board[r][hStartC - 1] !== null) valid = false;
            if (
              hStartC + entry.word.length < SIZE &&
              board[r][hStartC + entry.word.length] !== null
            ) {
              valid = false;
            }
            for (let k = 0; k < entry.word.length; k++) {
              const cc = hStartC + k;
              const existing = board[r][cc];
              if (existing !== null && existing !== entry.word[k]) {
                valid = false;
                break;
              }
              if (existing === null) {
                if (r > 0 && board[r - 1][cc] !== null) valid = false;
                if (r < SIZE - 1 && board[r + 1][cc] !== null) valid = false;
              }
            }
            if (valid) {
              for (let k = 0; k < entry.word.length; k++) {
                board[r][hStartC + k] = entry.word[k];
              }
              placed.push({
                word: entry.word,
                clue: entry.clue,
                row: r,
                col: hStartC,
                dir: 'across',
              });
              didPlace = true;
              break outer;
            }
          }
        }
      }
    }

    if (!didPlace) {
      for (let r = 1; r < SIZE - 1; r += 2) {
        if (board[r].every((cell) => cell === null) && entry.word.length <= SIZE - 2) {
          for (let k = 0; k < entry.word.length; k++) {
            board[r][1 + k] = entry.word[k];
          }
          placed.push({
            word: entry.word,
            clue: entry.clue,
            row: r,
            col: 1,
            dir: 'across',
          });
          break;
        }
      }
    }
  }

  let minR = SIZE,
    maxR = 0,
    minC = SIZE,
    maxC = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== null) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  if (minR > maxR) {
    return { rows: 1, cols: 1, solution: [['A']], numbers: [[1]], placed: [] };
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const solution: (string | null)[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => board[minR + r][minC + c])
  );
  const numbers: (number | null)[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );

  const normalizedPlaced = placed
    .map((p) => ({
      ...p,
      row: p.row - minR,
      col: p.col - minC,
    }))
    .sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

  let numCounter = 1;
  const numberedPlaced: PlacedWord[] = normalizedPlaced.map((p) => {
    let assigned = numbers[p.row][p.col];
    if (assigned === null) {
      assigned = numCounter++;
      numbers[p.row][p.col] = assigned;
    }
    return { ...p, number: assigned };
  });

  return { rows, cols, solution, numbers, placed: numberedPlaced };
}

export function CrosswordGame({ entries, teamCount }: CrosswordGameProps) {
  const teams = createTeams(teamCount);
  const grid = useMemo(() => buildCrosswordGrid(entries), [entries]);

  const [userInput, setUserInput] = useState<Record<string, string>>({});
  const [activeCell, setActiveCell] = useState<{ r: number; c: number }>(() => {
    const first = grid.placed[0];
    return first ? { r: first.row, c: first.col } : { r: 0, c: 0 };
  });
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);
  const [solvedWords, setSolvedWords] = useState<number[]>([]);
  const [scores, setScores] = useState<number[]>(() => teams.map(() => 0));
  const [turnIdx, setTurnIdx] = useState(0);
  const [checked, setChecked] = useState(false);

  const keyFor = (r: number, c: number) => `${r},${c}`;
  const activeWord = grid.placed[activeWordIdx];

  const isCellInActiveWord = (r: number, c: number) => {
    if (!activeWord) return false;
    if (activeWord.dir === 'across') {
      return r === activeWord.row && c >= activeWord.col && c < activeWord.col + activeWord.word.length;
    }
    return c === activeWord.col && r >= activeWord.row && r < activeWord.row + activeWord.word.length;
  };

  const checkSolvedWords = (nextInput: Record<string, string>) => {
    const newlySolved: number[] = [];
    grid.placed.forEach((pw, idx) => {
      if (solvedWords.includes(idx)) return;
      let complete = true;
      for (let k = 0; k < pw.word.length; k++) {
        const rr = pw.dir === 'down' ? pw.row + k : pw.row;
        const cc = pw.dir === 'across' ? pw.col + k : pw.col;
        if (nextInput[keyFor(rr, cc)] !== pw.word[k]) {
          complete = false;
          break;
        }
      }
      if (complete) newlySolved.push(idx);
    });

    if (newlySolved.length > 0) {
      soundFX.playCorrect();
      const totalNew = newlySolved.length * 100;
      setSolvedWords((prev) => [...prev, ...newlySolved]);
      setScores((prev) => prev.map((s, i) => (i === turnIdx ? s + totalNew : s)));
      if (solvedWords.length + newlySolved.length === grid.placed.length) {
        soundFX.playFanfare();
      } else if (teamCount > 1) {
        setTurnIdx((t) => (t + 1) % teams.length);
      }
    }
  };

  const advanceCellInActiveWord = (r: number, c: number) => {
    if (activeWord && isCellInActiveWord(r, c)) {
      const nextR = activeWord.dir === 'down' ? r + 1 : r;
      const nextC = activeWord.dir === 'across' ? c + 1 : c;
      if (
        nextR < grid.rows &&
        nextC < grid.cols &&
        grid.solution[nextR][nextC] !== null &&
        isCellInActiveWord(nextR, nextC)
      ) {
        setActiveCell({ r: nextR, c: nextC });
        return;
      }
    }
    if (c + 1 < grid.cols && grid.solution[r][c + 1] !== null) {
      setActiveCell({ r, c: c + 1 });
    } else if (r + 1 < grid.rows && grid.solution[r + 1][c] !== null) {
      setActiveCell({ r: r + 1, c });
    }
  };

  const handleLetterInput = (charRaw: string) => {
    const char = charRaw.toUpperCase().replace(/[^A-Z]/g, '').slice(-1);
    if (!char) return;
    const { r, c } = activeCell;
    if (grid.solution[r]?.[c] === null) return;

    soundFX.playClick();
    setChecked(false);
    const nextInput = { ...userInput, [keyFor(r, c)]: char };
    setUserInput(nextInput);
    checkSolvedWords(nextInput);
    advanceCellInActiveWord(r, c);
  };

  const handleBackspace = () => {
    soundFX.playClick();
    const { r, c } = activeCell;
    const nextInput = { ...userInput };
    if (nextInput[keyFor(r, c)]) {
      delete nextInput[keyFor(r, c)];
      setUserInput(nextInput);
      return;
    }
    if (activeWord) {
      const prevR = activeWord.dir === 'down' ? r - 1 : r;
      const prevC = activeWord.dir === 'across' ? c - 1 : c;
      if (prevR >= 0 && prevC >= 0 && isCellInActiveWord(prevR, prevC)) {
        delete nextInput[keyFor(prevR, prevC)];
        setUserInput(nextInput);
        setActiveCell({ r: prevR, c: prevC });
      }
    }
  };

  const handleRevealHint = () => {
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const sol = grid.solution[r][c];
        if (sol && userInput[keyFor(r, c)] !== sol) {
          soundFX.playCorrect();
          const nextInput = { ...userInput, [keyFor(r, c)]: sol };
          setUserInput(nextInput);
          checkSolvedWords(nextInput);
          return;
        }
      }
    }
  };

  const handleCheck = () => {
    setChecked(true);
    soundFX.playClick();
  };

  const handleReset = () => {
    soundFX.playClick();
    setUserInput({});
    setSolvedWords([]);
    setScores(teams.map(() => 0));
    setTurnIdx(0);
    setChecked(false);
  };

  const allSolved = grid.placed.length > 0 && solvedWords.length === grid.placed.length;
  const maxScore = Math.max(...scores);
  const topTeam = teams[scores.indexOf(maxScore)];

  const acrossWords = grid.placed
    .map((w, idx) => ({ w, idx }))
    .filter((item) => item.w.dir === 'across');
  const downWords = grid.placed
    .map((w, idx) => ({ w, idx }))
    .filter((item) => item.w.dir === 'down');

  return (
    <div className="space-y-5">
      {/* Team Scoreboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {teams.map((t, idx) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTurnIdx(idx)}
            className={`text-left bg-white border-2 rounded-2xl p-3.5 transition-all cursor-pointer ${
              idx === turnIdx && !allSolved
                ? 'border-indigo-600 shadow-sm ring-2 ring-indigo-100'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-500">
              {idx === turnIdx && !allSolved ? 'Faol jamoa (bosib almashtiring)' : 'Ishtirokchi'}
            </div>
            <div className="font-semibold text-sm text-slate-900 truncate mt-0.5">{t.name}</div>
            <div className="font-mono text-xl font-bold text-indigo-600 tabular-nums mt-0.5">
              {scores[idx]} ball
            </div>
          </button>
        ))}
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-medium text-slate-700 tabular-nums">
          Topilgan so‘zlar:{' '}
          <span className="font-mono font-bold text-indigo-600">
            {solvedWords.length} / {grid.placed.length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRevealHint}
            className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-300 border-b-2 rounded-xl hover:bg-amber-200 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Harf ochish
          </button>
          <button
            type="button"
            onClick={handleCheck}
            className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 border-b-2 border-indigo-800 rounded-xl hover:bg-indigo-700 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Tekshirish
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Qayta boshlash
          </button>
        </div>
      </div>

      {allSolved && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-2"
        >
          <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
          <h3 className="text-xl font-bold text-emerald-950">
            Krassvord to‘liq yechildi! G‘olib: {topTeam.name}
          </h3>
          <p className="text-sm text-emerald-800 tabular-nums">Eng yuqori ball: {maxScore}</p>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Crossword Grid + Interactive Whiteboard Keyboard */}
        <div className="lg:col-span-7 space-y-4">
          {activeWord && (
            <div className="bg-indigo-600 text-white rounded-xl px-4 py-2.5 text-sm font-medium flex items-center justify-between gap-2">
              <span>
                <strong className="font-mono mr-1.5">
                  {activeWord.number}-{activeWord.dir === 'across' ? 'Gorizontal' : 'Vertikal'}:
                </strong>
                {activeWord.clue}
              </span>
              <span className="font-mono text-xs bg-indigo-500 px-2 py-0.5 rounded shrink-0">
                {activeWord.word.length} harf
              </span>
            </div>
          )}

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 md:p-5 overflow-x-auto flex justify-center">
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${grid.cols}, minmax(34px, 42px))`,
              }}
            >
              {grid.solution.map((row, r) =>
                row.map((sol, c) => {
                  if (sol === null) {
                    return <div key={`${r}-${c}`} className="w-9 h-9 md:w-10 md:h-10" />;
                  }
                  const val = userInput[keyFor(r, c)] || '';
                  const num = grid.numbers[r][c];
                  const isFocused = activeCell.r === r && activeCell.c === c;
                  const inWord = isCellInActiveWord(r, c);

                  let cellStyle = 'border-slate-300 bg-white text-slate-900';
                  if (checked && val) {
                    cellStyle =
                      val === sol
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                        : 'border-rose-500 bg-rose-50 text-rose-900';
                  } else if (isFocused) {
                    cellStyle = 'border-indigo-600 bg-indigo-100 text-indigo-950 ring-2 ring-indigo-300';
                  } else if (inWord) {
                    cellStyle = 'border-indigo-300 bg-indigo-50/70 text-slate-900';
                  }

                  return (
                    <motion.div
                      key={`${r}-${c}`}
                      animate={{ scale: val ? [1, 1.08, 1] : 1 }}
                      transition={{ duration: 0.16 }}
                      className="relative w-9 h-9 md:w-10 md:h-10"
                    >
                      {num !== null && (
                        <span className="absolute top-0.5 left-1 text-[9px] font-mono font-bold text-slate-500 pointer-events-none">
                          {num}
                        </span>
                      )}
                      <input
                        type="text"
                        maxLength={1}
                        value={val}
                        aria-label={`Katak ${r + 1}-${c + 1}`}
                        onFocus={() => {
                          setActiveCell({ r, c });
                          const matchIdx = grid.placed.findIndex((pw) =>
                            pw.dir === 'across'
                              ? r === pw.row && c >= pw.col && c < pw.col + pw.word.length
                              : c === pw.col && r >= pw.row && r < pw.row + pw.word.length
                          );
                          if (matchIdx >= 0) setActiveWordIdx(matchIdx);
                        }}
                        onChange={(e) => handleLetterInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace') {
                            e.preventDefault();
                            handleBackspace();
                          }
                        }}
                        className={`w-full h-full text-center font-mono font-bold text-base uppercase border-2 rounded-lg focus:outline-none cursor-pointer ${cellStyle}`}
                      />
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>

          {/* Interactive Whiteboard On-Screen A-Z Keyboard */}
          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-3 space-y-2">
            <div className="text-[11px] font-medium text-slate-500 text-center">
              Interaktiv doska klaviaturasi
            </div>
            {KEYBOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex justify-center gap-1.5 flex-wrap">
                {row.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleLetterInput(letter)}
                    className="btn-3d w-9 h-10 sm:w-10 sm:h-11 bg-white border border-slate-300 border-b-2 rounded-lg font-mono font-bold text-sm text-slate-800 hover:bg-indigo-600 hover:text-white hover:border-indigo-700 transition-colors cursor-pointer"
                  >
                    {letter}
                  </button>
                ))}
                {rIdx === 2 && (
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="btn-3d px-3 h-10 sm:h-11 bg-rose-100 border border-rose-300 border-b-2 rounded-lg font-semibold text-xs text-rose-800 hover:bg-rose-600 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                    O‘chirish
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Clues */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div>
            <h4 className="text-sm font-bold text-indigo-700 mb-2.5">
              Gorizontal (Bo‘yiga)
            </h4>
            <div className="space-y-2">
              {acrossWords.map(({ w, idx }) => {
                const isSolved = solvedWords.includes(idx);
                const isCurrent = activeWordIdx === idx;
                return (
                  <button
                    key={`a-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveWordIdx(idx);
                      setActiveCell({ r: w.row, c: w.col });
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isSolved
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 line-through'
                        : isCurrent
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-mono font-bold mr-1.5">{w.number}.</span>
                    {w.clue}{' '}
                    <span className="text-xs text-slate-400">({w.word.length})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-sm font-bold text-indigo-700 mb-2.5">
              Vertikal (Tik)
            </h4>
            <div className="space-y-2">
              {downWords.map(({ w, idx }) => {
                const isSolved = solvedWords.includes(idx);
                const isCurrent = activeWordIdx === idx;
                return (
                  <button
                    key={`d-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveWordIdx(idx);
                      setActiveCell({ r: w.row, c: w.col });
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isSolved
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 line-through'
                        : isCurrent
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-mono font-bold mr-1.5">{w.number}.</span>
                    {w.clue}{' '}
                    <span className="text-xs text-slate-400">({w.word.length})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
