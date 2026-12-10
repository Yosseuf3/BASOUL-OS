export type AccountingCapability =
  | "accounts.read" | "accounts.write" | "journals.write"
  | "sales.read" | "sales.write" | "purchases.read" | "purchases.write"
  | "payments.write" | "inventory.read" | "inventory.adjust"
  | "reports.read" | "team.manage";

const MATRIX: Record<string, ReadonlySet<AccountingCapability>> = {
  owner: new Set(["accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","inventory.adjust","reports.read","team.manage"]),
  admin: new Set(["accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","inventory.adjust","reports.read","team.manage"]),
  accountant: new Set(["accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","reports.read"]),
  member: new Set(["accounts.read","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","reports.read"]),
  viewer: new Set(["accounts.read","sales.read","purchases.read","inventory.read","reports.read"]),
};

export function can(roleCodes: string[], capability: AccountingCapability) {
  return roleCodes.some((role) => MATRIX[role]?.has(capability));
}

export function contactWriteCapability(kind: "customer" | "supplier"): AccountingCapability {
  return kind === "customer" ? "sales.write" : "purchases.write";
}
