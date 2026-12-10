import { z } from "zod";

const passwordRules = z
  .string()
  .trim()
  .min(6, "Password must be at least 6 characters long")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

export const createUserSchema = z.object({
  firstname: z.string().trim().min(1, "First name is required"),
  lastname: z.string().trim().min(1, "Last name is required"),
  username: z.string().trim().min(1, "Username is required"),
  email: z.email("Invalid email address"),
  password: passwordRules,
});

export const updateUserSchema = createUserSchema.partial().exactOptional();

export type User = {
  id: string;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  password_hash: string;
  created_at?: Date;
  updated_at?: Date;
};

export type NewUserRecord = Omit<User, "id" | "created_at" | "updated_at">;
export type UpdateUserRecord = Partial<NewUserRecord>;
export type SafeUser = Omit<User, "password_hash">;
