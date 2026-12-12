import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../libs/api-error";
import { getFeeLedger } from "../../../libs/fee-service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const programmeId = searchParams.get("programmeId") ?? undefined;
    const page = Number(searchParams.get("page") ?? "1");
    const pageSize = Number(searchParams.get("pageSize") ?? "5");

    const ledger = await getFeeLedger({
      q,
      status,
      programmeId,
      page: Number.isNaN(page) ? 1 : page,
      pageSize: Number.isNaN(pageSize) ? 5 : pageSize,
    });

    return NextResponse.json(ledger);
  } catch (error) {
    return handleApiError(error);
  }
}
