export interface EventData {
  id: string;
  date: string; // YYYY-MM-DD
  dept: string;
  title: string;
  totalCount: number;
  mealCount: number;
  note: string;
  updatedAt: string;
}

export interface CapacityData {
  date: string; // YYYY-MM-DD
  max: number;
  staff: number;
  updatedAt: string;
}

export type ViewMode = 'daily' | 'monthly';

export interface DailyStats {
  date: string;
  totalEvents: number;
  totalParticipants: number;
  totalMeals: number;
  maxCapacity: number;
  fixedStaff: number;
  remainingCapacity: number;
}