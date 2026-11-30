import type { TeamCount } from '../../types';

export interface TeamInfo {
  id: number;
  name: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  barColor: string;
}

const TEAM_PALETTE: TeamInfo[] = [
  {
    id: 0,
    name: '1-guruh (Ko‘k)',
    accentBg: 'bg-blue-600',
    accentText: 'text-blue-700',
    accentBorder: 'border-blue-300',
    barColor: '#2563EB',
  },
  {
    id: 1,
    name: '2-guruh (Indigo)',
    accentBg: 'bg-indigo-600',
    accentText: 'text-indigo-700',
    accentBorder: 'border-indigo-300',
    barColor: '#4F46E5',
  },
  {
    id: 2,
    name: '3-guruh (Zumrad)',
    accentBg: 'bg-emerald-600',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-300',
    barColor: '#059669',
  },
  {
    id: 3,
    name: '4-guruh (Qahrabo)',
    accentBg: 'bg-amber-600',
    accentText: 'text-amber-700',
    accentBorder: 'border-amber-300',
    barColor: '#D97706',
  },
];

export function createTeams(teamCount: TeamCount): TeamInfo[] {
  if (teamCount === 1) {
    return [
      {
        id: 0,
        name: 'Yakka ishtirokchi',
        accentBg: 'bg-indigo-600',
        accentText: 'text-indigo-700',
        accentBorder: 'border-indigo-300',
        barColor: '#4F46E5',
      },
    ];
  }
  return TEAM_PALETTE.slice(0, teamCount);
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
