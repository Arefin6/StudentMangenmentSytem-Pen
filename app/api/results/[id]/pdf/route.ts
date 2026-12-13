import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../../../libs/api-error";
import { getPublishedResultForPdf } from "../../../../../libs/result-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role") === "student" ? "student" : "staff";

    const { fileName, pdfBuffer } = await getPublishedResultForPdf(id, role);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
