/**
 * Shared domain constants (single source of truth for validation and typing).
 * Values come from the assignment contract — see AGENTS.md §23.
 */

export const ROLES = ["admin", "volunteer", "donor"] as const;
export type Role = (typeof ROLES)[number];

/** Default role applied on registration — clients can never supply a role. */
export const DEFAULT_ROLE: Role = "donor";

export const ACCOUNT_STATUSES = ["active", "blocked"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** Default account status applied on registration — clients can never supply a status. */
export const DEFAULT_STATUS: AccountStatus = "active";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === "string" && (ACCOUNT_STATUSES as readonly string[]).includes(value);
}
