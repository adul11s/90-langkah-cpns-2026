export type ProgressV1 = {
  schemaVersion: 1;
  currentDay: number;
  completedDays: number[];
  lessonStates: Record<
    string,
    {
      status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
      startedAt?: string;
      completedAt?: string;
    }
  >;
  updatedAt: string;
};
