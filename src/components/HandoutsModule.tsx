import { useState } from 'react';
import { Check, Copy, FileDown, FileText, Printer, Sparkles } from 'lucide-react';
import type { ContentLanguage, EducationLevel, HandoutData } from '../types';
import { generateHandouts } from '../services/api';
import { exportHandoutToPdf } from '../utils/pdfExport';
import { ModuleError, ModuleLoading } from './ModuleStatus';

interface HandoutsModuleProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: HandoutData | null;
  onDataChange: (data: HandoutData) => void;
}

export function HandoutsModule({
  topic,
  level,
  language,
  data,
  onDataChange,
}: HandoutsModuleProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateHandouts({ topic, level, language });
      onDataChange(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!data) return;
    const text = [
      data.summaryTitle,
      data.introduction,
      ...data.sections.map(
        (s) => `${s.heading}\n${s.content}\n${s.keyPoints.map((k) => `- ${k}`).join('\n')}`
      ),
      'ATAMALAR LUG‘ATI:\n' + data.glossary.map((g) => `${g.term}: ${g.definition}`).join('\n'),
      'TARQATMA KARTOCHKALAR:\n' +
        data.worksheetCards
          .map((c) => `${c.cardNumber}-kartochka (${c.title}): ${c.taskDescription} — ${c.questionPrompt}`)
          .join('\n'),
    ].join('\n\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Tarqatma materiallar va Konspekt
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            O‘quvchilar uchun qisqa konspekt, atamalar lug‘ati, formulalar va ishchi kartochkalar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <>
              <button
                type="button"
                onClick={() => exportHandoutToPdf(data, level, language)}
                className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 border-b-2 border-emerald-800 rounded-xl hover:bg-emerald-700 transition-all cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                PDF ga yuklash
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Nusxalandi' : 'Nusxalash'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Chop etish
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {data ? 'Qayta yaratish' : 'Konspekt yaratish'}
          </button>
        </div>
      </div>

      {loading && (
        <ModuleLoading
          title="Konspekt va tarqatma materiallar tayyorlanmoqda..."
          description={`"${topic}" mavzusi bo‘yicha o‘quvchilar uchun tayanch konspekt va kartochkalar shakllantirilmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGenerate} />}

      {!loading && !error && !data && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <FileText className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Tayanch konspekt va tarqatmalar
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            O‘quvchilarga tarqatish va daftarlariga yozib olish uchun qisqa konspekt, tayanch
            atamalar hamda 4 ta amaliy kartochkani yarating.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Materiallarni yaratish
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="print-container space-y-6">
          {/* Lecture Notes */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <div className="text-xs font-medium text-indigo-600 mb-1">
                O‘quvchi konspekti · {level}
              </div>
              <h3 className="text-2xl font-bold text-slate-900">{data.summaryTitle}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{data.introduction}</p>
            </div>

            <div className="space-y-6">
              {data.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2.5">
                  <h4 className="text-base font-semibold text-slate-900">
                    {idx + 1}. {sec.heading}
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed">{sec.content}</p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                    {sec.keyPoints.map((kp, i) => (
                      <li
                        key={i}
                        className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                      >
                        {kp}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>

          {/* Glossary & Formulas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">
                Asosiy atamalar lug‘ati
              </h3>
              <dl className="divide-y divide-slate-100">
                {data.glossary.map((item, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0">
                    <dt className="text-sm font-semibold text-indigo-700">{item.term}</dt>
                    <dd className="text-sm text-slate-600 mt-0.5">{item.definition}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">
                Muhim qoidalar va formulalar
              </h3>
              <div className="space-y-3">
                {data.formulasAndRules.map((item, i) => (
                  <div key={i} className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    <div className="text-xs font-semibold text-slate-700 mb-1">{item.label}</div>
                    <div className="font-mono text-sm font-semibold text-indigo-900 bg-white border border-slate-200 rounded px-3 py-2 mb-1.5">
                      {item.expression}
                    </div>
                    <p className="text-xs text-slate-600">{item.usageNote}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Printable Worksheet Cards */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Chop etish uchun tarqatma kartochkalar
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.worksheetCards.map((card) => (
                <div
                  key={card.cardNumber}
                  className="border border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/50 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-indigo-600 tabular-nums">
                      Kartochka #{card.cardNumber}
                    </span>
                    <span className="text-xs text-slate-400">{data.topic}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{card.title}</h4>
                  <p className="text-xs text-slate-600">{card.taskDescription}</p>
                  <div className="bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-800 font-medium">
                    {card.questionPrompt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
