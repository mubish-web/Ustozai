import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY muhit o‘zgaruvchisi sozlanmagan. Settings > Secrets bo‘limidan tekshiring.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLanguageInstruction(language: string, topic: string): string {
  if (language === 'Rus') {
    return `Generate all educational content in Russian (Русский язык), unless the topic "${topic}" requires specific Latin formulas or technical symbols.`;
  }
  if (language === 'Ingliz') {
    return `Generate all educational content in English, tailored to international academic terminology.`;
  }
  return `Generate ALL content strictly in natural, fluent, academic Uzbek language (Latin script, O'zbek tili), unless the topic "${topic}" itself is explicitly written in another language and requires bilingual terms. Ensure authentic Uzbek pedagogical terminology.`;
}

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error(fallbackMsg);
  }
}

function extractFriendlyErrorMessage(err: unknown): string {
  const rawMsg =
    err instanceof Error ? err.message : 'Serverda kutilmagan xatolik yuz berdi.';
  try {
    const parsed = JSON.parse(rawMsg) as { error?: { code?: number; message?: string; status?: string } };
    if (parsed?.error) {
      const code = parsed.error.code;
      const status = parsed.error.status || '';
      if (code === 503 || status === 'UNAVAILABLE') {
        return 'AI serverida vaqtinchalik yuklama yuqori (503). Iltimos, bir necha soniyadan so‘ng qayta urinib ko‘ring.';
      }
      if (code === 429 || status === 'RESOURCE_EXHAUSTED') {
        return 'So‘rovlar limiti vaqtincha to‘ldi (429). Biroz kutib qayta urinib ko‘ring.';
      }
      if (code === 403 || code === 400 || status === 'PERMISSION_DENIED') {
        return 'API kalitida ruxsat yoki sozlama xatoligi aniqlandi. Settings > Secrets bo‘limini tekshiring.';
      }
      if (parsed.error.message) {
        return parsed.error.message;
      }
    }
  } catch {
    // not JSON, check substrings
  }
  if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
    return 'AI serverida vaqtinchalik yuklama yuqori. Iltimos, birozdan so‘ng qayta urinib ko‘ring.';
  }
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return 'So‘rovlar limiti vaqtincha to‘ldi. Biroz kutib qayta urinib ko‘ring.';
  }
  return rawMsg;
}

