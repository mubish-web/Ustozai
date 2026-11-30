import type {
  AIPlatform,
  ContentLanguage,
  EducationLevel,
  GameDifficulty,
  GamePackData,
  HandoutData,
  LessonPlanData,
  PresentationData,
  PresentationStyle,
  RubricData,
  TestData,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const rawText = await res.text();
  let payload: Record<string, unknown> | null = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      payload = null;
    }
  }
  if (!res.ok) {
    const serverMsg =
      payload && typeof payload.error === 'string' && payload.error.trim()
        ? payload.error
        : null;
    throw new Error(
      serverMsg ||
        (res.status >= 500
          ? 'Server vaqtincha javob bermadi. Iltimos, qayta urinib ko‘ring.'
          : 'Server bilan bog‘lanishda xatolik yuz berdi.')
    );
  }
  if (!payload) {
    throw new Error('Serverdan kutilmagan formatdagi javob qaytdi.');
  }
  return payload as T;
}

export function generatePresentation(params: {
  topic: string;
  authorName: string;
  level: EducationLevel;
  language: ContentLanguage;
  slideCount: number;
  style: PresentationStyle;
  platform: AIPlatform;
}) {
  return postJson<PresentationData>('/api/generate/presentation', params);
}

export function generateGamePack(params: {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  difficulty: GameDifficulty;
  questionCount: number;
}) {
  return postJson<GamePackData>('/api/generate/games', params);
}

export function generateTests(params: {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  variantsCount: 1 | 2 | 4;
}) {
  return postJson<TestData>('/api/generate/tests', params);
}

export function generateLessonPlan(params: {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
  durationMinutes: 45 | 80;
}) {
  return postJson<LessonPlanData>('/api/generate/lesson-plan', params);
}

export function generateHandouts(params: {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
}) {
  return postJson<HandoutData>('/api/generate/handouts', params);
}

export function generateRubrics(params: {
  topic: string;
  level: EducationLevel;
  language: ContentLanguage;
}) {
  return postJson<RubricData>('/api/generate/rubrics', params);
}
