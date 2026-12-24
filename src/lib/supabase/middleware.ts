import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

const AUTH_ROUTES = new Set(["/login", "/register", "/forgot-password"]);
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/transactions",
  "/budgets",
  "/categories",
  "/accounts",
  "/reports",
  "/settings",
  "/onboarding",
];

function stripLocale(pathname: string): { locale: string | null; rest: string } {
  const segments = pathname.split("/");
  const candidate = segments[1];
  if (isValidLocale(candidate)) {
    const remainder = `/${segments.slice(2).join("/")}`;
    return {
      locale: candidate,
      rest: remainder === "/" ? "/" : remainder.replace(/\/+$/, ""),
    };
  }
  return { locale: null, rest: pathname };
}

function isProtectedPath(rest: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => rest === prefix || rest.startsWith(`${prefix}/`)
  );
}

export async function handleRequest(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/.well-known/") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/offline.html" ||
    pathname === "/favicon.ico" ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const { locale, rest } = stripLocale(pathname);

  if (!locale) {
    const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    const preferred =
      cookieLocale && SUPPORTED_LOCALES.includes(cookieLocale as "id" | "en")
        ? cookieLocale
        : DEFAULT_LOCALE;
    const targetPath = pathname === "/" ? `/${preferred}` : `/${preferred}${pathname}`;
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    url.search = search;
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  const envStatus = getSupabaseEnvStatus();
  if (!envStatus.configured) {
    return response;
  }

  const supabase = createServerClient(envStatus.url, envStatus.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        response.cookies.set(LOCALE_COOKIE, locale, {
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
          sameSite: "lax",
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  if (rest === "/") {
    if (user) {
      const target = request.nextUrl.clone();
      target.pathname = `/${locale}/dashboard`;
      return NextResponse.redirect(target);
    }
    return response;
  }

  if (!user && isProtectedPath(rest)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = `/${locale}/login`;
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    return NextResponse.redirect(loginUrl);
  }

  if (user && AUTH_ROUTES.has(rest)) {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = `/${locale}/dashboard`;
    dashUrl.search = "";
    return NextResponse.redirect(dashUrl);
  }

  return response;
}
