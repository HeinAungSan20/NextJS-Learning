import { NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";

export async function POST(request) {
  try {
    const token = request.cookies.get("token")?.value;

    if (token) {
      await AuthService.logout(token);
    }

    const response = NextResponse.json({
      success: true,
      message: "Logged out successfully",
    });

    // Clear cookie
    response.cookies.delete("token");

    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to logout",
      },
      { status: 500 },
    );
  }
}
