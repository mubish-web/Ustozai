import { useState } from 'react';
import { BookOpenCheck, Clock, FileDown, Printer, Sparkles } from 'lucide-react';
import type { ContentLanguage, EducationLevel, LessonPlanData } from '../types';
import { generateLessonPlan } from '../services/api';
import { exportLessonPlanToPdf } from '../utils/pdfExport';
import { ModuleError, ModuleLoading } from './ModuleStatus';

interface LessonPlanModuleProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: LessonPlanData | null;
  onDataChange: (data: LessonPlanData) => void;
}

type MethodKey =
  | 'insert'
  | 'klaster'
  | 'bbb'
  | 'sinkveyn'
  | 'fishbone'
  | 'brainstorm'
  | 'caseStudy'
  | 'venn';

const METHOD_TABS: Array<{ id: MethodKey; label: string }> = [
  { id: 'insert', label: 'Insert' },
  { id: 'klaster', label: 'Klaster' },
  { id: 'bbb', label: 'B-B-B jadvali' },
  { id: 'sinkveyn', label: 'Sinkveyn' },
  { id: 'fishbone', label: 'Baliq skeleti' },
  { id: 'brainstorm', label: 'Aqliy hujum' },
  { id: 'caseStudy', label: 'Keys-stadi' },
  { id: 'venn', label: 'Venn diagrammasi' },
];

