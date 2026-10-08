<<<<<<< Updated upstream
export type UserRole = "admin" | "staff" | "store" | "baker";
=======
export type UserRole = "admin" | "manager" | "staff" | "bakerstaff";
>>>>>>> Stashed changes

export type BakingExperience = "beginner" | "intermediate" | "advanced" | "professional";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  createdAt: string;
  /** `false` until a new sign-up finishes onboarding; absent on seeded users. */
  onboardingCompleted?: boolean;
  experience?: BakingExperience;
  interests?: string[];
}
