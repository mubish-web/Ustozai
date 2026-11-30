export type EducationLevel = 'Maktab' | 'Litsey/Kollej' | 'OTM';
export type ContentLanguage = "O'zbek" | 'Rus' | 'Ingliz';

export type ModuleId =
  | 'presentation'
  | 'games'
  | 'tests'
  | 'lesson-plan'
  | 'handouts'
  | 'rubrics';

export type PresentationStyle =
  | 'Minimalist'
  | 'Akademik/Ilmiy'
  | 'Zamonaviy/Kreativ'
  | 'Bolalar uchun yorqin'
  | "Qorong'u";

export type AIPlatform = 'gamma' | 'claude' | 'gemini';

export interface SlideChartData {
  type: 'bar' | 'line' | 'pie';
  title: string;
  labels: string[];
  values: number[];
  unit: string;
}

export interface SlideTableData {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SlideItem {
  slideNumber: number;
  title: string;
  subtitle: string;
  layoutTag: string;
  visualType: 'standard' | 'chart' | 'table';
  bullets: string[];
  highlightText: string;
  speakerNotes: string;
  visualPrompt: string;
  chartData?: SlideChartData;
  tableData?: SlideTableData;
}

export interface PresentationData {
  topic: string;
  authorName: string;
  style: PresentationStyle;
  platform: AIPlatform;
  slides: SlideItem[];
  platformExport: string;
}

export type GameDifficulty = 'oson' | 'orta' | 'qiyin';
export type TeamCount = 1 | 2 | 3 | 4;
export type GameTimerSeconds = 60 | 180 | 300 | 0;

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  points: number;
}

export interface CrosswordEntry {
  word: string;
  clue: string;
}

export interface AnagramEntry {
  word: string;
  hint: string;
  category: string;
}

export interface MatchingPair {
  id: string;
  term: string;
  definition: string;
}

export interface TrueFalseItem {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface FillBlankItem {
  id: string;
  sentenceBefore: string;
  blankAnswer: string;
  sentenceAfter: string;
  distractors: string[];
  hint: string;
}

export interface GamePackData {
  topic: string;
  difficulty: GameDifficulty;
  quizQuestions: QuizQuestion[];
  crosswordWords: CrosswordEntry[];
  anagramWords: AnagramEntry[];
  matchingPairs: MatchingPair[];
  trueFalseItems: TrueFalseItem[];
  fillBlanks: FillBlankItem[];
}

export interface TestVariant {
  variantName: string;
  multipleChoice: Array<{
    number: number;
    question: string;
    options: [string, string, string, string];
    correctOption: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  }>;
  openEnded: Array<{
    number: number;
    question: string;
    sampleAnswer: string;
    points: number;
  }>;
  matching: Array<{
    number: number;
    leftItem: string;
    rightItem: string;
  }>;
  caseStudy: {
    title: string;
    scenario: string;
    tasks: string[];
    solutionGuide: string;
  };
}

export interface TestData {
  topic: string;
  variantsCount: 1 | 2 | 4;
  variants: TestVariant[];
}

export interface LessonStage {
  stageName: string;
  durationMinutes: number;
  teacherActivity: string;
  studentActivity: string;
  expectedOutcome: string;
}

export interface LessonPlanData {
  topic: string;
  durationMinutes: 45 | 80;
  objectives: {
    educational: string;
    upbringing: string;
    developmental: string;
  };
  equipment: string[];
  stages: LessonStage[];
  methods: {
    insert: {
      textBlocks: Array<{ symbol: 'V' | '+' | '-' | '?'; concept: string; note: string }>;
    };
    klaster: {
      centerTopic: string;
      branches: Array<{ title: string; subItems: string[] }>;
    };
    bbb: {
      know: string[];
      wantToKnow: string[];
      learned: string[];
    };
    sinkveyn: {
      noun: string;
      adjectives: [string, string];
      verbs: [string, string, string];
      phrase: string;
      synonym: string;
    };
    fishbone: {
      problem: string;
      causes: string[];
      facts: string[];
      conclusion: string;
    };
    brainstorm: {
      centralPrompt: string;
      sampleIdeas: string[];
    };
    caseStudy: {
      situation: string;
      questions: string[];
      expectedDecision: string;
    };
    venn: {
      leftTitle: string;
      rightTitle: string;
      leftOnly: string[];
      shared: string[];
      rightOnly: string[];
    };
  };
}

export interface HandoutData {
  topic: string;
  summaryTitle: string;
  introduction: string;
  sections: Array<{
    heading: string;
    content: string;
    keyPoints: string[];
  }>;
  glossary: Array<{
    term: string;
    definition: string;
  }>;
  formulasAndRules: Array<{
    label: string;
    expression: string;
    usageNote: string;
  }>;
  worksheetCards: Array<{
    cardNumber: number;
    title: string;
    taskDescription: string;
    questionPrompt: string;
  }>;
}

export interface RubricData {
  topic: string;
  homework: {
    reproductive: {
      title: string;
      tasks: string[];
    };
    productive: {
      title: string;
      tasks: string[];
    };
    creative: {
      title: string;
      tasks: string[];
    };
  };
  criteria: Array<{
    criterionName: string;
    weightPercent: number;
    maxPoints: number;
    levels: {
      excellent: string;
      good: string;
      satisfactory: string;
      needsImprovement: string;
    };
  }>;
}
