import { NextResponse } from "next/server";
import { verifyToken } from "@/utils/jwt";

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Public routes - no authentication required
  const publicRoutes = ["/login", "/signup"];
  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route),
  );

  // API public routes
  const publicApiRoutes = ["/api/auth/login", "/api/auth/signup"];
  const isPublicApiRoute = publicApiRoutes.some((route) =>
    pathname.startsWith(route),
  );

  // Get token from cookies or headers
  const token =
    request.cookies.get("token")?.value ||
    request.headers.get("authorization")?.replace("Bearer ", "");

  let isAuthenticated = false;
  let userRole = null;
  let userId = null;

  if (token) {
    try {
      const decoded = verifyToken(token);
      if (decoded) {
        isAuthenticated = true;
        userRole = decoded.role || "user";
        userId = decoded.userId;
      }
    } catch (error) {
      // Invalid token
      isAuthenticated = false;
    }
  }

  // Handle API routes
  if (pathname.startsWith("/api")) {
    // Allow public API routes
    if (isPublicApiRoute) {
      return NextResponse.next();
    }

    // Protect other API routes
    if (!isAuthenticated) {
      return new NextResponse(
        JSON.stringify({ error: "Authentication required" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Check admin routes
    if (pathname.startsWith("/api/users") && pathname.includes("/delete")) {
      if (userRole !== "admin") {
        return new NextResponse(
          JSON.stringify({ error: "Admin access required" }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    // Add user info to request headers for API routes
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", userId);
    requestHeaders.set("x-user-role", userRole);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Handle page routes
  // 🔥 IMPORTANT: Redirect authenticated users away from public pages
  if (isAuthenticated && isPublicRoute) {
    // Get the callback URL or default to dashboard
    const callbackUrl =
      request.nextUrl.searchParams.get("callbackUrl") || "/dashboard";
    return NextResponse.redirect(new URL(callbackUrl, request.url));
  }

  // Redirect unauthenticated users to login
  if (
    !isAuthenticated &&
    !isPublicRoute &&
    !pathname.startsWith("/_next") &&
    !pathname.startsWith("/favicon.ico")
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin routes protection
  if (pathname.startsWith("/admin") && userRole !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
