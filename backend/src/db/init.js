import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../../..");

async function runFile(relativePath) {
  const sql = fs.readFileSync(path.join(root, relativePath), "utf8");
  console.log(`Running ${relativePath}`);
  await pool.query(sql);
}

await runFile("database/01_schema.sql");
await runFile("database/02_seed.sql");
await pool.end();
console.log("Database initialized");