export function LessonPlanModule({
  topic,
  level,
  language,
  data,
  onDataChange,
}: LessonPlanModuleProps) {
  const [duration, setDuration] = useState<45 | 80>(data?.durationMinutes || 45);
  const [activeMethod, setActiveMethod] = useState<MethodKey>('insert');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateLessonPlan({
        topic,
        level,
        language,
        durationMinutes: duration,
      });
      onDataChange(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Dars rejasi va Interaktiv metodlar
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            To‘liq texnologik xarita va mavzuga moslashtirilgan 8 ta pedagogik metod
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {([45, 80] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDuration(mins)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  duration === mins
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {mins === 45 ? '45 daqiqa' : '80 daqiqa (juftlik)'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {data ? 'Qayta yaratish' : 'Dars rejasini tuzish'}
          </button>
        </div>
      </div>

      {loading && (
        <ModuleLoading
          title="Dars ishlanmasi tayyorlanmoqda..."
          description={`"${topic}" mavzusi uchun ${duration} daqiqalik dars bosqichlari va 8 ta interaktiv metod yaratilmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGenerate} />}

      {!loading && !error && !data && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <BookOpenCheck className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Dars ishlanmasi va metodikalarni yarating
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            Tashkiliy qismdan uyga vazifagacha bo‘lgan barcha bosqichlar hamda Insert, Klaster,
            B-B-B, Sinkveyn, Baliq skeleti va Venn diagrammasi tayyor holatda taqdim etiladi.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Dars rejasini yaratish
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="print-container space-y-6">
          {/* Objectives & Equipment */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-medium text-indigo-600">
                  {data.durationMinutes} daqiqalik dars ishlanmasi · {level}
                </div>
                <h3 className="text-lg font-bold text-slate-900">{data.topic}</h3>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportLessonPlanToPdf(data, level, language)}
                  className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 border-b-2 border-emerald-800 rounded-xl hover:bg-emerald-700 transition-all cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  PDF ga yuklash
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Chop etish
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-semibold text-indigo-700 mb-1">Ta’limiy maqsad</div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {data.objectives.educational}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-semibold text-indigo-700 mb-1">Tarbiyaviy maqsad</div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {data.objectives.upbringing}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-semibold text-indigo-700 mb-1">
                  Rivojlantiruvchi maqsad
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {data.objectives.developmental}
                </p>
              </div>
            </div>

            <div className="text-sm text-slate-600">
              <span className="font-semibold text-slate-800">Dars jihozlari: </span>
              {data.equipment.join(' · ')}
            </div>
          </div>

          {/* 6-Stage Timeline Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Darsning texnologik bosqichlari
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Bosqich nomi</th>
                    <th className="text-left px-4 py-3 font-semibold w-24">Vaqt</th>
                    <th className="text-left px-4 py-3 font-semibold">O‘qituvchi faoliyati</th>
                    <th className="text-left px-4 py-3 font-semibold">O‘quvchi faoliyati</th>
                    <th className="text-left px-4 py-3 font-semibold">Kutilayotgan natija</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.stages.map((st, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="px-4 py-3 font-medium text-slate-900">{st.stageName}</td>
                      <td className="px-4 py-3 font-mono text-indigo-600 tabular-nums whitespace-nowrap">
                        {st.durationMinutes} daq
                      </td>
                      <td className="px-4 py-3 text-slate-700">{st.teacherActivity}</td>
                      <td className="px-4 py-3 text-slate-700">{st.studentActivity}</td>
                      <td className="px-4 py-3 text-slate-600">{st.expectedOutcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 8 Interactive Pedagogical Methods */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Interaktiv pedagogik metodlar to‘plami
              </h3>
              <p className="text-sm text-slate-500">
                Mavzuga moslashtirilgan tayyor grafik organayzerlar va topshiriqlar
              </p>
            </div>

            <div className="no-print flex flex-wrap gap-1.5 border-b border-slate-200 pb-4">
              {METHOD_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMethod(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeMethod === tab.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Method Content */}
            {activeMethod === 'insert' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Belgilash tizimi: <strong>V</strong> — bilaman · <strong>+</strong> — yangi ma’lumot ·{' '}
                  <strong>-</strong> — men bilganimga zid · <strong>?</strong> — aniqlashtirish kerak
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.methods.insert.textBlocks.map((b, i) => (
                    <div key={i} className="border border-slate-200 rounded-lg p-4 flex gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 font-mono font-bold flex items-center justify-center shrink-0">
                        {b.symbol}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{b.concept}</div>
                        <p className="text-xs text-slate-600 mt-1">{b.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeMethod === 'klaster' && (
              <div className="space-y-5">
                <div className="flex justify-center">
                  <div className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl text-sm">
                    {data.methods.klaster.centerTopic}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {data.methods.klaster.branches.map((br, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <div className="text-sm font-semibold text-indigo-700 mb-2">{br.title}</div>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {br.subItems.map((sub, j) => (
                          <li key={j} className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
                            {sub}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeMethod === 'bbb' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">B — Bilaman</h4>
                  <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.bbb.know.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-slate-200 rounded-xl p-4 bg-indigo-50/40">
                  <h4 className="text-sm font-semibold text-indigo-900 mb-3">
                    B — Bilishni xohlayman
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.bbb.wantToKnow.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-slate-200 rounded-xl p-4 bg-emerald-50/40">
                  <h4 className="text-sm font-semibold text-emerald-900 mb-3">
                    B — Bilib oldim
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.bbb.learned.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeMethod === 'sinkveyn' && (
              <div className="max-w-lg mx-auto text-center space-y-3 py-4">
                <div className="text-xs text-slate-500">5 qatorli pedagogik she’riy tahlil</div>
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg font-bold text-indigo-900">
                  1. {data.methods.sinkveyn.noun}
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-800">
                  2. {data.methods.sinkveyn.adjectives.join(', ')}
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-800">
                  3. {data.methods.sinkveyn.verbs.join(', ')}
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
                  4. {data.methods.sinkveyn.phrase}
                </div>
                <div className="p-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm">
                  5. {data.methods.sinkveyn.synonym}
                </div>
              </div>
            )}

            {activeMethod === 'fishbone' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-red-700 mb-2">
                      Muammo (Baliq boshi)
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {data.methods.fishbone.problem}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-emerald-700 mb-2">
                      Xulosa (Baliq dumi)
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {data.methods.fishbone.conclusion}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-indigo-700 mb-2">
                      Sabablar (Yuqori suyaklar)
                    </div>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                      {data.methods.fishbone.causes.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-sky-700 mb-2">
                      Dalillar (Pastki suyaklar)
                    </div>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                      {data.methods.fishbone.facts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeMethod === 'brainstorm' && (
              <div className="space-y-4">
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <div className="text-xs font-semibold text-indigo-700 mb-1">
                    Asosiy muammoli savol
                  </div>
                  <p className="text-sm font-semibold text-indigo-950">
                    {data.methods.brainstorm.centralPrompt}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.methods.brainstorm.sampleIdeas.map((idea, i) => (
                    <div
                      key={i}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-700"
                    >
                      <span className="font-mono text-indigo-600 mr-2 tabular-nums">
                        0{i + 1}.
                      </span>
                      {idea}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeMethod === 'caseStudy' && (
              <div className="space-y-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <div>
                  <div className="text-xs font-semibold text-indigo-700 mb-1">Vaziyat tavsifi</div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {data.methods.caseStudy.situation}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    Muhokama savollari
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700">
                    {data.methods.caseStudy.questions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-sm text-emerald-900">
                  <strong>Kutilayotgan yechim:</strong> {data.methods.caseStudy.expectedDecision}
                </div>
              </div>
            )}

            {activeMethod === 'venn' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-sky-200 bg-sky-50/50 rounded-xl p-4">
                  <div className="text-sm font-semibold text-sky-900 mb-2">
                    Faqat: {data.methods.venn.leftTitle}
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.venn.leftOnly.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-indigo-200 bg-indigo-50/60 rounded-xl p-4">
                  <div className="text-sm font-semibold text-indigo-900 mb-2">
                    Umumiy jihatlari
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.venn.shared.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-amber-200 bg-amber-50/50 rounded-xl p-4">
                  <div className="text-sm font-semibold text-amber-900 mb-2">
                    Faqat: {data.methods.venn.rightTitle}
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {data.methods.venn.rightOnly.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
