import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { AppError } from "./api-error";

const STORAGE_ROOT = path.resolve(process.cwd(), "storage", "submissions");
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    ".docx",
};

function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName || "submission");
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.slice(0, 120) || "submission";
}

function isInsideStorageRoot(candidatePath: string): boolean {
  const resolvedRoot = path.resolve(STORAGE_ROOT);
  const resolvedCandidate = path.resolve(candidatePath);
  return (
    resolvedCandidate === resolvedRoot ||
    resolvedCandidate.startsWith(`${resolvedRoot}${path.sep}`)
  );
}

export function validateUploadedFile(file: File): {
  safeName: string;
  mimeType: string;
  extension: string;
  size: number;
} {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new AppError(
      "A PDF or DOCX file is required.",
      400,
      "VALIDATION_ERROR",
      "file",
    );
  }

  if (file.size <= 0) {
    throw new AppError(
      "Uploaded file is empty.",
      400,
      "VALIDATION_ERROR",
      "file",
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new AppError(
      "File size must be 10 MB or less.",
      400,
      "FILE_TOO_LARGE",
      "file",
    );
  }

  const safeName = sanitizeFileName(file.name);
  const ext = path.extname(safeName).toLowerCase();
  const mimeType = file.type;
  const expectedExt = ALLOWED_MIME_TO_EXT[mimeType];

  if (!expectedExt || ext !== expectedExt) {
    throw new AppError(
      "Only PDF (.pdf) and Word (.docx) files are allowed.",
      400,
      "INVALID_FILE_TYPE",
      "file",
    );
  }

  return {
    safeName,
    mimeType,
    extension: ext,
    size: file.size,
  };
}

export async function saveSubmissionFile(params: {
  assessmentId: string;
  studentId: string;
  file: File;
}): Promise<{
  storagePath: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
}> {
  const meta = validateUploadedFile(params.file);
  const folderPath = path.join(STORAGE_ROOT, params.assessmentId);

  // Automatically create folder hierarchy if it does not exist
  await fs.mkdir(folderPath, { recursive: true });

  const stamp = Date.now();
  const storedFileName = `${params.studentId}-${stamp}-${meta.safeName}`;
  const fullPath = path.join(folderPath, storedFileName);

  if (!isInsideStorageRoot(fullPath)) {
    throw new AppError("Invalid storage path.", 400, "INVALID_PATH", "file");
  }

  const arrayBuffer = await params.file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  await fs.writeFile(fullPath, buffer);

  // Store relative path from project root in database
  const relativeStoragePath = path.relative(process.cwd(), fullPath);

  return {
    storagePath: relativeStoragePath,
    fileName: meta.safeName,
    fileMimeType: meta.mimeType,
    fileSize: buffer.byteLength,
  };
}

export async function deleteSubmissionFile(
  relativeOrAbsolutePath: string | null | undefined,
): Promise<void> {
  if (!relativeOrAbsolutePath) return;
  const resolvedPath = path.resolve(process.cwd(), relativeOrAbsolutePath);
  if (!isInsideStorageRoot(resolvedPath)) return;

  try {
    await fs.unlink(resolvedPath);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("Failed to remove old submission file:", err);
    }
  }
}

export async function readSubmissionFile(
  relativeOrAbsolutePath: string,
): Promise<{
  buffer: Buffer;
  resolvedPath: string;
}> {
  const resolvedPath = path.resolve(process.cwd(), relativeOrAbsolutePath);
  if (!isInsideStorageRoot(resolvedPath)) {
    throw new AppError("Invalid file path.", 403, "FORBIDDEN_PATH");
  }

  try {
    const buffer = await fs.readFile(resolvedPath);
    return { buffer, resolvedPath };
  } catch {
    throw new AppError(
      "Submitted file could not be found on disk.",
      404,
      "FILE_NOT_FOUND",
    );
  }
}
