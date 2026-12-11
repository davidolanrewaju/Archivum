import pool from "../database/db.js";
import type {
  NewUserRecord,
  LoginRecord,
  SafeUser,
  User,
} from "../schema/userSchema.js";

const SAFE_COLUMNS = `"id", "username", "email", "firstname", "lastname", "role", "created_at", "updated_at"`;

export const authRepository = {
  async create(user: NewUserRecord): Promise<SafeUser> {
    const columns = Object.keys(user);
    const values = Object.values(user);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");

    const query = `
      INSERT INTO users (${columns.map((col) => `"${col}"`).join(", ")})
      VALUES (${placeholders})
      RETURNING ${SAFE_COLUMNS}
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  },

  async findUser(user: LoginRecord): Promise<User | null> {
    const query = `SELECT ${SAFE_COLUMNS}, password_hash FROM users WHERE email = $1 OR username = $2 LIMIT 1`;
    const result = await pool.query(query, [
      user.email ?? null,
      user.username ?? null,
    ]);
    return result.rows[0] ?? null;
  },
};