function handleApiError(res: Response, err: unknown) {
  console.error('[AI Teacher Assistant API Error]:', err);
  const message = extractFriendlyErrorMessage(err);
  const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
  res.status(status).json({ error: message });
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('fetch failed') ||
    msg.includes('ECONNRESET')
  );
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config: Record<string, unknown>;
  }
) {
  const attempts: Array<{ model: string; delayMs: number; dropThinking?: boolean }> = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 1200 },
    { model: 'gemini-4-hydrogen', delayMs: 2400 },
    { model: 'gemini-3.1-flash-lite', delayMs: 800, dropThinking: true },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      const jitter = Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, attempt.delayMs + jitter));
    }
    try {
      const config = attempt.dropThinking
        ? Object.fromEntries(Object.entries(params.config).filter(([k]) => k !== 'thinkingConfig'))
        : params.config;
      return await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config,
      });
    } catch (err) {
      lastErr = err;
      if (!isRetryableGeminiError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function buildPlatformExportServer(params: {
  topic: string;
  authorName: string;
  style: string;
  platform: string;
  slides: Array<{
    slideNumber: number;
    title: string;
    subtitle: string;
    layoutTag: string;
    visualType: string;
    bullets: string[];
    highlightText: string;
    speakerNotes: string;
    visualPrompt: string;
    chartData?: { type: string; title: string; labels: string[]; values: number[]; unit: string };
    tableData?: { title: string; headers: string[]; rows: string[][] };
  }>;
}): string {
  const { topic, authorName, style, platform, slides } = params;

  if (platform === 'gamma') {
    return slides
      .map((s) => {
        const lines = [
          `# Slayd ${s.slideNumber}: ${s.title}`,
          `[Layout: ${s.layoutTag}] [Style: ${style}]`,
          s.subtitle ? `*${s.subtitle}*` : '',
          s.slideNumber === 1 ? `Muallif: ${authorName}` : '',
          ...s.bullets.map((b) => `- ${b}`),
        ];
        if (s.chartData && s.chartData.labels?.length) {
          lines.push(
            `\n[Chart (${s.chartData.type}): ${s.chartData.title} (${s.chartData.unit})]`,
            ...s.chartData.labels.map((l, i) => `- ${l}: ${s.chartData?.values?.[i] ?? 0} ${s.chartData?.unit ?? ''}`)
          );
        }
        if (s.tableData && s.tableData.headers?.length) {
          lines.push(
            `\n[Table: ${s.tableData.title}]`,
            `| ${s.tableData.headers.join(' | ')} |`,
            `| ${s.tableData.headers.map(() => '---').join(' | ')} |`,
            ...s.tableData.rows.map((r) => `| ${r.join(' | ')} |`)
          );
        }
        lines.push(`\n> **Asosiy xulosa:** ${s.highlightText}`, `[Visual Prompt: ${s.visualPrompt}]`);
        return lines.filter(Boolean).join('\n');
      })
      .join('\n\n---\n\n');
  }

  if (platform === 'claude') {
    const slidesJson = JSON.stringify(slides);
    return `<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8" />
<title>${topic} — ${authorName}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; background: #0f172a; color: #f8fafc; display: flex; flex-direction: column; min-height: 100vh; }
  main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px; }
  .deck { max-width: 960px; width: 100%; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 40px; }
  h1 { margin: 0 0 8px; font-size: 30px; }
  .sub { color: #94a3b8; margin-bottom: 20px; }
  ul { line-height: 1.75; }
  .hl { margin-top: 20px; padding: 12px 16px; background: #312e81; border-radius: 10px; color: #e0e7ff; }
  footer { display: flex; justify-content: space-between; padding: 16px 32px; border-top: 1px solid #1e293b; }
  button { padding: 8px 16px; border-radius: 8px; border: 0; background: #4f46e5; color: #fff; cursor: pointer; }
</style>
</head>
<body>
<main><div class="deck" id="slide"></div></main>
<footer><button onclick="prev()">Oldingi</button><span id="cnt"></span><button onclick="next()">Keyingi</button></footer>
<script>
const slides = ${slidesJson};
let i = 0;
function render(){
  const s = slides[i];
  document.getElementById('slide').innerHTML = '<h1>'+s.title+'</h1><p class="sub">'+s.subtitle+'</p><ul>'+s.bullets.map(b=>'<li>'+b+'</li>').join('')+'</ul><div class="hl">'+s.highlightText+'</div>';
  document.getElementById('cnt').textContent = (i+1)+' / '+slides.length+' · ${authorName}';
}
function next(){ if(i<slides.length-1){i++;render();} }
function prev(){ if(i>0){i--;render();} }
document.addEventListener('keydown', e => { if(e.key==='ArrowRight') next(); if(e.key==='ArrowLeft') prev(); });
render();
</script>
</body>
</html>`;
  }

  return slides
    .map((s) => {
      const extra =
        s.chartData && s.chartData.labels?.length
          ? `\nGrafik (${s.chartData.title}): ${s.chartData.labels
              .map((l, idx) => `${l}: ${s.chartData?.values?.[idx] ?? 0} ${s.chartData?.unit ?? ''}`)
              .join(', ')}`
          : s.tableData && s.tableData.headers?.length
          ? `\nJadval (${s.tableData.title}): ${s.tableData.headers.join(' | ')}`
          : '';
      return `SLAYD ${s.slideNumber}: ${s.title}\nMuallif: ${authorName}\n${s.subtitle}\n${s.bullets
        .map((b) => `• ${b}`)
        .join('\n')}${extra}\nAsosiy fikr: ${s.highlightText}\nMa'ruzachi izohi: ${s.speakerNotes}`;
    })
    .join('\n\n====================================\n\n');
}

// 1. Presentation Generator Endpoint
app.post('/api/generate/presentation', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      authorName = "O'qituvchi",
      level = 'Maktab',
      language = "O'zbek",
      slideCount = 10,
      style = 'Minimalist',
      platform = 'gemini',
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const clampedCount = Math.max(5, Math.min(25, Number(slideCount) || 10));
    const cleanAuthor =
      typeof authorName === 'string' && authorName.trim() ? authorName.trim() : "O'qituvchi";
    const ai = getGeminiClient();

    const response = await generateContentWithRetry(ai, {
      contents: `Create a rigorous, academic-grade ${clampedCount}-slide educational presentation about "${topic}" prepared by "${cleanAuthor}" for education level "${level}" in "${style}" style.
${getLanguageInstruction(language, topic)}

REQUIREMENTS:
- Generate EXACTLY ${clampedCount} slides.
- Slide 1 is the Title Slide featuring the topic, level, and author "${cleanAuthor}".
- Include substantive academic content (definitions, mechanisms, formulas/principles, real-world metrics).
- Include AT LEAST 2 slides with visualType="chart" and realistic numeric "chartData" (type: 'bar' | 'line' | 'pie', title, 4-5 labels, matching numeric values, unit).
- Include AT LEAST 2 slides with visualType="table" and structured comparative "tableData" (title, 3-4 headers, 3-4 rows of same column length).
- Remaining slides use visualType="standard" with 3-4 concise scholarly bullets, 2-sentence speakerNotes, and 1-sentence highlightText.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slideNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  layoutTag: { type: Type.STRING },
                  visualType: { type: Type.STRING },
                  bullets: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  highlightText: { type: Type.STRING },
                  speakerNotes: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  chartData: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING },
                      title: { type: Type.STRING },
                      labels: { type: Type.ARRAY, items: { type: Type.STRING } },
                      values: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                      unit: { type: Type.STRING },
                    },
                    required: ['type', 'title', 'labels', 'values', 'unit'],
                  },
                  tableData: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                      rows: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                    },
                    required: ['title', 'headers', 'rows'],
                  },
                },
                required: [
                  'slideNumber',
                  'title',
                  'subtitle',
                  'layoutTag',
                  'visualType',
                  'bullets',
                  'highlightText',
                  'speakerNotes',
                  'visualPrompt',
                ],
              },
            },
          },
          required: ['slides'],
        },
      },
    });

    const raw = parseJsonSafe<{ slides?: unknown[] }>(
      response.text,
      'Prezentatsiya yaratishda javob bo‘sh qaytdi.'
    );

    const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
    if (rawSlides.length === 0) {
      throw new Error('Slaydlar shakllantirilmadi. Iltimos, qayta urinib ko‘ring.');
    }
    const slides = rawSlides.map((item, idx) => {
      const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const rawChart = s.chartData as Record<string, unknown> | undefined;
      const rawTable = s.tableData as Record<string, unknown> | undefined;

      const chartData =
        rawChart && Array.isArray(rawChart.labels) && Array.isArray(rawChart.values) && rawChart.labels.length > 0
          ? {
              type: (['bar', 'line', 'pie'].includes(String(rawChart.type))
                ? String(rawChart.type)
                : 'bar') as 'bar' | 'line' | 'pie',
              title: String(rawChart.title || topic),
              labels: rawChart.labels.map((l) => String(l)),
              values: rawChart.labels.map((_, i) => Number((rawChart.values as unknown[])[i]) || 0),
              unit: String(rawChart.unit || ''),
            }
          : undefined;

      const tableData =
        rawTable && Array.isArray(rawTable.headers) && Array.isArray(rawTable.rows) && rawTable.headers.length > 0
          ? {
              title: String(rawTable.title || topic),
              headers: rawTable.headers.map((h) => String(h)),
              rows: rawTable.rows.map((r) =>
                Array.isArray(r)
                  ? (rawTable.headers as unknown[]).map((_, cIdx) => String(r[cIdx] ?? ''))
                  : []
              ),
            }
          : undefined;

      const visualType =
        s.visualType === 'chart' && chartData
          ? 'chart'
          : s.visualType === 'table' && tableData
          ? 'table'
          : 'standard';

      return {
        slideNumber: Number(s.slideNumber) || idx + 1,
        title: String(s.title || `${topic} — ${idx + 1}-slayd`),
        subtitle: String(s.subtitle || ''),
        layoutTag: String(s.layoutTag || 'content'),
        visualType,
        bullets: Array.isArray(s.bullets) ? s.bullets.map((b) => String(b)) : [],
        highlightText: String(s.highlightText || ''),
        speakerNotes: String(s.speakerNotes || ''),
        visualPrompt: String(s.visualPrompt || ''),
        ...(chartData ? { chartData } : {}),
        ...(tableData ? { tableData } : {}),
      };
    });

    const platformExport = buildPlatformExportServer({
      topic,
      authorName: cleanAuthor,
      style,
      platform,
      slides,
    });

    res.json({
      topic,
      authorName: cleanAuthor,
      style,
      platform,
      slides,
      platformExport,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 2. Interactive Classroom Games Pack Endpoint (powers all 12 games)
app.post('/api/generate/games', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      level = 'Maktab',
      language = "O'zbek",
      difficulty = 'orta',
      questionCount = 10,
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const qCount = [5, 10, 15, 20].includes(Number(questionCount)) ? Number(questionCount) : 10;
    const totalQuizQuestions = Math.min(24, Math.max(12, qCount * 2));
    const ai = getGeminiClient();

    const difficultyMap: Record<string, string> = {
      oson: 'Easy / introductory foundational questions suitable for warm-up',
      orta: 'Medium / balanced analytical and conceptual classroom questions',
      qiyin: 'Hard / deep problem-solving, edge cases, and Olympiad-level questions',
    };

    const response = await generateContentWithRetry(ai, {
      contents: `Generate a complete classroom game pack for the topic "${topic}" (Education level: ${level}).
Difficulty: ${difficultyMap[difficulty] || difficultyMap.orta}.
${getLanguageInstruction(language, topic)}

Requirements:
1. "quizQuestions": Generate EXACTLY ${totalQuizQuestions} completely distinct, non-duplicate multiple-choice questions (so competing teams each receive separate unique questions!) with 4 concise options, correctIndex (0..3), short explanation, and points (100 to 500 scaling progressively).
2. "crosswordWords": Generate 8 single-word key terms directly from "${topic}" (uppercase, ONLY basic Latin letters A-Z without spaces, apostrophes, or hyphens, length 4 to 10 characters so they cleanly intersect on a crossword grid; if Uzbek term uses apostrophe like o'tkazgich, pick clean single-word Latin terms without apostrophe like DIOD, ANOD, KATOD, TOK, VOLT, ZANJIR, ELEKTRON, KUCHLANISH) plus concise clues in the target language.
3. "anagramWords": Generate 8 key single words (4 to 10 letters, uppercase A-Z without spaces/apostrophes) with hints and categories.
4. "matchingPairs": Generate 8 pairs of { id, term, definition } (concise, crystal clear).
5. "trueFalseItems": Generate EXACTLY ${qCount} True/False statements with boolean isTrue and concise explanation.
6. "fillBlanks": Generate EXACTLY ${qCount} sentences with a single key missing word/term ("sentenceBefore", "blankAnswer", "sentenceAfter", 3 plausible "distractors", and "hint").`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            quizQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                  points: { type: Type.INTEGER },
                },
                required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'points'],
              },
            },
            crosswordWords: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  clue: { type: Type.STRING },
                },
                required: ['word', 'clue'],
              },
            },
            anagramWords: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  category: { type: Type.STRING },
                },
                required: ['word', 'hint', 'category'],
              },
            },
            matchingPairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
                required: ['id', 'term', 'definition'],
              },
            },
            trueFalseItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  statement: { type: Type.STRING },
                  isTrue: { type: Type.BOOLEAN },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'statement', 'isTrue', 'explanation'],
              },
            },
            fillBlanks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  sentenceBefore: { type: Type.STRING },
                  blankAnswer: { type: Type.STRING },
                  sentenceAfter: { type: Type.STRING },
                  distractors: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  hint: { type: Type.STRING },
                },
                required: [
                  'id',
                  'sentenceBefore',
                  'blankAnswer',
                  'sentenceAfter',
                  'distractors',
                  'hint',
                ],
              },
            },
          },
          required: [
            'topic',
            'difficulty',
            'quizQuestions',
            'crosswordWords',
            'anagramWords',
            'matchingPairs',
            'trueFalseItems',
            'fillBlanks',
          ],
        },
      },
    });

    const data = parseJsonSafe(response.text, 'O‘yin savollarini yaratishda xatolik yuz berdi.');
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 3. Tests & Quizzes Generator Endpoint
app.post('/api/generate/tests', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      level = 'Maktab',
      language = "O'zbek",
      variantsCount = 2,
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const vCount = [1, 2, 4].includes(Number(variantsCount)) ? Number(variantsCount) : 2;
    const ai = getGeminiClient();

    const response = await generateContentWithRetry(ai, {
      contents: `Generate ${vCount} distinct classroom test variants (e.g., "1-variant", "2-variant"...) on the topic "${topic}" for "${level}".
${getLanguageInstruction(language, topic)}
Each variant MUST have unique questions (not duplicates across variants!) and include:
- 5 Multiple Choice questions (A, B, C, D) with correctOption ('A'|'B'|'C'|'D') and explanation
- 2 Open-ended questions with sampleAnswer and points
- 4 Matching items (leftItem, rightItem)
- 1 Case-study (Keys-stadi) problem with title, scenario, 2 tasks, and solutionGuide.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            variantsCount: { type: Type.INTEGER },
            variants: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  variantName: { type: Type.STRING },
                  multipleChoice: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        number: { type: Type.INTEGER },
                        question: { type: Type.STRING },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        correctOption: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                      },
                      required: ['number', 'question', 'options', 'correctOption', 'explanation'],
                    },
                  },
                  openEnded: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        number: { type: Type.INTEGER },
                        question: { type: Type.STRING },
                        sampleAnswer: { type: Type.STRING },
                        points: { type: Type.INTEGER },
                      },
                      required: ['number', 'question', 'sampleAnswer', 'points'],
                    },
                  },
                  matching: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        number: { type: Type.INTEGER },
                        leftItem: { type: Type.STRING },
                        rightItem: { type: Type.STRING },
                      },
                      required: ['number', 'leftItem', 'rightItem'],
                    },
                  },
                  caseStudy: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      scenario: { type: Type.STRING },
                      tasks: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      solutionGuide: { type: Type.STRING },
                    },
                    required: ['title', 'scenario', 'tasks', 'solutionGuide'],
                  },
                },
                required: ['variantName', 'multipleChoice', 'openEnded', 'matching', 'caseStudy'],
              },
            },
          },
          required: ['topic', 'variantsCount', 'variants'],
        },
      },
    });

    const data = parseJsonSafe(response.text, 'Test materiallarini yaratishda xatolik yuz berdi.');
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 4. Lesson Plan & Pedagogical Methods Endpoint
app.post('/api/generate/lesson-plan', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      level = 'Maktab',
      language = "O'zbek",
      durationMinutes = 45,
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const duration = Number(durationMinutes) === 80 ? 80 : 45;
    const ai = getGeminiClient();

    const response = await generateContentWithRetry(ai, {
      contents: `Create a detailed ${duration}-minute lesson plan ("Dars ishlanmasi") and 8 ready-to-use interactive pedagogical methods adapted directly to "${topic}" for "${level}".
${getLanguageInstruction(language, topic)}
Include:
- Educational, upbringing, and developmental objectives
- Equipment needed
- 6 stages totaling ${duration} minutes: Tashkiliy qism, O'tilgan mavzuni so'rash, Yangi mavzu bayoni, Mustahkamlash, Baholash, Uyga vazifa
- All 8 interactive pedagogical methods filled with real topic-specific content:
  1. insert (4 textBlocks with symbol 'V'|'+'|'-'|'?', concept, note)
  2. klaster (centerTopic + 4 branches each with 2-3 subItems)
  3. bbb (know, wantToKnow, learned arrays of 3 items each)
  4. sinkveyn (1 noun, 2 adjectives, 3 verbs, 1 four-word phrase, 1 synonym)
  5. fishbone (problem, 3 causes, 3 facts, conclusion)
  6. brainstorm (centralPrompt + 5 sampleIdeas)
  7. caseStudy (situation, 2 questions, expectedDecision)
  8. venn (leftTitle, rightTitle, leftOnly, shared, rightOnly comparing two core concepts of the topic)`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            durationMinutes: { type: Type.INTEGER },
            objectives: {
              type: Type.OBJECT,
              properties: {
                educational: { type: Type.STRING },
                upbringing: { type: Type.STRING },
                developmental: { type: Type.STRING },
              },
              required: ['educational', 'upbringing', 'developmental'],
            },
            equipment: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            stages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stageName: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                  teacherActivity: { type: Type.STRING },
                  studentActivity: { type: Type.STRING },
                  expectedOutcome: { type: Type.STRING },
                },
                required: [
                  'stageName',
                  'durationMinutes',
                  'teacherActivity',
                  'studentActivity',
                  'expectedOutcome',
                ],
              },
            },
            methods: {
              type: Type.OBJECT,
              properties: {
                insert: {
                  type: Type.OBJECT,
                  properties: {
                    textBlocks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          symbol: { type: Type.STRING },
                          concept: { type: Type.STRING },
                          note: { type: Type.STRING },
                        },
                        required: ['symbol', 'concept', 'note'],
                      },
                    },
                  },
                  required: ['textBlocks'],
                },
                klaster: {
                  type: Type.OBJECT,
                  properties: {
                    centerTopic: { type: Type.STRING },
                    branches: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          subItems: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                        },
                        required: ['title', 'subItems'],
                      },
                    },
                  },
                  required: ['centerTopic', 'branches'],
                },
                bbb: {
                  type: Type.OBJECT,
                  properties: {
                    know: { type: Type.ARRAY, items: { type: Type.STRING } },
                    wantToKnow: { type: Type.ARRAY, items: { type: Type.STRING } },
                    learned: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['know', 'wantToKnow', 'learned'],
                },
                sinkveyn: {
                  type: Type.OBJECT,
                  properties: {
                    noun: { type: Type.STRING },
                    adjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                    verbs: { type: Type.ARRAY, items: { type: Type.STRING } },
                    phrase: { type: Type.STRING },
                    synonym: { type: Type.STRING },
                  },
                  required: ['noun', 'adjectives', 'verbs', 'phrase', 'synonym'],
                },
                fishbone: {
                  type: Type.OBJECT,
                  properties: {
                    problem: { type: Type.STRING },
                    causes: { type: Type.ARRAY, items: { type: Type.STRING } },
                    facts: { type: Type.ARRAY, items: { type: Type.STRING } },
                    conclusion: { type: Type.STRING },
                  },
                  required: ['problem', 'causes', 'facts', 'conclusion'],
                },
                brainstorm: {
                  type: Type.OBJECT,
                  properties: {
                    centralPrompt: { type: Type.STRING },
                    sampleIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['centralPrompt', 'sampleIdeas'],
                },
                caseStudy: {
                  type: Type.OBJECT,
                  properties: {
                    situation: { type: Type.STRING },
                    questions: { type: Type.ARRAY, items: { type: Type.STRING } },
                    expectedDecision: { type: Type.STRING },
                  },
                  required: ['situation', 'questions', 'expectedDecision'],
                },
                venn: {
                  type: Type.OBJECT,
                  properties: {
                    leftTitle: { type: Type.STRING },
                    rightTitle: { type: Type.STRING },
                    leftOnly: { type: Type.ARRAY, items: { type: Type.STRING } },
                    shared: { type: Type.ARRAY, items: { type: Type.STRING } },
                    rightOnly: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['leftTitle', 'rightTitle', 'leftOnly', 'shared', 'rightOnly'],
                },
              },
              required: [
                'insert',
                'klaster',
                'bbb',
                'sinkveyn',
                'fishbone',
                'brainstorm',
                'caseStudy',
                'venn',
              ],
            },
          },
          required: ['topic', 'durationMinutes', 'objectives', 'equipment', 'stages', 'methods'],
        },
      },
    });

    const data = parseJsonSafe(response.text, 'Dars rejasini yaratishda xatolik yuz berdi.');
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 5. Handouts & Student Lecture Notes Endpoint
app.post('/api/generate/handouts', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      level = 'Maktab',
      language = "O'zbek",
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await generateContentWithRetry(ai, {
      contents: `Generate student lecture notes ("Konspekt"), glossary terms, key rules/formulas, and 4 printable worksheet cards ("Tarqatma kartochkalar") for the topic "${topic}" at "${level}" level.
${getLanguageInstruction(language, topic)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            summaryTitle: { type: Type.STRING },
            introduction: { type: Type.STRING },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  heading: { type: Type.STRING },
                  content: { type: Type.STRING },
                  keyPoints: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['heading', 'content', 'keyPoints'],
              },
            },
            glossary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
                required: ['term', 'definition'],
              },
            },
            formulasAndRules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  expression: { type: Type.STRING },
                  usageNote: { type: Type.STRING },
                },
                required: ['label', 'expression', 'usageNote'],
              },
            },
            worksheetCards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cardNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  taskDescription: { type: Type.STRING },
                  questionPrompt: { type: Type.STRING },
                },
                required: ['cardNumber', 'title', 'taskDescription', 'questionPrompt'],
              },
            },
          },
          required: [
            'topic',
            'summaryTitle',
            'introduction',
            'sections',
            'glossary',
            'formulasAndRules',
            'worksheetCards',
          ],
        },
      },
    });

    const data = parseJsonSafe(response.text, 'Konspekt va tarqatma materiallar yaratishda xatolik yuz berdi.');
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 6. Grading Rubrics & Differentiated Homework Endpoint
app.post('/api/generate/rubrics', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      level = 'Maktab',
      language = "O'zbek",
    } = req.body;

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Mavzu kiritilishi shart.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await generateContentWithRetry(ai, {
      contents: `Generate differentiated 3-tier homework tasks (reproductive, productive, creative) and a 4-criterion grading rubric table totaling 100% (100 points) for the topic "${topic}" at "${level}" level.
${getLanguageInstruction(language, topic)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            homework: {
              type: Type.OBJECT,
              properties: {
                reproductive: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['title', 'tasks'],
                },
                productive: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['title', 'tasks'],
                },
                creative: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['title', 'tasks'],
                },
              },
              required: ['reproductive', 'productive', 'creative'],
            },
            criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterionName: { type: Type.STRING },
                  weightPercent: { type: Type.INTEGER },
                  maxPoints: { type: Type.INTEGER },
                  levels: {
                    type: Type.OBJECT,
                    properties: {
                      excellent: { type: Type.STRING },
                      good: { type: Type.STRING },
                      satisfactory: { type: Type.STRING },
                      needsImprovement: { type: Type.STRING },
                    },
                    required: ['excellent', 'good', 'satisfactory', 'needsImprovement'],
                  },
                },
                required: ['criterionName', 'weightPercent', 'maxPoints', 'levels'],
              },
            },
          },
          required: ['topic', 'homework', 'criteria'],
        },
      },
    });

    const data = parseJsonSafe(response.text, 'Baholash mezonlari yaratishda xatolik yuz berdi.');
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
