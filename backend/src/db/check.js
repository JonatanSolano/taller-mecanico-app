import { pool } from "./pool.js";

try {
  const result = await pool.query("select now() as database_time");
  console.log("Database connection OK:", result.rows[0].database_time);
} catch (error) {
  console.error("Database connection failed:");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
