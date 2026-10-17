import type { Hobby } from "./hobby";

export const SkillLevel = {
  Beginner: "BEGINNER",
  Intermediate: "INTERMEDIATE",
  Advanced: "ADVANCED",
} as const;

export type SkillLevel = (typeof SkillLevel)[keyof typeof SkillLevel];

export interface CustomerProfile {
  customerId: string;
  skillLevel: SkillLevel;
  emailVerified: boolean;
  hobbies: Hobby[];
}

export interface UpdateCustomerProfileRequest {
  skillLevel?: SkillLevel;
}

export interface UpdateCustomerHobbiesRequest {
  hobbyIds: string[];
}
