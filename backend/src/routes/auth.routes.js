import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config.js";
import { query } from "../db/pool.js";
import { audit } from "../utils/audit.js";

export const authRouter = Router();

async function requireAdminUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Token requerido" });

    const payload = jwt.verify(token, config.jwtSecret);
    const userId = payload.sub;

    const roles = await query(
      `select lower(r.code) as code, lower(r.name) as name
       from user_role ur
       join role r on r.id = ur.role_id
       where ur.user_id = $1`,
      [userId]
    );

    const isAdmin = roles.rows.some(role =>
      ["admin", "administrator", "administrador"].includes(role.code) ||
      ["admin", "administrator", "administrador"].includes(role.name)
    );

    if (!isAdmin) return res.status(403).json({ message: "Solo un administrador puede gestionar usuarios" });

    req.user = { id: userId };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Sesion invalida o vencida" });
  }
}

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



const adminUserSchema = z.object({
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  roleId: z.number().int(),
  active: z.boolean().default(true)
});

const adminPasswordSchema = z.object({
  password: z.string().min(6)
});

const adminActiveSchema = z.object({
  active: z.boolean()
});

authRouter.get("/admin/roles", requireAdminUser, async (req, res, next) => {
  try {
    const { rows } = await query("select id, name, code from role order by name");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

authRouter.get("/admin/users", requireAdminUser, async (req, res, next) => {
  try {
    const { rows } = await query(
      `select u.id, u.username, u.email, u.active, u.last_login_at, u.created_at,
              coalesce(string_agg(r.name, ', ' order by r.name), 'Sin rol') as roles
       from app_user u
       left join user_role ur on ur.user_id = u.id
       left join role r on r.id = ur.role_id
       group by u.id, u.username, u.email, u.active, u.last_login_at, u.created_at
       order by u.id`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/admin/users", requireAdminUser, async (req, res, next) => {
  try {
    const data = adminUserSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);

    const inserted = await query(
      `insert into app_user (username, email, password_hash, active)
       values ($1,$2,$3,$4)
       returning id, username, email, active, created_at`,
      [data.username, data.email, passwordHash, data.active]
    );

    await query(
      "insert into user_role (user_id, role_id) values ($1,$2)",
      [inserted.rows[0].id, data.roleId]
    );

    await audit({
      userId: req.user.id,
      module: "users",
      action: "create",
      entity: "app_user",
      entityId: inserted.rows[0].id,
      newValues: inserted.rows[0],
      req
    });

    res.status(201).json(inserted.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Ya existe un usuario o correo con esos datos." });
    }
    next(error);
  }
});

authRouter.patch("/admin/users/:id/active", requireAdminUser, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = adminActiveSchema.parse(req.body);

    if (Number(req.user.id) === id && data.active === false) {
      return res.status(409).json({ message: "No puedes desactivar tu propio usuario administrador." });
    }

    const previous = await query("select id, username, email, active from app_user where id = $1", [id]);
    if (!previous.rows[0]) return res.status(404).json({ message: "Usuario no encontrado" });

    const { rows } = await query(
      "update app_user set active = $1 where id = $2 returning id, username, email, active",
      [data.active, id]
    );

    await audit({
      userId: req.user.id,
      module: "users",
      action: data.active ? "activate" : "deactivate",
      entity: "app_user",
      entityId: id,
      oldValues: previous.rows[0],
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

authRouter.put("/admin/users/:id/password", requireAdminUser, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = adminPasswordSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);

    const { rows } = await query(
      "update app_user set password_hash = $1, failed_attempts = 0, locked_until = null where id = $2 returning id, username, email, active",
      [passwordHash, id]
    );

    if (!rows[0]) return res.status(404).json({ message: "Usuario no encontrado" });

    await audit({
      userId: req.user.id,
      module: "users",
      action: "password_reset",
      entity: "app_user",
      entityId: id,
      newValues: { id },
      req
    });

    res.json({ message: "Contrasena actualizada correctamente", user: rows[0] });
  } catch (error) {
    next(error);
  }
});


authRouter.post("/logout", async (req, res) => {
  res.json({ message: "Sesion cerrada" });
});
