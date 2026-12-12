import { NextResponse } from "next/server";
import { Prisma } from "../src/generated/prisma/client";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly field?: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    field?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.field = field;
    this.details = details;
  }
}

export interface ErrorResponsePayload {
  error: {
    code: string;
    message: string;
    field?: string;
    details?: unknown;
  };
}

function extractUniqueField(meta: unknown): string {
  if (!meta || typeof meta !== "object") {
    return "field";
  }

  const record = meta as Record<string, unknown>;
  let fieldName = "";

  if (Array.isArray(record.target) && record.target.length > 0) {
    fieldName = String(record.target[0]);
  } else if (typeof record.target === "string" && record.target.trim()) {
    fieldName = record.target.trim();
  }

  const adapterError = record.driverAdapterError as
    | { cause?: { constraint?: { fields?: string[]; index?: string } } }
    | undefined;

  if (!fieldName && adapterError?.cause?.constraint?.fields?.length) {
    fieldName = adapterError.cause.constraint.fields[0];
  }

  if (!fieldName && adapterError?.cause?.constraint?.index) {
    fieldName = adapterError.cause.constraint.index;
  }

  const cleaned = fieldName
    .replace(/^Student_/, "")
    .replace(/_key$/, "")
    .replace(/_idx$/, "");

  return cleaned || "field";
}

export function handleApiError(
  error: unknown,
): NextResponse<ErrorResponsePayload> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.field ? { field: error.field } : {}),
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": {
        const field = extractUniqueField(error.meta);
        return NextResponse.json(
          {
            error: {
              code: "CONFLICT",
              field,
              message: `A record with that ${field} already exists.`,
            },
          },
          { status: 409 },
        );
      }
      case "P2003":
        return NextResponse.json(
          {
            error: {
              code: "INVALID_REFERENCE",
              message: "Referenced record does not exist.",
            },
          },
          { status: 400 },
        );
      case "P2025":
        return NextResponse.json(
          {
            error: {
              code: "NOT_FOUND",
              message: "Requested record was not found.",
            },
          },
          { status: 404 },
        );
      default:
        return NextResponse.json(
          {
            error: {
              code: "DATABASE_ERROR",
              message: "Database operation failed.",
            },
          },
          { status: 400 },
        );
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input sent to database.",
        },
      },
      { status: 400 },
    );
  }

  console.error("Unhandled API Error:", error);

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 },
  );
}
