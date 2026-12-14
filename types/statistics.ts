export interface StatisticsDay {
  date: string;
  vitaminC: number;
  calcium: number;
  calciumPhosphorusRatio: number;
  vitaminCGoalMin: number;
  vitaminCGoalMax: number;
  calciumGoalMin: number;
  calciumGoalMax: number;
  hasHighOxalates: boolean;
  allGoalsInRange: boolean;
}

export interface Statistics {
  periodDays: number;
  periodEndDate: string;
  daysRecorded: number;
  balancedDays: number;
  dailySummaries: StatisticsDay[];
  mealsRecorded: number;

  averages: {
    vitaminC: number;
    calcium: number;
    calciumPhosphorusRatio: number;
  };

  highOxalateDays: number;

  recommendations: string[];
}
