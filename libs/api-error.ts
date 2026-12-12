import { NextResponse } from "next/server";
import { Prisma } from "../src/generated/prisma/client";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface ErrorResponsePayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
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
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(", ")
          : "unique field";
        return NextResponse.json(
          {
            error: {
              code: "CONFLICT",
              message: `A record with that ${target} already exists.`,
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
              message: "Referenced programme or related record does not exist.",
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
          message: "Invalid data sent to database query.",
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
