import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  ClipboardCheck,
  FileText,
  Gamepad2,
  Presentation,
  RotateCcw,
} from 'lucide-react';
import type {
  ContentLanguage,
  EducationLevel,
  GamePackData,
  HandoutData,
  LessonPlanData,
  ModuleId,
  PresentationData,
  RubricData,
  TestData,
} from './types';
import { PresentationModule } from './components/PresentationModule';
import { GamesHub } from './components/GamesHub';
import { TestsModule } from './components/TestsModule';
import { LessonPlanModule } from './components/LessonPlanModule';
import { HandoutsModule } from './components/HandoutsModule';
import { RubricModule } from './components/RubricModule';

const SAMPLE_TOPICS = [
  "Yarimo'tkazgichli diodlar",
  "Sun'iy intellekt asoslari",
  'Kvadrat tenglamalar',
  'Fotosintez jarayoni',
];

const LEVELS: EducationLevel[] = ['Maktab', 'Litsey/Kollej', 'OTM'];
const LANGUAGES: ContentLanguage[] = ["O'zbek", 'Rus', 'Ingliz'];

const MODULES: Array<{
  id: ModuleId;
  number: string;
  title: string;
  description: string;
  icon: typeof Presentation;
  iconBg: string;
  iconText: string;
  hoverBg: string;
  borderAccent: string;
  linkText: string;
}> = [
  {
    id: 'presentation',
    number: '01',
    title: 'Prezentatsiya yaratish',
    description: '5–25 slayd, 5 xil dizayn uslubi, Gamma / Claude / Gemini formatlari va jonli ko‘rish',
    icon: Presentation,
    iconBg: 'bg-indigo-100',
    iconText: 'text-indigo-700',
    hoverBg: 'group-hover:bg-indigo-600',
    borderAccent: 'border-indigo-200 hover:border-indigo-500',
    linkText: 'text-indigo-600',
  },
  {
    id: 'games',
    number: '02',
    title: "Interaktiv o'yinlar",
    description: 'Arqon tortish, Omad charxpalagi, Poyga, Jonli Viktorina, Krassvord va yana 7 ta o‘yin',
    icon: Gamepad2,
    iconBg: 'bg-sky-100',
    iconText: 'text-sky-700',
    hoverBg: 'group-hover:bg-sky-600',
    borderAccent: 'border-sky-200 hover:border-sky-500',
    linkText: 'text-sky-600',
  },
  {
    id: 'tests',
    number: '03',
    title: 'Test va Nazorat ishlari',
    description: '1, 2 yoki 4 variantli testlar, ochiq savollar, keys-stadi va javoblar kaliti',
    icon: ClipboardCheck,
    iconBg: 'bg-emerald-100',
    iconText: 'text-emerald-700',
    hoverBg: 'group-hover:bg-emerald-600',
    borderAccent: 'border-emerald-200 hover:border-emerald-500',
    linkText: 'text-emerald-600',
  },
  {
    id: 'lesson-plan',
    number: '04',
    title: 'Dars rejasi va Metodikalar',
    description: '45/80 daqiqalik dars xaritasi hamda Insert, Klaster, B-B-B, Venn va Fishbone metodlari',
    icon: BookOpenCheck,
    iconBg: 'bg-amber-100',
    iconText: 'text-amber-700',
    hoverBg: 'group-hover:bg-amber-500',
    borderAccent: 'border-amber-200 hover:border-amber-500',
    linkText: 'text-amber-700',
  },
  {
    id: 'handouts',
    number: '05',
    title: 'Tarqatma materiallar va Konspekt',
    description: 'Tayanch konspekt, atamalar lug‘ati, formulalar va chop etiladigan kartochkalar',
    icon: FileText,
    iconBg: 'bg-blue-100',
    iconText: 'text-blue-700',
    hoverBg: 'group-hover:bg-blue-600',
    borderAccent: 'border-blue-200 hover:border-blue-500',
    linkText: 'text-blue-600',
  },
  {
    id: 'rubrics',
    number: '06',
    title: 'Baholash mezonlari (Rubrika)',
    description: '3 darajali uyga vazifalar va interaktiv 100 ballik baholash matritsasi',
    icon: Award,
    iconBg: 'bg-rose-100',
    iconText: 'text-rose-700',
    hoverBg: 'group-hover:bg-rose-600',
    borderAccent: 'border-rose-200 hover:border-rose-500',
    linkText: 'text-rose-600',
  },
];

