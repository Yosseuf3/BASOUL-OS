import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CanonicalMembership } from "@/lib/membership";

const keyForUser = (authUserId: string) => `basoul-accounting:last-organization:${authUserId}`;

export async function restoreValidatedOrganization(
  authUserId: string,
  memberships: CanonicalMembership[],
): Promise<string | null> {
  const storedOrganizationId = await AsyncStorage.getItem(keyForUser(authUserId));
  if (!storedOrganizationId) return null;

  const isStillActive = memberships.some(
    (membership) => membership.organizationId === storedOrganizationId,
  );

  if (!isStillActive) {
    await AsyncStorage.removeItem(keyForUser(authUserId));
    return null;
  }

  return storedOrganizationId;
}

export async function persistSelectedOrganization(authUserId: string, organizationId: string) {
  await AsyncStorage.setItem(keyForUser(authUserId), organizationId);
}

export async function clearSelectedOrganization(authUserId: string) {
  await AsyncStorage.removeItem(keyForUser(authUserId));
}
