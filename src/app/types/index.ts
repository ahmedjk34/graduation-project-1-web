export type UserRole = "student" | "instructor" | "admin";

export interface Profile {
  id: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
}
