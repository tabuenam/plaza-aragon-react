import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { syncAutomaticVacancies } from "@/lib/data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isAuthorizedCronRequest(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader) return false;
  const expected = `Bearer ${expectedSecret}`;
  const providedBuf = Buffer.from(authHeader);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!isAuthorizedCronRequest(authHeader, cronSecret)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const result = await syncAutomaticVacancies({
    client: createSupabaseAdminClient(),
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error ?? "Failed to sync vacancies" },
      { status: 500 }
    );
  }

  if (result.insertedCount > 0) {
    revalidatePath("/admin/rentabilidad");
    revalidatePath("/admin/historial");
    revalidatePath("/admin");
  }

  return NextResponse.json({
    ok: true,
    insertedCount: result.insertedCount,
    targetPeriod: result.targetPeriod,
  });
}
