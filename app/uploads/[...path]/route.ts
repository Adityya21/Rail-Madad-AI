import { NextRequest, NextResponse } from "next/server";
import { stat, readFile } from "fs/promises";
import path from "path";

// Serve uploaded files from the UPLOAD_DIR via /uploads/*
// This avoids requiring files to live under /public

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".pdf":
      return "application/pdf";
    case ".txt":
      return "text/plain; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

export async function GET(request: NextRequest, { params }: { params: { path: string[] } }) {
  try {
    const baseDir = process.env.UPLOAD_DIR || "./uploads";

    // Build absolute paths and sanitize to prevent path traversal
    const baseAbs = path.resolve(process.cwd(), baseDir);
    const fileAbs = path.resolve(baseAbs, ...params.path);

    if (!fileAbs.startsWith(baseAbs)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Ensure file exists and is a file
    const st = await stat(fileAbs).catch(() => null as any);
    if (!st || !st.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const data = await readFile(fileAbs);
    const mime = getMimeType(fileAbs);
    return new NextResponse(data as any, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("Static file serve error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