export default function App() {
  const [topicInput, setTopicInput] = useState('');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<EducationLevel>('Maktab');
  const [language, setLanguage] = useState<ContentLanguage>("O'zbek");
  const [activeModule, setActiveModule] = useState<ModuleId | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  // Persistent per-topic module cache
  const [presData, setPresData] = useState<PresentationData | null>(null);
  const [gameData, setGameData] = useState<GamePackData | null>(null);
  const [testData, setTestData] = useState<TestData | null>(null);
  const [lessonData, setLessonData] = useState<LessonPlanData | null>(null);
  const [handoutData, setHandoutData] = useState<HandoutData | null>(null);
  const [rubricData, setRubricData] = useState<RubricData | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleStartTopic = (overrideTopic?: string) => {
    const clean = (overrideTopic ?? topicInput).trim();
    if (!clean) {
      setInputError('Iltimos, dars mavzusini kiriting.');
      inputRef.current?.focus();
      return;
    }
    setInputError(null);
    if (clean !== activeTopic) {
      setPresData(null);
      setGameData(null);
      setTestData(null);
      setLessonData(null);
      setHandoutData(null);
      setRubricData(null);
    }
    setTopicInput(clean);
    setActiveTopic(clean);
    if (!activeModule) {
      setActiveModule(null);
    }
  };

  const handleResetWorkspace = () => {
    setActiveTopic(null);
    setActiveModule(null);
    setTopicInput('');
    setPresData(null);
    setGameData(null);
    setTestData(null);
    setLessonData(null);
    setHandoutData(null);
    setRubricData(null);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleNavClick = (mod: ModuleId | 'home') => {
    if (mod === 'home') {
      setActiveModule(null);
      return;
    }
    if (!activeTopic) {
      inputRef.current?.focus();
      setInputError("Avval dars mavzusini kiriting va 'Boshlash' tugmasini bosing.");
      return;
    }
    setActiveModule(mod);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#0F172A]">
      {/* 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-lg font-bold tracking-tight text-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            O‘qituvchi Yordamchisi
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={`hover:text-indigo-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === null ? 'text-indigo-700 font-semibold' : ''
              }`}
            >
              Bosh sahifa
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('presentation')}
              className={`hover:text-indigo-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'presentation' ? 'text-indigo-700 font-semibold' : ''
              }`}
            >
              Prezentatsiya
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('games')}
              className={`hover:text-indigo-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'games' ? 'text-indigo-700 font-semibold' : ''
              }`}
            >
              O‘yinlar
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('tests')}
              className={`hover:text-indigo-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'tests' ? 'text-indigo-700 font-semibold' : ''
              }`}
            >
              Testlar
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('lesson-plan')}
              className={`hover:text-indigo-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'lesson-plan' ? 'text-indigo-700 font-semibold' : ''
              }`}
            >
              Dars rejasi
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {activeTopic ? (
              <button
                type="button"
                onClick={handleResetWorkspace}
                className="btn-3d px-4 py-2 text-xs font-semibold text-white bg-indigo-600 border-b-2 border-indigo-800 rounded-xl hover:bg-indigo-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Yangi mavzu
              </button>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                className="btn-3d px-4 py-2 text-xs font-semibold text-white bg-indigo-600 border-b-2 border-indigo-800 rounded-xl hover:bg-indigo-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mavzu kiritish
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Hero & Topic Entry Section */}
        {!activeTopic ? (
          <section className="max-w-3xl mx-auto pt-6 pb-8 space-y-8">
            <div className="text-center space-y-3">
              <div className="text-xs font-semibold text-sky-700">
                O‘qituvchilar uchun intellektual metodik platforma
              </div>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900 text-balance">
                Yagona dars mavzusidan to‘liq o‘quv majmuasini yarating
              </h1>
              <p className="text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Mavzuni kiriting va bir necha soniyada slaydlar, 12 xil sinf o‘yini,
                variantli testlar, dars ishlanmasi, konspekt hamda baholash rubrikasini oling.
              </p>
            </div>

            <div className="bg-white border-2 border-indigo-100 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
              <div>
                <label
                  htmlFor="topic-input"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  Dars mavzusi
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="topic-input"
                    ref={inputRef}
                    type="text"
                    value={topicInput}
                    onChange={(e) => {
                      setTopicInput(e.target.value);
                      if (inputError) setInputError(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleStartTopic()}
                    placeholder="Dars mavzusini kiriting..."
                    className="flex-1 px-4 py-3.5 text-base bg-slate-50 border-2 border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleStartTopic()}
                    className="btn-3d inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-indigo-600 text-white text-sm font-bold rounded-2xl border-b-4 border-indigo-800 hover:bg-indigo-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Boshlash
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                {inputError && (
                  <p className="text-xs font-medium text-rose-600 mt-2">{inputError}</p>
                )}
              </div>

              {/* Example Topic Suggestions */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">Namuna mavzular:</div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_TOPICS.map((sample, idx) => {
                    const chipAccents = [
                      'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-600 hover:text-white',
                      'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-600 hover:text-white',
                      'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-600 hover:text-white',
                      'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-500 hover:text-white',
                    ];
                    return (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => handleStartTopic(sample)}
                        className={`btn-3d px-3.5 py-2 text-xs font-semibold border border-b-2 rounded-xl transition-all cursor-pointer ${
                          chipAccents[idx % chipAccents.length]
                        }`}
                      >
                        {sample}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Selectors: Level & Language */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Ta’lim bosqichi
                  </label>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                    {LEVELS.map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setLevel(lv)}
                        className={`py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          level === lv
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lv}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Kontent tili
                  </label>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={`py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          language === lang
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTopic}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Persistent Active Topic Context Bar */}
              <div className="no-print bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-indigo-600">Faol mavzu</span>
                    <span aria-hidden="true">·</span>
                    <span>{level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{language}</span>
                  </div>
                  <h1 className="text-xl font-bold text-slate-900">{activeTopic}</h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeModule && (
                    <button
                      type="button"
                      onClick={() => setActiveModule(null)}
                      className="btn-3d px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 border-b-2 hover:bg-indigo-100 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      6 ta modul menyusi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetWorkspace}
                    className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 border-b-2 hover:bg-slate-50 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Mavzuni almashtirish
                  </button>
                </div>
              </div>

              {/* Quick Module Switcher Strip when inside a module */}
              {activeModule && (
                <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
                  {MODULES.map((m) => {
                    const Icon = m.icon;
                    const isSelected = activeModule === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setActiveModule(m.id)}
                        className={`btn-3d inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-b-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-800'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {m.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 6-Module Teacher Dashboard Menu */}
              {!activeModule ? (
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-bold text-slate-900">
                      O‘qituvchi ishchi modullari
                    </h2>
                    <span className="text-xs text-slate-500">
                      Istalgan modulni tanlab materiallarni yarating
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {MODULES.map((mod) => {
                      const Icon = mod.icon;
                      const isCached =
                        (mod.id === 'presentation' && Boolean(presData)) ||
                        (mod.id === 'games' && Boolean(gameData)) ||
                        (mod.id === 'tests' && Boolean(testData)) ||
                        (mod.id === 'lesson-plan' && Boolean(lessonData)) ||
                        (mod.id === 'handouts' && Boolean(handoutData)) ||
                        (mod.id === 'rubrics' && Boolean(rubricData));

                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setActiveModule(mod.id)}
                          className={`btn-3d group bg-white border ${mod.borderAccent} border-b-4 rounded-2xl p-6 text-left hover:shadow-md transition-all flex flex-col justify-between gap-5 cursor-pointer`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={`w-12 h-12 rounded-2xl ${mod.iconBg} ${mod.iconText} ${mod.hoverBg} group-hover:text-white flex items-center justify-center transition-colors shrink-0`}
                            >
                              <Icon className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-mono font-semibold text-slate-400 tabular-nums">
                              {mod.number}
                              {isCached ? ' · Tayyor' : ''}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-lg font-bold text-slate-900 mb-1.5">
                              {mod.title}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                              {mod.description}
                            </p>
                          </div>

                          <div
                            className={`text-xs font-bold ${mod.linkText} inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform`}
                          >
                            Modulni ochish
                            <ArrowRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <div>
                  {activeModule === 'presentation' && (
                    <PresentationModule
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={presData}
                      onDataChange={setPresData}
                    />
                  )}
                  {activeModule === 'games' && (
                    <GamesHub
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={gameData}
                      onDataChange={setGameData}
                    />
                  )}
                  {activeModule === 'tests' && (
                    <TestsModule
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={testData}
                      onDataChange={setTestData}
                    />
                  )}
                  {activeModule === 'lesson-plan' && (
                    <LessonPlanModule
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={lessonData}
                      onDataChange={setLessonData}
                    />
                  )}
                  {activeModule === 'handouts' && (
                    <HandoutsModule
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={handoutData}
                      onDataChange={setHandoutData}
                    />
                  )}
                  {activeModule === 'rubrics' && (
                    <RubricModule
                      topic={activeTopic}
                      level={level}
                      language={language}
                      data={rubricData}
                      onDataChange={setRubricData}
                    />
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        O‘qituvchi Yordamchisi — Zamonaviy darslar va interaktiv sinf mashg‘ulotlari uchun platforma
      </footer>
    </div>
  );
}
