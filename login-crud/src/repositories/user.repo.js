import pool from "@/config/database";
import { User } from "@/models/User";

export class UserRepository {
  static async create(userData) {
    const { name, email, password, role = "user" } = userData;
    const [result] = await pool.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, password, role],
    );
    return result.insertId;
  }

  static async findByEmail(email) {
    const [rows] = await pool.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (rows.length === 0) return null;
    return User.fromDatabase(rows[0]);
  }

  static async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM users WHERE id = ?", [id]);
    if (rows.length === 0) return null;
    return User.fromDatabase(rows[0]);
  }

  static async findAll() {
    const [rows] = await pool.execute(
      "SELECT id, name, email, role, is_active, created_at, updated_at FROM users ORDER BY created_at DESC",
    );
    return rows.map((row) => User.fromDatabase(row));
  }

  static async update(id, userData) {
    const fields = [];
    const values = [];

    if (userData.name) {
      fields.push("name = ?");
      values.push(userData.name);
    }
    if (userData.email) {
      fields.push("email = ?");
      values.push(userData.email);
    }
    if (userData.role) {
      fields.push("role = ?");
      values.push(userData.role);
    }
    if (userData.is_active !== undefined) {
      fields.push("is_active = ?");
      values.push(userData.is_active);
    }
    if (userData.password) {
      fields.push("password = ?");
      values.push(userData.password);
    }

    if (fields.length === 0) return null;

    values.push(id);
    const [result] = await pool.execute(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );
    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  static async createSession(userId, token, expiresAt) {
    const [result] = await pool.execute(
      "INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)",
      [userId, token, expiresAt],
    );
    return result.insertId;
  }

  static async deleteSession(token) {
    const [result] = await pool.execute(
      "DELETE FROM sessions WHERE token = ?",
      [token],
    );
    return result.affectedRows > 0;
  }

  static async findSessionByToken(token) {
    const [rows] = await pool.execute(
      "SELECT * FROM sessions WHERE token = ? AND expires_at > NOW()",
      [token],
    );
    return rows.length > 0 ? rows[0] : null;
  }

  static async deleteAllSessions(userId) {
    const [result] = await pool.execute(
      "DELETE FROM sessions WHERE user_id = ?",
      [userId],
    );
    return result.affectedRows > 0;
  }
}
