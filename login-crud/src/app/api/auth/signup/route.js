import { NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";
import { ZodError } from "zod";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await AuthService.signup(body);

    const response = NextResponse.json({
      success: true,
      message: "User created successfully",
      user: result.user,
    });

    // Set cookie
    response.cookies.set("token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error("Signup error:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create user",
      },
      { status: 500 },
    );
  }
}
