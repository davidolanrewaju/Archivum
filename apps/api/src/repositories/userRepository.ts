import pool from "../database/db.js";
import type {
  NewUserRecord,
  SafeUser,
  UpdateUserRecord,
  User,
} from "../schema/userSchema.js";

const SAFE_COLUMNS = `"id", "username", "email", "firstname", "lastname", "created_at", "updated_at"`;

export const userRepository = {
  async findAll(): Promise<SafeUser[]> {
    const result = await pool.query(`SELECT ${SAFE_COLUMNS} FROM users`);
    return result.rows;
  },

  async findById(id: string): Promise<User | null> {
    const result = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return result.rows[0] ?? null;
  },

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

  async update(id: string, user: UpdateUserRecord): Promise<SafeUser | null> {
    const entries = Object.entries(user).filter(
      ([_, value]) => value !== undefined,
    );

    if (entries.length === 0) {
      const existing = await pool.query(
        `SELECT ${SAFE_COLUMNS} FROM users WHERE id = $1`,
        [id],
      );
      return existing.rows[0] ?? null;
    }

    const setClause = entries
      .map(([col], index) => `"${col}" = $${index + 1}`)
      .join(", ");
    const values = entries.map(([_, value]) => value);

    const query = `
      UPDATE users
      SET ${setClause}, "updated_at" = CURRENT_TIMESTAMP
      WHERE id = $${values.length + 1}
      RETURNING ${SAFE_COLUMNS}
    `;

    const result = await pool.query(query, [...values, id]);
    return result.rows[0] ?? null;
  },
};
