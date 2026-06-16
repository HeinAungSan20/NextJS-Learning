import { NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";

export async function GET(request) {
  try {
    // Get user ID from middleware
    const userId = request.headers.get("x-user-id");
    const userRole = request.headers.get("x-user-role");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    // If admin, return all users
    if (userRole === "admin") {
      const users = await AuthService.getAllUsers();
      return NextResponse.json({
        success: true,
        users,
      });
    }

    // Otherwise return only the user's own data
    const user = await AuthService.getUserProfile(parseInt(userId));
    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get users error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to get users",
      },
      { status: 500 },
    );
  }
}
