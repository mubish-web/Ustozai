import { useState } from 'react';
import { Check, ClipboardCheck, Copy, Eye, EyeOff, Printer, Sparkles } from 'lucide-react';
import type { ContentLanguage, EducationLevel, TestData } from '../types';
import { generateTests } from '../services/api';
import { ModuleError, ModuleLoading } from './ModuleStatus';

interface TestsModuleProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: TestData | null;
  onDataChange: (data: TestData) => void;
}

export function TestsModule({
  topic,
  level,
  language,
  data,
  onDataChange,
}: TestsModuleProps) {
  const [variantsCount, setVariantsCount] = useState<1 | 2 | 4>(data?.variantsCount || 2);
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [showKeys, setShowKeys] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateTests({
        topic,
        level,
        language,
        variantsCount,
      });
      onDataChange(result);
      setActiveVariantIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAll = async () => {
    if (!data) return;
    const text = data.variants
      .map((v) => {
        const mc = v.multipleChoice
          .map(
            (q) =>
              `${q.number}. ${q.question}\nA) ${q.options[0]}\nB) ${q.options[1]}\nC) ${q.options[2]}\nD) ${q.options[3]}${
                showKeys ? `\n[Javob: ${q.correctOption}]` : ''
              }`
          )
          .join('\n\n');
        const oe = v.openEnded
          .map(
            (q) =>
              `${q.number}. ${q.question} (${q.points} ball)${
                showKeys ? `\n[Namuna javob: ${q.sampleAnswer}]` : ''
              }`
          )
          .join('\n\n');
        return `=== ${v.variantName} (${data.topic}) ===\n\nTEST SAVOLLARI:\n${mc}\n\nOCHIQ SAVOLLAR:\n${oe}\n\nKEYS-STADI: ${v.caseStudy.title}\n${v.caseStudy.scenario}`;
      })
      .join('\n\n====================================\n\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeVariant = data?.variants[activeVariantIdx];

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Test va Nazorat ishlari generatori
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Yopiq testlar, ochiq savollar, moslashtirish va keys topshiriqlari
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([1, 2, 4] as const).map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setVariantsCount(count)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  variantsCount === count
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {count} variant
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {data ? 'Qayta tuzish' : 'Nazorat ishini yaratish'}
          </button>
        </div>
      </div>

      {loading && (
        <ModuleLoading
          title="Nazorat ishlari tuzilmoqda..."
          description={`"${topic}" mavzusi bo‘yicha ${variantsCount} ta mustaqil variant tayyorlanmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGenerate} />}

      {!loading && !error && !data && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <ClipboardCheck className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Variantlar sonini tanlang va boshlang
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            Har bir variantda bir-birini takrorlamaydigan A/B/C/D testlar, ochiq savollar,
            moslashtirish va keys-stadi muammolari yaratiladi.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Test yaratish
          </button>
        </div>
      )}

      {!loading && !error && data && activeVariant && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {data.variants.map((v, idx) => (
                <button
                  key={v.variantName}
                  type="button"
                  onClick={() => setActiveVariantIdx(idx)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    idx === activeVariantIdx
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v.variantName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowKeys((k) => !k)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showKeys
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {showKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showKeys ? 'Javoblar kalitini yashirish' : "Javoblar kalitini ko'rsatish"}
              </button>
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Nusxalandi' : 'Nusxalash'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Chop etish
              </button>
            </div>
          </div>

          <div className="print-container bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-8">
            <div className="border-b border-slate-200 pb-4 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-indigo-600 mb-1">
                  {activeVariant.variantName} · {level}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{data.topic}</h3>
              </div>
              <div className="text-xs text-slate-500">
                O‘quvchi F.I.Sh.: ___________________________ · Sana: ___________
              </div>
            </div>

            {/* 1. Multiple Choice */}
            <section className="space-y-4">
              <h4 className="text-base font-semibold text-slate-900">
                1-bo‘lim. Test savollari (A, B, C, D)
              </h4>
              <div className="space-y-5">
                {activeVariant.multipleChoice.map((q) => {
                  const letters = ['A', 'B', 'C', 'D'] as const;
                  return (
                    <div key={q.number} className="pb-4 border-b border-slate-100 last:border-b-0">
                      <p className="text-sm font-medium text-slate-900 mb-2.5">
                        <span className="font-mono text-indigo-600 mr-2 tabular-nums">
                          {q.number}.
                        </span>
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-6">
                        {q.options.map((opt, idx) => {
                          const letter = letters[idx];
                          const isCorrect = showKeys && q.correctOption === letter;
                          return (
                            <div
                              key={letter}
                              className={`text-sm px-3 py-2 rounded-lg border ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                                  : 'bg-slate-50/70 border-slate-200 text-slate-700'
                              }`}
                            >
                              <span className="font-mono font-semibold mr-2">{letter})</span>
                              {opt}
                            </div>
                          );
                        })}
                      </div>
                      {showKeys && (
                        <p className="text-xs text-emerald-700 mt-2 pl-6">
                          To‘g‘ri javob: {q.correctOption} — {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 2. Matching */}
            <section className="space-y-3">
              <h4 className="text-base font-semibold text-slate-900">
                2-bo‘lim. Moslashtirish topshirig‘i
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold w-12">#</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Tushuncha / Atama</th>
                      <th className="text-left px-4 py-2.5 font-semibold">
                        {showKeys ? 'Mos ta’rifi (Kalit)' : 'Javob uchun joy'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeVariant.matching.map((m) => (
                      <tr key={m.number}>
                        <td className="px-4 py-2.5 font-mono text-slate-500 tabular-nums">
                          {m.number}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{m.leftItem}</td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {showKeys ? m.rightItem : '_______________________________'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 3. Open Ended */}
            <section className="space-y-3">
              <h4 className="text-base font-semibold text-slate-900">
                3-bo‘lim. Ochiq savollar
              </h4>
              <div className="space-y-4">
                {activeVariant.openEnded.map((q) => (
                  <div key={q.number} className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="text-sm font-medium text-slate-900">
                        <span className="font-mono text-indigo-600 mr-2 tabular-nums">
                          {q.number}.
                        </span>
                        {q.question}
                      </p>
                      <span className="text-xs font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {q.points} ball
                      </span>
                    </div>
                    {showKeys ? (
                      <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md p-3 mt-2">
                        <strong>Namuna javob:</strong> {q.sampleAnswer}
                      </div>
                    ) : (
                      <div className="h-12 border-b border-dashed border-slate-300 mt-2" />
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Case Study */}
            <section className="space-y-3">
              <h4 className="text-base font-semibold text-slate-900">
                4-bo‘lim. Keys-stadi (Amaliy muammo)
              </h4>
              <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-5 space-y-3">
                <div className="text-sm font-semibold text-indigo-950">
                  {activeVariant.caseStudy.title}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeVariant.caseStudy.scenario}
                </p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-slate-800 font-medium">
                  {activeVariant.caseStudy.tasks.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
                {showKeys && (
                  <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    <strong>Yechim yo‘riqnomasi:</strong> {activeVariant.caseStudy.solutionGuide}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
