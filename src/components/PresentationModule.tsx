import { useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  Layers,
  Presentation,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  AIPlatform,
  ContentLanguage,
  EducationLevel,
  PresentationData,
  PresentationStyle,
  SlideChartData,
  SlideTableData,
} from '../types';
import { generatePresentation } from '../services/api';
import { exportPresentationToPdf } from '../utils/pdfExport';
import { exportPresentationToPptx } from '../utils/pptExport';
import { ModuleError, ModuleLoading } from './ModuleStatus';

interface PresentationModuleProps {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  data: PresentationData | null;
  onDataChange: (data: PresentationData) => void;
}

const STYLES: PresentationStyle[] = [
  'Minimalist',
  'Akademik/Ilmiy',
  'Zamonaviy/Kreativ',
  'Bolalar uchun yorqin',
  "Qorong'u",
];

const PLATFORMS: Array<{ id: AIPlatform; label: string; desc: string }> = [
  {
    id: 'gemini',
    label: 'Gemini AI',
    desc: "To'liq slayd matnlari, ma'ruzachi izohlari, grafiklar va jadvallar",
  },
  {
    id: 'gamma',
    label: 'Gamma AI',
    desc: 'Kartochka-kartochka tuzilma, maket teglari va vizual promptlar',
  },
  {
    id: 'claude',
    label: 'Claude AI',
    desc: 'Interaktiv HTML/React slayd kodi va strukturaviy artifakt',
  },
];

const CHART_PALETTE = ['#4F46E5', '#0284C7', '#059669', '#D97706', '#DC2626', '#7C3AED'];

