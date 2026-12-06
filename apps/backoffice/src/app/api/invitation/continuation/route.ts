import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { loadRootEnvironment } from "@naila/config";

loadRootEnvironment(
  existsSync(resolve(process.cwd(), ".env")) ? process.cwd() : resolve(process.cwd(), "../.."),
  process.env.NODE_ENV === "production" ? "production" : "development",
);

const cookieName = "naila_invitation_continuation";
const maxAge = 10 * 60;
const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
function key() {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret) throw new Error("AUTH_JWT_SECRET must be configured for invitation continuation");
  return createHash("sha256").update(secret).digest();
}
function seal(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const value = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), value].map((part) => part.toString("base64url")).join(".");
}
function open(value: string) {
  const [iv, tag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}
function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return !origin || origin === request.nextUrl.origin;
}
function unavailable(request: NextRequest, status: number) {
  if (status === 404 || status === 409 || status === 410)
    return NextResponse.redirect(new URL("/invitations/accept?invalid=1", request.url));
  return NextResponse.redirect(
    new URL("/invitations/accept?error=service_unavailable", request.url),
  );
}
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    const value = request.cookies.get(cookieName)?.value;
    if (!value) return NextResponse.json({ active: false }, { status: 200 });
    try {
      const continuationToken = open(value);
      const response = await fetch(
        `${apiBase}/api/v1/invitations/${encodeURIComponent(continuationToken)}`,
        { cache: "no-store" },
      );
      if (!response.ok)
        return NextResponse.json(
          {
            error:
              response.status >= 500 ? "invitation_service_unavailable" : "invitation_unavailable",
          },
          { status: response.status >= 500 ? 502 : 410 },
        );
      const body = await response.json();
      return NextResponse.json({ active: true, data: body });
    } catch {
      return NextResponse.json({ error: "invitation_service_unavailable" }, { status: 503 });
    }
  }
  if (token.length > 512)
    return NextResponse.redirect(new URL("/invitations/accept?invalid=1", request.url));
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/v1/invitations/${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
  } catch {
    return unavailable(request, 503);
  }
  if (!response.ok) return unavailable(request, response.status);
  const result = NextResponse.redirect(new URL("/invitations/accept", request.url));
  result.cookies.set(cookieName, seal(token), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/invitation",
    maxAge,
  });
  return result;
}
export async function POST(request: NextRequest) {
  if (!sameOrigin(request))
    return NextResponse.json({ error: "origin_forbidden" }, { status: 403 });
  const value = request.cookies.get(cookieName)?.value;
  const authorization = request.headers.get("authorization");
  if (!value || !authorization?.startsWith("Bearer "))
    return NextResponse.json({ error: "invitation_context_required" }, { status: 401 });
  let token: string;
  try {
    token = open(value);
  } catch {
    return NextResponse.json({ error: "invitation_unavailable" }, { status: 410 });
  }
  const response = await fetch(
    `${apiBase}/api/v1/invitations/${encodeURIComponent(token)}/accept`,
    {
      method: "POST",
      headers: { authorization, "content-type": "application/json" },
      cache: "no-store",
    },
  );

  const body = await response.text();
  const result = new NextResponse(body, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
  });
  if (response.ok) {
    result.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/invitation",
      maxAge: 0,
    });
  }
  return result;
}
