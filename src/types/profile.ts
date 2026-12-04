export type ProfileV1 = {
  schemaVersion: 1;
  profileId: string;
  username: string;
  targetScore: number;
  targetMinistry: string;
  targetPosition?: string;
  createdAt: string;
  updatedAt: string;
};