function SlideChartPreview({ chart, isDark }: { chart: SlideChartData; isDark: boolean }) {
  const safeValues = (chart.values || []).map((v) => Math.max(0, Number(v) || 0));
  const safeLabels = chart.labels || [];
  const maxVal = Math.max(1, ...safeValues);
  const sumVal = safeValues.reduce((a, b) => a + b, 0) || 1;
  const textColor = isDark ? 'text-slate-200' : 'text-slate-700';
  const cardBg = isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200';

  if (chart.type === 'pie') {
    let currentAngle = 0;
    const slices = safeValues.map((v, i) => {
      const pct = v / sumVal;
      const startAngle = currentAngle;
      const sliceAngle = pct * 360;
      currentAngle += sliceAngle;
      const startRad = ((startAngle - 90) * Math.PI) / 180;
      const endRad = ((startAngle + sliceAngle - 90) * Math.PI) / 180;
      const largeArc = sliceAngle > 180 ? 1 : 0;
      const x1 = 60 + 50 * Math.cos(startRad);
      const y1 = 60 + 50 * Math.sin(startRad);
      const x2 = 60 + 50 * Math.cos(endRad);
      const y2 = 60 + 50 * Math.sin(endRad);
      const path =
        sliceAngle >= 359.9
          ? 'M 60 10 A 50 50 0 1 1 59.9 10 Z'
          : `M 60 60 L ${x1} ${y1} A 50 50 0 ${largeArc} 1 ${x2} ${y2} Z`;
      return { path, color: CHART_PALETTE[i % CHART_PALETTE.length], label: safeLabels[i] || `Band ${i + 1}`, value: v };
    });

    return (
      <div className={`border rounded-xl p-4 ${cardBg}`}>
        <div className={`text-xs font-semibold mb-3 ${textColor}`}>
          {chart.title} {chart.unit ? `(${chart.unit})` : ''}
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0">
            {slices.map((s, i) => (
              <path key={i} d={s.path} fill={s.color} stroke="#FFFFFF" strokeWidth="1.5" />
            ))}
          </svg>
          <div className="space-y-1.5 w-full">
            {slices.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                  <span className={textColor}>{s.label}</span>
                </span>
                <span className={`font-mono font-semibold tabular-nums ${textColor}`}>
                  {s.value} {chart.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (chart.type === 'line') {
    const w = 280;
    const h = 110;
    const padX = 24;
    const padY = 16;
    const pts = safeValues.map((v, i) => {
      const x =
        safeValues.length <= 1
          ? w / 2
          : padX + (i / (safeValues.length - 1)) * (w - padX * 2);
      const y = h - padY - (v / maxVal) * (h - padY * 2);
      return { x, y, v, label: safeLabels[i] || '' };
    });
    const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <div className={`border rounded-xl p-4 ${cardBg}`}>
        <div className={`text-xs font-semibold mb-2 ${textColor}`}>
          {chart.title} ({chart.unit})
        </div>
        <svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full h-36">
          <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#94A3B8" strokeWidth="1" />
          <polyline fill="none" stroke="#4F46E5" strokeWidth="2.5" points={polyline} />
          {pts.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="4" fill="#38BDF8" stroke="#1E1B4B" strokeWidth="1.2" />
              <text
                x={p.x}
                y={p.y - 7}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill={isDark ? '#E2E8F0' : '#0F172A'}
              >
                {p.v}
              </text>
              <text
                x={p.x}
                y={h + 10}
                textAnchor="middle"
                fontSize="7.5"
                fill={isDark ? '#94A3B8' : '#475569'}
              >
                {(p.label || '').slice(0, 9)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div className={`border rounded-xl p-4 ${cardBg}`}>
      <div className={`text-xs font-semibold mb-3 ${textColor}`}>
        {chart.title} {chart.unit ? `(${chart.unit})` : ''}
      </div>
      <div className="space-y-2.5">
        {safeLabels.map((label, i) => {
          const val = safeValues[i] ?? 0;
          const pct = Math.max(6, Math.round((val / maxVal) * 100));
          return (
            <div key={i} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className={textColor}>{label}</span>
                <span className={`font-mono font-bold tabular-nums ${textColor}`}>
                  {val} {chart.unit}
                </span>
              </div>
              <div className="h-2.5 bg-slate-200/70 rounded-full overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.45, delay: 0.15 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: CHART_PALETTE[i % CHART_PALETTE.length],
                    transformOrigin: 'left',
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SlideTablePreview({ table, isDark }: { table: SlideTableData; isDark: boolean }) {
  return (
    <div
      className={`border rounded-xl overflow-hidden ${
        isDark ? 'border-slate-700 bg-slate-800/70' : 'border-slate-200 bg-white'
      }`}
    >
      <div
        className={`px-3.5 py-2 text-xs font-semibold border-b ${
          isDark ? 'border-slate-700 text-indigo-200' : 'border-slate-200 text-indigo-800 bg-indigo-50/50'
        }`}
      >
        {table.title}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className={isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-50 text-slate-700'}>
            <tr>
              {table.headers.map((h, i) => (
                <th key={i} className="px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-700 text-slate-300' : 'divide-slate-200 text-slate-700'}`}>
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getSlideThemeClasses(style: PresentationStyle) {
  switch (style) {
    case "Qorong'u":
      return {
        canvas: 'bg-slate-900 text-slate-100 border-slate-800',
        subtext: 'text-slate-300',
        kicker: 'text-indigo-300',
        highlight: 'bg-slate-800 border-slate-700 text-indigo-200',
        bulletDot: 'bg-indigo-400',
        isDark: true,
      };
    case 'Bolalar uchun yorqin':
      return {
        canvas: 'bg-amber-50/60 text-slate-900 border-amber-200',
        subtext: 'text-slate-700',
        kicker: 'text-sky-700',
        highlight: 'bg-sky-100/80 border-sky-200 text-sky-900',
        bulletDot: 'bg-amber-500',
        isDark: false,
      };
    case 'Zamonaviy/Kreativ':
      return {
        canvas: 'bg-indigo-950 text-white border-indigo-900',
        subtext: 'text-indigo-200',
        kicker: 'text-sky-300',
        highlight: 'bg-indigo-900/80 border-indigo-700 text-sky-100',
        bulletDot: 'bg-sky-400',
        isDark: true,
      };
    case 'Akademik/Ilmiy':
      return {
        canvas: 'bg-slate-50 text-slate-900 border-slate-300',
        subtext: 'text-slate-600',
        kicker: 'text-blue-700',
        highlight: 'bg-white border-slate-300 text-slate-800',
        bulletDot: 'bg-blue-700',
        isDark: false,
      };
    default:
      return {
        canvas: 'bg-white text-slate-900 border-slate-200',
        subtext: 'text-slate-600',
        kicker: 'text-indigo-600',
        highlight: 'bg-indigo-50/70 border-indigo-200 text-indigo-950',
        bulletDot: 'bg-indigo-600',
        isDark: false,
      };
  }
}

function buildHtmlExport(pres: PresentationData): string {
  const slidesHtml = pres.slides
    .map(
      (s) => `
      <section class="slide">
        <div class="meta">Slayd ${s.slideNumber} · ${s.layoutTag} · Muallif: ${pres.authorName}</div>
        <h1>${s.title}</h1>
        <p class="subtitle">${s.subtitle}</p>
        <ul>${s.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
        ${
          s.tableData
            ? `<table><thead><tr>${s.tableData.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${s.tableData.rows
                .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
                .join('')}</tbody></table>`
            : ''
        }
        <div class="highlight">${s.highlightText}</div>
        <div class="notes"><strong>Izoh:</strong> ${s.speakerNotes}</div>
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8" />
<title>${pres.topic} — ${pres.authorName}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
  .slide { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 920px; margin: 0 auto 28px; padding: 40px; }
  .meta { font-size: 12px; color: #4f46e5; font-weight: 600; margin-bottom: 8px; }
  h1 { margin: 0 0 8px; font-size: 28px; }
  .subtitle { color: #475569; margin: 0 0 20px; font-size: 16px; }
  ul { line-height: 1.7; padding-left: 20px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #eef2ff; }
  .highlight { margin-top: 20px; padding: 14px 16px; background: #eef2ff; border-radius: 8px; font-weight: 500; }
  .notes { margin-top: 16px; font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
</style>
</head>
<body>
${slidesHtml}
</body>
</html>`;
}

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 36 : -36,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -36 : 36,
  }),
};

const SLIDE_TRANSITION = {
  duration: 0.32,
  ease: [0.16, 1, 0.3, 1] as const,
};

export function PresentationModule({
  topic,
  level,
  language,
  data,
  onDataChange,
}: PresentationModuleProps) {
  const authorInputRef = useRef<HTMLInputElement>(null);
  const [authorName, setAuthorName] = useState<string>(data?.authorName || '');
  const [authorError, setAuthorError] = useState<string | null>(null);
  const [slideCount, setSlideCount] = useState<number>(data?.slides.length || 10);
  const [style, setStyle] = useState<PresentationStyle>(data?.style || 'Akademik/Ilmiy');
  const [platform, setPlatform] = useState<AIPlatform>(data?.platform || 'gemini');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [viewTab, setViewTab] = useState<'preview' | 'export'>('preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    const cleanAuthor = authorName.trim();
    if (!cleanAuthor) {
      setAuthorError('Iltimos, avval taqdimot muallifi (ism va familiyangiz)ni kiriting.');
      authorInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      authorInputRef.current?.focus();
      return;
    }
    setAuthorError(null);
    setLoading(true);
    setError(null);
    setExportError(null);
    try {
      const result = await generatePresentation({
        topic,
        authorName: cleanAuthor,
        level,
        language,
        slideCount,
        style,
        platform,
      });
      onDataChange(result);
      setSlideDirection(1);
      setActiveSlideIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyExport = async () => {
    if (!data) return;
    const textToCopy =
      viewTab === 'export'
        ? data.platformExport
        : data.slides
            .map(
              (s) =>
                `Slayd ${s.slideNumber}: ${s.title}\nMuallif: ${data.authorName}\n${s.subtitle}\n${s.bullets
                  .map((b) => `- ${b}`)
                  .join('\n')}\nAsosiy fikr: ${s.highlightText}\nMa'ruzachi izohi: ${s.speakerNotes}`
            )
            .join('\n\n---\n\n');
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    if (!data) return;
    const blob = new Blob([buildHtmlExport(data)], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topic.toLowerCase().replace(/\s+/g, '-')}-slaydlar.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (!data) return;
    try {
      setExportError(null);
      exportPresentationToPdf(data, level, language);
    } catch (err) {
      setExportError(
        err instanceof Error ? `PDF eksportida xatolik: ${err.message}` : 'PDF eksportida xatolik yuz berdi.'
      );
    }
  };

  const handleExportPptx = async () => {
    if (!data) return;
    try {
      setExportError(null);
      await exportPresentationToPptx(data, level, language);
    } catch (err) {
      setExportError(
        err instanceof Error ? `PPTX eksportida xatolik: ${err.message}` : 'PPTX eksportida xatolik yuz berdi.'
      );
    }
  };

  const totalSlides = data?.slides.length || 0;
  const safeSlideIndex = totalSlides > 0 ? Math.min(activeSlideIndex, totalSlides - 1) : 0;
  const currentSlide = data?.slides[safeSlideIndex];
  const theme = getSlideThemeClasses(data?.style || style);

  const goToSlide = (nextIdx: number) => {
    if (!data || data.slides.length === 0) return;
    const bounded = Math.max(0, Math.min(data.slides.length - 1, nextIdx));
    if (bounded === safeSlideIndex) return;
    setSlideDirection(bounded > safeSlideIndex ? 1 : -1);
    setActiveSlideIndex(bounded);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-6">
      {/* Configuration Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Akademik prezentatsiya konstruktori
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Muallif ism-familiyasi, grafiklar, jadvallar hamda PDF / PPTX eksporti bilan
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {data ? 'Qayta yaratish' : 'Prezentatsiya yaratish'}
          </button>
        </div>

        {/* Author Name & Surname Input */}
        <div
          className={`border rounded-xl p-4 transition-colors ${
            authorError
              ? 'bg-rose-50/70 border-rose-300'
              : 'bg-indigo-50/60 border-indigo-200'
          }`}
        >
          <label
            htmlFor="author-name-input"
            className="flex items-center gap-1.5 text-sm font-semibold text-indigo-950 mb-1.5"
          >
            <User className="w-4 h-4 text-indigo-600" />
            O‘qituvchi ism va familiyasi (1-slayd va PDF/PPT muallifligi uchun)
          </label>
          <input
            ref={authorInputRef}
            id="author-name-input"
            type="text"
            value={authorName}
            onChange={(e) => {
              setAuthorName(e.target.value);
              if (authorError) setAuthorError(null);
            }}
            placeholder="Masalan: Karimova Malika Rustamovna"
            className={`w-full px-4 py-2.5 text-sm bg-white border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 ${
              authorError
                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-100'
                : 'border-indigo-200 focus:border-indigo-600 focus:ring-indigo-100'
            }`}
          />
          {authorError && (
            <p className="text-xs font-semibold text-rose-600 mt-1.5">{authorError}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Slide Count */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="slide-count-range"
                className="text-sm font-medium text-slate-700"
              >
                Slaydlar soni
              </label>
              <span className="text-sm font-mono font-semibold text-indigo-600 tabular-nums">
                {slideCount} ta slayd
              </span>
            </div>
            <input
              id="slide-count-range"
              type="range"
              min={5}
              max={25}
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1 tabular-nums">
              <span>5</span>
              <span>10</span>
              <span>15</span>
              <span>20</span>
              <span>25</span>
            </div>
          </div>

          {/* Design Style */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Dizayn uslubi
            </label>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStyle(item)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    style === item
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* AI Platform */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              AI Platforma optimizatsiyasi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                    platform === p.id
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap">{p.label}</div>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {PLATFORMS.find((p) => p.id === platform)?.desc}
            </p>
          </div>
        </div>
      </div>

      {loading && (
        <ModuleLoading
          title="Ilmiy prezentatsiya tayyorlanmoqda..."
          description={`"${topic}" mavzusi bo‘yicha ${slideCount} ta slayd, tahliliy grafiklar va solishtirma jadvallar shakllantirilmoqda.`}
        />
      )}

      {!loading && error && <ModuleError message={error} onRetry={handleGenerate} />}

      {!loading && !error && !data && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Presentation className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Jiddiy akademik taqdimot yaratishga tayyor
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            Yuqorida ism-familiyangizni kiriting. Taqdimot tarkibida avtomatik grafiklar,
            jadvallar, ma’ruzachi izohlari hamda PDF va PPTX eksporti bo‘ladi.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl border-b-2 border-indigo-800 hover:bg-indigo-700 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Prezentatsiya yaratish
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setViewTab('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewTab === 'preview'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Slaydlarni ko‘rish ({data.slides.length})
              </button>
              <button
                type="button"
                onClick={() => setViewTab('export')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewTab === 'export'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                {PLATFORMS.find((p) => p.id === data.platform)?.label || 'Platforma'} kodi
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 border-b-2 border-rose-800 rounded-xl hover:bg-rose-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                PDF shaklida yuklash
              </button>
              <button
                type="button"
                onClick={handleExportPptx}
                className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 border-b-2 border-amber-800 rounded-xl hover:bg-amber-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                PPT (.pptx) yuklab olish
              </button>
              <button
                type="button"
                onClick={handleCopyExport}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Nusxalandi' : 'Nusxalash'}
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                HTML
              </button>
            </div>
          </div>

          {exportError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl px-4 py-2.5">
              {exportError}
            </div>
          )}

          {viewTab === 'preview' && currentSlide && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Slide Stage */}
              <div className="lg:col-span-8 space-y-4">
                <div
                  className={`border rounded-2xl p-7 md:p-9 min-h-[440px] flex flex-col justify-between overflow-hidden transition-colors ${theme.canvas}`}
                >
                  <AnimatePresence mode="wait" custom={slideDirection}>
                    <motion.div
                      key={`${data.topic}-${safeSlideIndex}-${currentSlide.slideNumber}`}
                      custom={slideDirection}
                      variants={SLIDE_VARIANTS}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={SLIDE_TRANSITION}
                      className="flex flex-col justify-between flex-1 gap-6"
                    >
                      <div>
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                          className={`text-xs font-medium mb-3 flex flex-wrap items-center justify-between gap-2 ${theme.kicker}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums">
                              Slayd {currentSlide.slideNumber} / {data.slides.length}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{currentSlide.layoutTag}</span>
                            <span aria-hidden="true">·</span>
                            <span>{data.style}</span>
                          </div>
                          <span>Muallif: {data.authorName}</span>
                        </motion.div>

                        <motion.h3
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                          className="text-2xl md:text-3xl font-bold tracking-tight mb-2 text-balance"
                        >
                          {currentSlide.title}
                        </motion.h3>

                        <motion.p
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28, delay: 0.13, ease: [0.16, 1, 0.3, 1] }}
                          className={`text-sm md:text-base mb-5 ${theme.subtext}`}
                        >
                          {currentSlide.subtitle}
                        </motion.p>

                        <div
                          className={`grid gap-5 mb-2 ${
                            (currentSlide.visualType === 'chart' && currentSlide.chartData) ||
                            (currentSlide.visualType === 'table' && currentSlide.tableData)
                              ? 'grid-cols-1 md:grid-cols-2 items-start'
                              : 'grid-cols-1'
                          }`}
                        >
                          <ul className="space-y-2.5">
                            {(currentSlide.bullets || []).map((bullet, idx) => (
                              <motion.li
                                key={idx}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{
                                  duration: 0.26,
                                  delay: 0.17 + idx * 0.055,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="flex items-start gap-2.5 text-sm leading-relaxed"
                              >
                                <span
                                  className={`w-2 h-2 rounded-full mt-2 shrink-0 ${theme.bulletDot}`}
                                  aria-hidden="true"
                                />
                                <span>{bullet}</span>
                              </motion.li>
                            ))}
                          </ul>

                          {currentSlide.visualType === 'chart' && currentSlide.chartData && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.96, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.35, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            >
                              <SlideChartPreview chart={currentSlide.chartData} isDark={theme.isDark} />
                            </motion.div>
                          )}

                          {currentSlide.visualType === 'table' && currentSlide.tableData && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.96, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.35, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            >
                              <SlideTablePreview table={currentSlide.tableData} isDark={theme.isDark} />
                            </motion.div>
                          )}
                        </div>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className={`border rounded-xl px-4 py-3 text-sm font-medium ${theme.highlight}`}
                      >
                        {currentSlide.highlightText}
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Carousel Controls */}
                <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3">
                  <button
                    type="button"
                    onClick={() => goToSlide(safeSlideIndex - 1)}
                    disabled={safeSlideIndex === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Oldingi
                  </button>

                  <div className="flex items-center gap-1.5 overflow-x-auto max-w-[360px] px-2">
                    {data.slides.map((s, idx) => (
                      <button
                        key={`${s.slideNumber}-${idx}`}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        className={`w-7 h-7 rounded-md text-xs font-mono font-medium tabular-nums transition-colors shrink-0 cursor-pointer ${
                          idx === safeSlideIndex
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {s.slideNumber}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => goToSlide(safeSlideIndex + 1)}
                    disabled={safeSlideIndex === data.slides.length - 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    Keyingi
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Speaker Notes & Visual Prompt Sidebar */}
              <div className="lg:col-span-4 space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`notes-${safeSlideIndex}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <h4 className="text-sm font-semibold text-slate-900 mb-2">
                        O‘qituvchi uchun ma’ruza matni
                      </h4>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {currentSlide.speakerNotes}
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <h4 className="text-sm font-semibold text-slate-900 mb-2">
                        Vizual tasvir / diagramma g‘oyasi
                      </h4>
                      <p className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                        {currentSlide.visualPrompt}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}

          {viewTab === 'export' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {PLATFORMS.find((p) => p.id === data.platform)?.label} uchun eksport matni
                </h3>
                <span className="text-xs text-slate-500">
                  Nusxalab platformaga joylashtiring
                </span>
              </div>
              <pre className="bg-slate-900 text-slate-100 rounded-xl p-5 text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[520px]">
                {data.platformExport}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
