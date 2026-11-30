import { useState } from 'react';
import { Award, Printer, Sparkles } from 'lucide-react';
import type { ContentLanguage, EducationLevel, RubricData } from '../types';
import { generateRubrics } from '../services/api';
import { ModuleError, ModuleLoading } from './ModuleStatus';

interface RubricModuleProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: RubricData | null;
  onDataChange: (data: RubricData) => void;
}

type LevelKey = 'excellent' | 'good' | 'satisfactory' | 'needsImprovement';

const LEVEL_MULTIPLIER: Record<LevelKey, number> = {
  excellent: 1,
  good: 0.8,
  satisfactory: 0.6,
  needsImprovement: 0.35,
};

export function RubricModule({
  topic,
  level,
  language,
  data,
  onDataChange,
}: RubricModuleProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLevels, setSelectedLevels] = useState<Record<number, LevelKey>>({});

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateRubrics({ topic, level, language });
      onDataChange(result);
      setSelectedLevels({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const totalScore = data
    ? data.criteria.reduce((sum, crit, idx) => {
        const chosen = selectedLevels[idx] || 'excellent';
        return sum + Math.round(crit.maxPoints * LEVEL_MULTIPLIER[chosen]);
      }, 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Baholash mezonlari (Rubrika) va Uyga vazifa
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            3 darajali tabaqalashtirilgan uyga vazifa va 100 ballik baholash matritsasi
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Chop etish
            </button>
          )}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {data ? 'Qayta yaratish' : 'Rubrika yaratish'}
          </button>
        </div>
      </div>

      {loading && (
        <ModuleLoading
          title="Baholash rubrikasi va uyga vazifalar tayyorlanmoqda..."
          description={`"${topic}" mavzusi bo‘yicha reproduktiv, produktiv va ijodiy uyga vazifalar shakllantirilmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGenerate} />}

      {!loading && !error && !data && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Award className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Tabaqalashtirilgan vazifalar va baholash jadvali
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            Har bir o‘quvchining bilim darajasiga mos 3 xil uyga vazifa hamda shaffof baholash
            mezonlarini yarating.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Rubrikani yaratish
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="print-container space-y-6">
          {/* 3-Tier Homework */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Tabaqalashtirilgan uyga vazifalar
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-slate-200 bg-slate-50 rounded-xl p-5">
                <div className="text-xs font-semibold text-sky-700 mb-1">
                  1-daraja · Reproduktiv
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  {data.homework.reproductive.title}
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                  {data.homework.reproductive.tasks.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              <div className="border border-slate-200 bg-indigo-50/40 rounded-xl p-5">
                <div className="text-xs font-semibold text-indigo-700 mb-1">
                  2-daraja · Produktiv
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  {data.homework.productive.title}
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                  {data.homework.productive.tasks.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              <div className="border border-slate-200 bg-emerald-50/40 rounded-xl p-5">
                <div className="text-xs font-semibold text-emerald-700 mb-1">
                  3-daraja · Ijodiy (Kreativ)
                </div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  {data.homework.creative.title}
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                  {data.homework.creative.tasks.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Interactive Grading Rubric Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Interaktiv baholash rubrikasi
                </h3>
                <p className="text-xs text-slate-500">
                  O‘quvchi natijasini hisoblash uchun har bir mezon katakchasini bosing
                </p>
              </div>
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-2 text-sm">
                <span className="text-slate-600 mr-2">Hisoblangan ball:</span>
                <span className="font-mono font-bold text-indigo-700 tabular-nums">
                  {totalScore} / 100
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="text-left px-3.5 py-3 font-semibold w-48">Mezon va ulushi</th>
                    <th className="text-left px-3.5 py-3 font-semibold">A’lo (100%)</th>
                    <th className="text-left px-3.5 py-3 font-semibold">Yaxshi (80%)</th>
                    <th className="text-left px-3.5 py-3 font-semibold">Qoniqarli (60%)</th>
                    <th className="text-left px-3.5 py-3 font-semibold">
                      Takomillashtirish kerak (35%)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.criteria.map((crit, idx) => {
                    const active = selectedLevels[idx] || 'excellent';
                    const cols: Array<{ key: LevelKey; text: string }> = [
                      { key: 'excellent', text: crit.levels.excellent },
                      { key: 'good', text: crit.levels.good },
                      { key: 'satisfactory', text: crit.levels.satisfactory },
                      { key: 'needsImprovement', text: crit.levels.needsImprovement },
                    ];
                    return (
                      <tr key={idx} className="align-top">
                        <td className="px-3.5 py-3 bg-slate-50/50">
                          <div className="font-semibold text-slate-900 text-sm">
                            {crit.criterionName}
                          </div>
                          <div className="font-mono text-indigo-600 mt-1 tabular-nums">
                            {crit.maxPoints} ball · {crit.weightPercent}%
                          </div>
                        </td>
                        {cols.map((c) => {
                          const isSelected = active === c.key;
                          return (
                            <td key={c.key} className="p-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedLevels((prev) => ({ ...prev, [idx]: c.key }))
                                }
                                className={`w-full h-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-medium'
                                    : 'bg-white border-transparent hover:bg-slate-50 text-slate-600'
                                }`}
                              >
                                {c.text}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
