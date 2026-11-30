import { useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CheckSquare,
  Crown,
  Gamepad2,
  Gift,
  Grid3X3,
  Link2,
  PenLine,
  Radio,
  Rocket,
  Shuffle,
  Sparkles,
  Swords,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ContentLanguage,
  EducationLevel,
  GameDifficulty,
  GamePackData,
  GameTimerSeconds,
  TeamCount,
} from '../types';
import { generateGamePack } from '../services/api';
import { soundFX } from '../utils/sound';
import { ModuleError, ModuleLoading } from './ModuleStatus';
import { TugOfWarGame } from './games/TugOfWarGame';
import { WheelOfFortuneGame } from './games/WheelOfFortuneGame';
import { QuizRaceGame } from './games/QuizRaceGame';
import { FastestFingerGame } from './games/FastestFingerGame';
import { LiveKahootGame } from './games/LiveKahootGame';
import { CrosswordGame } from './games/CrosswordGame';
import { AnagramGame } from './games/AnagramGame';
import { MatchingPairsGame } from './games/MatchingPairsGame';
import { MillionaireGame } from './games/MillionaireGame';
import { MysteryBoxGame } from './games/MysteryBoxGame';
import { TrueFalseGame } from './games/TrueFalseGame';
import { FillBlanksGame } from './games/FillBlanksGame';

interface GamesHubProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: GamePackData | null;
  onDataChange: (data: GamePackData) => void;
}

type GameId =
  | 'tug-of-war'
  | 'wheel'
  | 'race'
  | 'buzzer'
  | 'kahoot'
  | 'crossword'
  | 'anagram'
  | 'matching'
  | 'millionaire'
  | 'mystery-box'
  | 'true-false'
  | 'fill-blanks';

const GAMES_CATALOG: Array<{
  id: GameId;
  title: string;
  subtitle: string;
  icon: typeof Swords;
}> = [
  {
    id: 'tug-of-war',
    title: '1. Arqon tortish',
    subtitle: 'Ikki jamoa savollarga javob berib arqonni tortadi',
    icon: Swords,
  },
  {
    id: 'wheel',
    title: '2. Omad charxpalagi',
    subtitle: 'Aylanuvchi g‘ildirak, 2x Ball va Bankrot sektori',
    icon: Target,
  },
  {
    id: 'race',
    title: '3. Poyga',
    subtitle: 'To‘g‘ri javoblar bilan marraga tezroq yetib boring',
    icon: Rocket,
  },
  {
    id: 'buzzer',
    title: '4. Tezkor javob (Buzzer)',
    subtitle: 'Vaqt chegarasida birinchi bo‘lib tugmani bosing',
    icon: BellRing,
  },
  {
    id: 'kahoot',
    title: '5. Jonli Viktorina',
    subtitle: 'PIN-kodli sinf rejimi, rangli tugmalar va shohsupa',
    icon: Radio,
  },
  {
    id: 'crossword',
    title: '6. Krassvord',
    subtitle: 'Mavzu atamalaridan tuzilgan interaktiv krossvord',
    icon: Grid3X3,
  },
  {
    id: 'anagram',
    title: '7. Anagramma va So‘z topish',
    subtitle: 'Aralash harflardan tayanch atamalarni yig‘ing',
    icon: Shuffle,
  },
  {
    id: 'matching',
    title: '8. Juftligini top',
    subtitle: 'Atama va ta’riflarni tezlikda moslashtiring',
    icon: Link2,
  },
  {
    id: 'millionaire',
    title: '9. Kim millioner bo‘lishni xohlaydi?',
    subtitle: '10 bosqichli yutuq zinapoyasi va 3 ta yordam',
    icon: Crown,
  },
  {
    id: 'mystery-box',
    title: '10. Xazina sandig‘i',
    subtitle: 'Sirli qutilar: bonuslar, 2x ball va ball almashish',
    icon: Gift,
  },
  {
    id: 'true-false',
    title: '11. To‘g‘ri yoki Noto‘g‘ri',
    subtitle: 'Tezkor blits-tasdiqlar va izohli tekshiruv',
    icon: CheckSquare,
  },
  {
    id: 'fill-blanks',
    title: '12. Bo‘sh joyni to‘ldiring',
    subtitle: 'Matndagi tushirib qoldirilgan atamani toping',
    icon: PenLine,
  },
];

