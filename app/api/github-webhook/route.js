import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { profile } from "../../../lib/profile";
export async function POST(request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 404 });
  const body = await request.text(),
    signature = Buffer.from(request.headers.get("x-hub-signature-256") || "");
  const expected = Buffer.from(
    "sha256=" + createHmac("sha256", secret).update(body).digest("hex"),
  );
  if (
    signature.length !== expected.length ||
    !timingSafeEqual(signature, expected)
  )
    return new Response(null, { status: 401 });
  let event;
  try {
    event = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event.repository?.owner?.login === profile.handle)
    revalidateTag("portfolio-projects", { expire: 0 });
  return new Response(null, { status: 204 });
}
