import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config.js";
import { query } from "../db/pool.js";
import { audit } from "../utils/audit.js";

export const authRouter = Router();

const loginSchema = z.object({
  usernameOrEmail: z.string().min(3),
  password: z.string().min(6)
});

authRouter.get("/login", (req, res) => {
  res.status(405).json({
    message: "Use POST /api/auth/login con JSON",
    example: {
      usernameOrEmail: "admin",
      password: "Admin12345"
    }
  });
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const { rows } = await query(
      `select id, username, email, password_hash, active, failed_attempts, locked_until
       from app_user
       where username = $1 or email = $1`,
      [data.usernameOrEmail]
    );
    const user = rows[0];

    if (!user || !user.active) {
      return res.status(401).json({ message: "Credenciales invalidas" });
    }
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({ message: "Cuenta bloqueada temporalmente" });
    }

    const valid = await bcrypt.compare(data.password, user.password_hash);
    if (!valid) {
      const attempts = Number(user.failed_attempts || 0) + 1;
      await query(
        `update app_user
         set failed_attempts = $1,
             locked_until = case when $1 >= 5 then now() + interval '15 minutes' else locked_until end
         where id = $2`,
        [attempts, user.id]
      );
      await audit({ userId: user.id, module: "auth", action: "login_failed", entity: "app_user", entityId: user.id, req });
      return res.status(401).json({ message: "Credenciales invalidas" });
    }

    await query(
      "update app_user set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1",
      [user.id]
    );

    const roles = await query(
      `select r.name, r.code
       from user_role ur join role r on r.id = ur.role_id
       where ur.user_id = $1`,
      [user.id]
    );
    const permissions = await query(
      `select distinct p.code
       from user_role ur
       join role_permission rp on rp.role_id = ur.role_id
       join permission p on p.id = rp.permission_id
       where ur.user_id = $1
       order by p.code`,
      [user.id]
    );

    await audit({ userId: user.id, module: "auth", action: "login_success", entity: "app_user", entityId: user.id, req });

    const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
      roles: roles.rows,
      permissions: permissions.rows.map((p) => p.code)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", async (req, res) => {
  res.json({ message: "Sesion cerrada" });
});
