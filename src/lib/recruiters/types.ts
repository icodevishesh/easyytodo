import { z } from "zod";

/**
 * Shape of a recruiter record stored in the `recruiter_details` collection.
 */
export interface RecruiterDetail {
  id: string;
  name: string;
  company: string;
  email: string[];
  phone: number[];
  notes?: string | null;
  createdBy?: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

/** JSON representation returned by API endpoints. */
export interface RecruiterDetailJson {
  id: string;
  name: string;
  company: string;
  email: string[];
  phone: number[];
  notes?: string | null;
  created_by?: string | null;
  created_at: number;
  updated_at: number;
}

/** Converts a DB RecruiterDetail to API JSON response. */
export function toRecruiterJson(doc: RecruiterDetail): RecruiterDetailJson {
  return {
    id: doc.id,
    name: doc.name,
    company: doc.company,
    email: doc.email || [],
    phone: doc.phone || [],
    notes: doc.notes ?? null,
    created_by: doc.createdBy ?? null,
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
  };
}

/** Helper to sanitize phone input to number */
const phoneSchema = z
  .union([z.number(), z.string()])
  .transform((val, ctx) => {
    if (typeof val === "number") {
      if (!Number.isFinite(val) || val <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Phone number must be a positive number",
        });
        return z.NEVER;
      }
      return Math.round(val);
    }
    const digitsOnly = val.replace(/\D/g, "");
    if (!digitsOnly) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid phone number",
      });
      return z.NEVER;
    }
    const num = Number(digitsOnly);
    if (!Number.isFinite(num) || num <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone number must be valid",
      });
      return z.NEVER;
    }
    return num;
  });

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email cannot be empty")
  .email("Invalid email address");

export const createRecruiterSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  company: z.string().trim().min(1, "Company is required"),
  email: z.array(emailSchema).default([]),
  phone: z.array(phoneSchema).default([]),
  notes: z.string().trim().nullable().optional(),
});

export type CreateRecruiterInput = z.infer<typeof createRecruiterSchema>;

export const patchRecruiterSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").optional(),
  company: z.string().trim().min(1, "Company cannot be empty").optional(),
  email: z.array(emailSchema).optional(),
  phone: z.array(phoneSchema).optional(),
  notes: z.string().trim().nullable().optional(),
});

export type PatchRecruiterInput = z.infer<typeof patchRecruiterSchema>;

export const listRecruitersQuerySchema = z.object({
  q: z.string().trim().optional(),
  limit: z.coerce.number().int().positive().max(200).default(100),
});

export type ListRecruitersQuery = {
  q?: string;
  limit?: number;
};