export function GamesHub({
  topic,
  level,
  language,
  data,
  onDataChange,
}: GamesHubProps) {
  const [teamCount, setTeamCount] = useState<TeamCount>(2);
  const [difficulty, setDifficulty] = useState<GameDifficulty>(data?.difficulty || 'orta');
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15 | 20>(10);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<GameTimerSeconds>(180);
  const [soundEnabled, setSoundEnabled] = useState(soundFX.enabled);
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleSound = () => {
    const next = !soundEnabled;
    soundFX.enabled = next;
    setSoundEnabled(next);
    if (next) soundFX.playClick();
  };

  const handleGeneratePack = async () => {
    setLoading(true);
    setError(null);
    try {
      const pack = await generateGamePack({
        topic,
        level,
        language,
        difficulty,
        questionCount,
      });
      onDataChange(pack);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchGame = async (gameId: GameId) => {
    soundFX.playClick();
    setActiveGame(gameId);
    if (!data) {
      await handleGeneratePack();
    }
  };

  const activeGameMeta = GAMES_CATALOG.find((g) => g.id === activeGame);

  return (
    <div className="space-y-6">
      {/* Game Settings Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Interaktiv sinf o‘yinlari (12 xil)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Interaktiv doska va jamoaviy musobaqalar uchun o‘yin sozlamalarini belgilang
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              {soundEnabled ? 'Ovoz: Yoqilgan' : "Ovoz: O'chirilgan"}
            </button>
            <button
              type="button"
              onClick={handleGeneratePack}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {data ? 'Savollarni yangilash' : 'O‘yin savollarini yaratish'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Team Count */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Guruhlar soni
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {([
                { val: 2 as TeamCount, label: '2 guruh' },
                { val: 3 as TeamCount, label: '3 guruh' },
                { val: 4 as TeamCount, label: '4 guruh' },
                { val: 1 as TeamCount, label: 'Yakka' },
              ]).map((t) => (
                <button
                  key={t.val}
                  type="button"
                  onClick={() => setTeamCount(t.val)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    teamCount === t.val
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Qiyinlik darajasi
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {([
                { val: 'oson' as GameDifficulty, label: 'Oson' },
                { val: 'orta' as GameDifficulty, label: 'O‘rta' },
                { val: 'qiyin' as GameDifficulty, label: 'Qiyin' },
              ]).map((d) => (
                <button
                  key={d.val}
                  type="button"
                  onClick={() => setDifficulty(d.val)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    difficulty === d.val
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question Count */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Savollar soni
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {([5, 10, 15, 20] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuestionCount(cnt)}
                  className={`py-1.5 text-xs font-mono font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    questionCount === cnt
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cnt} ta
                </button>
              ))}
            </div>
          </div>

          {/* Game Time Limit */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              O‘yin vaqti (Taymer)
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {([
                { val: 60 as GameTimerSeconds, label: '1 daq' },
                { val: 180 as GameTimerSeconds, label: '3 daq' },
                { val: 300 as GameTimerSeconds, label: '5 daq' },
                { val: 0 as GameTimerSeconds, label: 'Cheksiz' },
              ]).map((tm) => (
                <button
                  key={tm.val}
                  type="button"
                  onClick={() => setTimeLimitSeconds(tm.val)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    timeLimitSeconds === tm.val
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tm.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Game Header */}
      {activeGame && (
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Barcha o‘yinlar
            </button>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {activeGameMeta?.title}
              </h3>
              <p className="text-xs text-slate-500">{activeGameMeta?.subtitle}</p>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <ModuleLoading
          title="O‘yin savollari va boshqotirmalar tayyorlanmoqda..."
          description={`"${topic}" mavzusi bo‘yicha 12 ta interaktiv o‘yin uchun savollar, krassvord va topshiriqlar yaratilmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGeneratePack} />}

      {/* 12-Game Selection Grid */}
      {!loading && !error && !activeGame && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAMES_CATALOG.map((game, index) => {
            const Icon = game.icon;
            const accents = [
              'bg-blue-50 text-blue-600 group-hover:bg-blue-600 border-blue-200 hover:border-blue-400',
              'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 border-indigo-200 hover:border-indigo-400',
              'bg-sky-50 text-sky-600 group-hover:bg-sky-600 border-sky-200 hover:border-sky-400',
              'bg-amber-50 text-amber-600 group-hover:bg-amber-500 border-amber-200 hover:border-amber-400',
              'bg-rose-50 text-rose-600 group-hover:bg-rose-600 border-rose-200 hover:border-rose-400',
              'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 border-emerald-200 hover:border-emerald-400',
            ];
            const accent = accents[index % accents.length];
            const [iconBg, iconText, iconHoverBg, borderIdle, borderHover] = accent.split(' ');
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => handleLaunchGame(game.id)}
                className={`btn-3d group bg-white border ${borderIdle} ${borderHover} border-b-2 rounded-2xl p-5 text-left hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl ${iconBg} ${iconText} flex items-center justify-center ${iconHoverBg} group-hover:text-white transition-colors shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <Gamepad2 className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    {game.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{game.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Game Stage */}
      {!loading && !error && activeGame && data && (
        <div>
          {activeGame === 'tug-of-war' && (
            <TugOfWarGame
              questions={data.quizQuestions}
              teamCount={teamCount}
              timeLimitSeconds={timeLimitSeconds}
            />
          )}
          {activeGame === 'wheel' && (
            <WheelOfFortuneGame questions={data.quizQuestions} teamCount={teamCount} />
          )}
          {activeGame === 'race' && (
            <QuizRaceGame
              questions={data.quizQuestions}
              teamCount={teamCount}
              timeLimitSeconds={timeLimitSeconds}
            />
          )}
          {activeGame === 'buzzer' && (
            <FastestFingerGame questions={data.quizQuestions} teamCount={teamCount} />
          )}
          {activeGame === 'kahoot' && (
            <LiveKahootGame questions={data.quizQuestions} teamCount={teamCount} />
          )}
          {activeGame === 'crossword' && (
            <CrosswordGame entries={data.crosswordWords} teamCount={teamCount} />
          )}
          {activeGame === 'anagram' && <AnagramGame words={data.anagramWords} />}
          {activeGame === 'matching' && (
            <MatchingPairsGame pairs={data.matchingPairs} teamCount={teamCount} />
          )}
          {activeGame === 'millionaire' && (
            <MillionaireGame questions={data.quizQuestions} />
          )}
          {activeGame === 'mystery-box' && (
            <MysteryBoxGame questions={data.quizQuestions} teamCount={teamCount} />
          )}
          {activeGame === 'true-false' && (
            <TrueFalseGame items={data.trueFalseItems} teamCount={teamCount} />
          )}
          {activeGame === 'fill-blanks' && (
            <FillBlanksGame items={data.fillBlanks} teamCount={teamCount} />
          )}
        </div>
      )}
    </div>
  );
}
