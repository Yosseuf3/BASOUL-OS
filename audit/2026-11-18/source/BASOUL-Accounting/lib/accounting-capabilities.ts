export type AccountingCapability =
  | "accounts.read"
  | "accounts.write"
  | "journals.write"
  | "sales.read"
  | "sales.write"
  | "purchases.read"
  | "purchases.write"
  | "payments.write"
  | "inventory.read"
  | "inventory.adjust"
  | "reports.read"
  | "team.manage";

const MATRIX: Record<string, ReadonlySet<AccountingCapability>> = {
  owner: new Set<AccountingCapability>([
    "accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","inventory.adjust","reports.read","team.manage",
  ]),
  admin: new Set<AccountingCapability>([
    "accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","inventory.adjust","reports.read","team.manage",
  ]),
  accountant: new Set<AccountingCapability>([
    "accounts.read","accounts.write","journals.write","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","reports.read",
  ]),
  member: new Set<AccountingCapability>([
    "accounts.read","sales.read","sales.write","purchases.read","purchases.write","payments.write","inventory.read","reports.read",
  ]),
  viewer: new Set<AccountingCapability>(["accounts.read","sales.read","purchases.read","inventory.read","reports.read"]),
};

export function can(roleCodes: string[], capability: AccountingCapability) {
  return roleCodes.some((role) => MATRIX[role]?.has(capability));
}

export function capabilitiesFor(roleCodes: string[]) {
  const result = new Set<AccountingCapability>();
  roleCodes.forEach((role) => MATRIX[role]?.forEach((capability) => result.add(capability)));
  return result;
}
