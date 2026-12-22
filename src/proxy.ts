import type { NextRequest } from "next/server";
import { handleRequest } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return handleRequest(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|offline\\.html|icons/|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
