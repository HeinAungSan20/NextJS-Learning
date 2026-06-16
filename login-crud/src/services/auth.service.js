import { UserRepository } from "@/repositories/user.repo";
import { hashPassword, comparePassword } from "@/utils/bcrypt";
import { generateToken, verifyToken } from "@/utils/jwt";
import {
  signupSchema,
  loginSchema,
  updateUserSchema,
} from "@/lib/validations/auth";
import { sanitizeUser } from "@/utils/helpers";

export class AuthService {
  static async signup(userData) {
    // Validate data
    const validatedData = signupSchema.parse(userData);

    // Check if user exists
    const existingUser = await UserRepository.findByEmail(validatedData.email);
    if (existingUser) {
      throw new Error("User already exists with this email");
    }

    // Hash password
    const hashedPassword = await hashPassword(validatedData.password);

    // Create user
    const userId = await UserRepository.create({
      name: validatedData.name,
      email: validatedData.email,
      password: hashedPassword,
      role: "user",
    });

    // Get created user
    const user = await UserRepository.findById(userId);

    // Generate token
    const token = generateToken(user.id, user.email, user.role);

    // Save session
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await UserRepository.createSession(user.id, token, expiresAt);

    return {
      user: sanitizeUser(user),
      token,
    };
  }

  static async login(credentials) {
    // Validate credentials
    const validatedData = loginSchema.parse(credentials);

    // Find user
    const user = await UserRepository.findByEmail(validatedData.email);
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // Check if user is active
    if (!user.is_active) {
      throw new Error("Account is deactivated");
    }

    // Verify password
    const isValidPassword = await comparePassword(
      validatedData.password,
      user.password,
    );
    if (!isValidPassword) {
      throw new Error("Invalid email or password");
    }

    // Generate token
    const token = generateToken(user.id, user.email, user.role);

    // Save session
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await UserRepository.createSession(user.id, token, expiresAt);

    return {
      user: sanitizeUser(user),
      token,
    };
  }

  static async logout(token) {
    if (!token) {
      throw new Error("Token is required");
    }
    await UserRepository.deleteSession(token);
    return true;
  }

  static async logoutAll(userId) {
    if (!userId) {
      throw new Error("User ID is required");
    }
    await UserRepository.deleteAllSessions(userId);
    return true;
  }

  static async verifyToken(token) {
    if (!token) {
      return null;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return null;
    }

    const session = await UserRepository.findSessionByToken(token);
    if (!session) {
      return null;
    }

    const user = await UserRepository.findById(decoded.userId);
    if (!user || !user.is_active) {
      return null;
    }

    return {
      user: sanitizeUser(user),
      decoded,
    };
  }

  static async getUserProfile(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }
    return sanitizeUser(user);
  }

  static async updateUser(userId, userData) {
    const validatedData = updateUserSchema.parse(userData);

    if (validatedData.password) {
      validatedData.password = await hashPassword(validatedData.password);
    }

    const updated = await UserRepository.update(userId, validatedData);
    if (!updated) {
      throw new Error("Failed to update user");
    }

    return await this.getUserProfile(userId);
  }

  static async getAllUsers() {
    const users = await UserRepository.findAll();
    return users.map((user) => sanitizeUser(user));
  }

  static async deleteUser(userId) {
    const deleted = await UserRepository.delete(userId);
    if (!deleted) {
      throw new Error("Failed to delete user");
    }
    return true;
  }
}
