import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { query } from "../db/pool.js";

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Token requerido" });

    const payload = jwt.verify(token, config.jwtSecret);
    const { rows } = await query(
      `select u.id, u.username, u.email, u.employee_id, u.active
       from app_user u
       where u.id = $1`,
      [payload.sub]
    );

    if (!rows[0] || !rows[0].active) {
      return res.status(401).json({ message: "Usuario no autorizado" });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ message: "Sesion invalida o vencida" });
  }
}

export function requirePermission(permissionCode) {
  return async (req, res, next) => {
    const { rows } = await query(
      `select 1
       from user_role ur
       join role_permission rp on rp.role_id = ur.role_id
       join permission p on p.id = rp.permission_id
       where ur.user_id = $1 and p.code = $2`,
      [req.user.id, permissionCode]
    );

    if (!rows.length) {
      return res.status(403).json({ message: "Permiso insuficiente" });
    }
    next();
  };
}
