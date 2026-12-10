import { NextResponse, type NextRequest } from "next/server";
import { requireCanonicalTenantRequest, tenantContextFailure } from "@/packages/tenant-context/server";

export async function proxy(request: NextRequest) {
  try {
    await requireCanonicalTenantRequest(request);
    return NextResponse.next();
  } catch (error) {
    return tenantContextFailure(error);
  }
}

export const config = { matcher: ["/api/((?!health(?:/|$)).*)"] };
