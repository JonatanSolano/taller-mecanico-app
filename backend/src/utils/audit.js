import { query } from "../db/pool.js";

export async function audit({ userId, module, action, entity, entityId, oldValues, newValues, req }) {
  await query(
    `insert into audit_log
      (user_id, ip_address, module_name, action_name, operation_type, entity_name, entity_id, old_values, new_values, description)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      userId || null,
      req?.ip || null,
      module,
      action,
      action,
      entity,
      entityId ? String(entityId) : null,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      `${action} en ${module}`
    ]
  );
}
