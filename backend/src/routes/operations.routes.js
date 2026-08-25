import { Router } from "express";
import { z } from "zod";
import { authenticate, requirePermission } from "../middleware/auth.js";
import { query, withTransaction } from "../db/pool.js";
import { audit } from "../utils/audit.js";

export const operationsRouter = Router();

operationsRouter.use(authenticate);

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};


let operationalProcessSchemaReady = false;

async function ensureOperationalProcessSchema() {
  if (operationalProcessSchemaReady) return;
  await query("create sequence if not exists operational_process_seq");
  await query(`
    create table if not exists operational_process (
      id bigserial primary key,
      process_number varchar(20) not null unique default ('PRO-' || lpad(nextval('operational_process_seq')::text, 6, '0')),
      customer_id integer,
      vehicle_id integer,
      reception_id integer,
      diagnostic_id integer,
      quote_id integer,
      work_order_id integer,
      invoice_id integer,
      current_step varchar(40) not null default 'reception',
      status varchar(30) not null default 'in_progress',
      last_message text,
      created_by_user_id integer,
      updated_by_user_id integer,
      created_at timestamp not null default now(),
      updated_at timestamp not null default now()
    )
  `);
  await query("create index if not exists idx_operational_process_number on operational_process(process_number)");
  await query("create index if not exists idx_operational_process_reception on operational_process(reception_id)");
  await query("create index if not exists idx_operational_process_customer_vehicle on operational_process(customer_id, vehicle_id)");
  operationalProcessSchemaReady = true;
}

function processStepMessage(step) {
  const messages = {
    reception: "Recepcion registrada. Siguiente paso: crear diagnostico.",
    diagnostic: "Diagnostico registrado. Siguiente paso: crear cotizacion.",
    quote: "Cotizacion registrada. Siguiente paso: aprobar cotizacion y crear orden.",
    work_order: "Orden creada. Siguiente paso: facturar orden.",
    invoice: "Factura creada. Siguiente paso: registrar pago.",
    payment: "Pago registrado. Proceso finalizado."
  };
  return messages[step] || "Proceso en seguimiento.";
}

async function getOperationalProcess(processNumber) {
  await ensureOperationalProcessSchema();
  const { rows } = await query(
    `select op.*,
            c.full_name as customer_name,
            c.identification as customer_identification,
            v.plate_number as vehicle_plate,
            vb.name as vehicle_brand,
            vm.name as vehicle_model,
            r.reception_number,
            null::text as diagnostic_number,
            q.quote_number,
            wo.order_number,
            i.invoice_number
       from operational_process op
       left join customer c on c.id = op.customer_id
       left join vehicle v on v.id = op.vehicle_id
       left join vehicle_brand vb on vb.id = v.brand_id
       left join vehicle_model vm on vm.id = v.model_id
       left join vehicle_reception r on r.id = op.reception_id
       left join diagnostic d on d.id = op.diagnostic_id
       left join quote q on q.id = op.quote_id
       left join work_order wo on wo.id = op.work_order_id
       left join invoice i on i.id = op.invoice_id
      where op.process_number = $1`,
    [processNumber]
  );
  return rows[0] || null;
}

operationsRouter.get("/processes", async (req, res, next) => {
  try {
    await ensureOperationalProcessSchema();
    const { rows } = await query(
      `select op.process_number,
              op.current_step,
              op.status,
              op.last_message,
              op.updated_at,
              c.full_name as customer_name,
              c.identification as customer_identification,
              v.plate_number,
              vb.name as brand_name,
              vm.name as model_name,
              r.reception_number,
              q.quote_number,
              wo.order_number,
              i.invoice_number,
              i.total as invoice_total,
              i.balance_due
         from operational_process op
         left join customer c on c.id = op.customer_id
         left join vehicle v on v.id = op.vehicle_id
         left join vehicle_brand vb on vb.id = v.brand_id
         left join vehicle_model vm on vm.id = v.model_id
         left join vehicle_reception r on r.id = op.reception_id
         left join quote q on q.id = op.quote_id
         left join work_order wo on wo.id = op.work_order_id
         left join invoice i on i.id = op.invoice_id
        order by op.updated_at desc, op.id desc
        limit 200`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/processes/:processNumber", async (req, res, next) => {
  try {
    const processNumber = String(req.params.processNumber || "").trim().toUpperCase();
    const row = await getOperationalProcess(processNumber);
    if (!row) {
      return res.status(404).json({ error: "No se encontro un proceso con ese consecutivo." });
    }
    res.json(row);
  } catch (error) {
    next(error);
  }
});

operationsRouter.post("/processes/sync", async (req, res, next) => {
  try {
  await ensureOperationalProcessSchema();
  const body = req.body || {};
  const processNumber = body.processNumber ? String(body.processNumber).trim().toUpperCase() : null;
  const currentStep = String(body.currentStep || "reception").trim();
  const status = currentStep === "payment" ? "completed" : "in_progress";
  const lastMessage = processStepMessage(currentStep);

  const ids = {
    customerId: body.customerId || null,
    vehicleId: body.vehicleId || null,
    receptionId: body.receptionId || null,
    diagnosticId: body.diagnosticId || null,
    quoteId: body.quoteId || null,
    workOrderId: body.workOrderId || null,
    invoiceId: body.invoiceId || null
  };

  let existing = null;

  if (processNumber) {
    existing = await getOperationalProcess(processNumber);
  }

  if (!existing && ids.receptionId) {
    const found = await query("select process_number from operational_process where reception_id = $1 order by id desc limit 1", [ids.receptionId]);
    if (found.rows[0]) existing = await getOperationalProcess(found.rows[0].process_number);
  }

  if (!existing) {
    const inserted = await query(
      "insert into operational_process (customer_id, vehicle_id, reception_id, diagnostic_id, quote_id, work_order_id, invoice_id, current_step, status, last_message, created_by_user_id, updated_by_user_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning process_number",
      [ids.customerId, ids.vehicleId, ids.receptionId, ids.diagnosticId, ids.quoteId, ids.workOrderId, ids.invoiceId, currentStep, status, lastMessage, req.user?.id || null, req.user?.id || null]
    );
    const row = await getOperationalProcess(inserted.rows[0].process_number);
    return res.status(201).json(row);
  }

  await query(
    "update operational_process set customer_id = coalesce($1, customer_id), vehicle_id = coalesce($2, vehicle_id), reception_id = coalesce($3, reception_id), diagnostic_id = coalesce($4, diagnostic_id), quote_id = coalesce($5, quote_id), work_order_id = coalesce($6, work_order_id), invoice_id = coalesce($7, invoice_id), current_step = $8, status = $9, last_message = $10, updated_by_user_id = $11, updated_at = now() where process_number = $12",
    [ids.customerId, ids.vehicleId, ids.receptionId, ids.diagnosticId, ids.quoteId, ids.workOrderId, ids.invoiceId, currentStep, status, lastMessage, req.user?.id || null, existing.process_number]
  );

  const row = await getOperationalProcess(existing.process_number);
  res.json(row);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/dashboard", async (req, res, next) => {
  try {
    const { rows } = await query("select * from vw_dashboard_summary");
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/settings", requirePermission("settings.manage"), async (req, res, next) => {
  try {
    const { rows } = await query("select * from workshop_setting order by id limit 1");
    res.json(rows[0] || null);
  } catch (error) {
    next(error);
  }
});

const settingsSchema = z.object({
  workshopName: z.string().min(3),
  legalIdentification: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  taxRate: z.number().nonnegative().default(13),
  currency: z.string().default("CRC"),
  warrantyDays: z.number().int().positive().default(30)
});

operationsRouter.put("/settings", requirePermission("settings.manage"), async (req, res, next) => {
  try {
    const data = settingsSchema.parse(req.body);
    const { rows } = await query(
      `update workshop_setting
       set workshop_name = $1, legal_identification = $2, address = $3, phone = $4, email = $5,
           tax_rate = $6, currency = $7, warranty_days = $8
       where id = (select id from workshop_setting order by id limit 1)
       returning *`,
      [data.workshopName, data.legalIdentification, data.address, data.phone, data.email, data.taxRate, data.currency, data.warrantyDays]
    );
    await audit({ userId: req.user.id, module: "settings", action: "update", entity: "workshop_setting", entityId: rows[0]?.id, newValues: rows[0], req });
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/receptions", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select r.*, c.full_name as customer_name, v.plate_number
       from vehicle_reception r
       join customer c on c.id = r.customer_id
       join vehicle v on v.id = r.vehicle_id
       order by r.received_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const receptionSchema = z.object({
  customerId: z.number().int(),
  vehicleId: z.number().int(),
  currentMileage: z.number().int().min(0),
  fuelLevel: z.string().optional().nullable(),
  visitReason: z.string().min(3),
  customerProblem: z.string().min(3),
  visibleDamage: z.string().optional().nullable(),
  estimatedDeliveryAt: z.string().optional().nullable(),
  observations: z.string().optional().nullable()
});

operationsRouter.post("/receptions", requirePermission("receptions.write"), async (req, res, next) => {
  try {
    const data = receptionSchema.parse(req.body);
    const { rows } = await query(
      `insert into vehicle_reception
        (customer_id, vehicle_id, received_by_user_id, current_mileage, fuel_level, visit_reason, customer_problem, visible_damage, estimated_delivery_at, observations)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       returning *`,
      [data.customerId, data.vehicleId, req.user.id, data.currentMileage, data.fuelLevel, data.visitReason, data.customerProblem, data.visibleDamage, data.estimatedDeliveryAt, data.observations]
    );
    await audit({ userId: req.user.id, module: "receptions", action: "create", entity: "vehicle_reception", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.put("/receptions/:id", requirePermission("receptions.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = receptionSchema.parse(req.body);

    const previous = await query("select * from vehicle_reception where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Recepcion no encontrada" });

    const { rows } = await query(
      `update vehicle_reception set
        customer_id = $1,
        vehicle_id = $2,
        current_mileage = $3,
        fuel_level = $4,
        visit_reason = $5,
        customer_problem = $6,
        visible_damage = $7,
        estimated_delivery_at = $8,
        observations = $9
       where id = $10
       returning *`,
      [data.customerId, data.vehicleId, data.currentMileage, data.fuelLevel, data.visitReason, data.customerProblem, data.visibleDamage, data.estimatedDeliveryAt, data.observations, id]
    );

    await audit({
      userId: req.user.id,
      module: "receptions",
      action: "update",
      entity: "vehicle_reception",
      entityId: rows[0].id,
      oldValues: previous.rows[0],
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/receptions/:id", requirePermission("receptions.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from vehicle_reception where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Recepcion no encontrada" });

    const { rows } = await query("delete from vehicle_reception where id = $1 returning *", [id]);

    await audit({
      userId: req.user.id,
      module: "receptions",
      action: "delete",
      entity: "vehicle_reception",
      entityId: id,
      oldValues: rows[0],
      req
    });

    res.json({ message: "Recepcion eliminada correctamente", reception: rows[0] });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar la recepcion porque ya tiene diagnosticos, ordenes u operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/work-orders", requirePermission("work_orders.read"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select wo.*, c.full_name as customer_name, v.plate_number
       from work_order wo
       join vehicle v on v.id = wo.vehicle_id
       join customer c on c.id = wo.customer_id
       order by wo.created_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const workOrderSchema = z.object({
  customerId: z.number().int(),
  vehicleId: z.number().int(),
  receptionId: z.number().int().optional().nullable(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  estimatedDeliveryAt: z.string().optional().nullable(),
  observations: z.string().optional().nullable()
});

operationsRouter.post("/work-orders", requirePermission("work_orders.write"), async (req, res, next) => {
  try {
    const data = workOrderSchema.parse(req.body);
    const order = await withTransaction(async (client) => {
      const inserted = await client.query(
        `insert into work_order
          (customer_id, vehicle_id, reception_id, opened_by_user_id, priority, estimated_delivery_at, observations)
         values ($1,$2,$3,$4,$5,$6,$7)
         returning *`,
        [data.customerId, data.vehicleId, data.receptionId, req.user.id, data.priority, data.estimatedDeliveryAt, data.observations]
      );
      await client.query(
        `insert into work_order_status_history (work_order_id, status, changed_by_user_id, observation)
         values ($1,$2,$3,$4)`,
        [inserted.rows[0].id, inserted.rows[0].status, req.user.id, "Orden creada"]
      );
      return inserted.rows[0];
    });
    await audit({ userId: req.user.id, module: "work_orders", action: "create", entity: "work_order", entityId: order.id, newValues: order, req });
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

operationsRouter.put("/work-orders/:id", requirePermission("work_orders.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = workOrderSchema.parse(req.body);

    const previous = await query("select * from work_order where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Orden no encontrada" });
    if (previous.rows[0].status === "invoiced") {
      return res.status(409).json({ message: "No se puede modificar una orden facturada." });
    }

    const { rows } = await query(
      `update work_order set
        customer_id = $1,
        vehicle_id = $2,
        reception_id = $3,
        priority = $4,
        estimated_delivery_at = $5,
        observations = $6
       where id = $7
       returning *`,
      [data.customerId, data.vehicleId, data.receptionId, data.priority, data.estimatedDeliveryAt, data.observations, id]
    );

    await audit({
      userId: req.user.id,
      module: "work_orders",
      action: "update",
      entity: "work_order",
      entityId: rows[0].id,
      oldValues: previous.rows[0],
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/work-orders/:id", requirePermission("work_orders.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from work_order where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Orden no encontrada" });
    if (previous.rows[0].status === "invoiced") {
      return res.status(409).json({ message: "No se puede eliminar una orden facturada." });
    }

    const deleted = await withTransaction(async (client) => {
      await client.query("delete from work_order_status_history where work_order_id = $1", [id]);
      const { rows } = await client.query("delete from work_order where id = $1 returning *", [id]);
      return rows[0];
    });

    await audit({
      userId: req.user.id,
      module: "work_orders",
      action: "delete",
      entity: "work_order",
      entityId: id,
      oldValues: deleted,
      req
    });

    res.json({ message: "Orden eliminada correctamente", workOrder: deleted });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar la orden porque ya tiene facturas, garantias u operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/diagnostics", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select d.*, r.reception_number, c.full_name as customer_name, v.plate_number
       from diagnostic d
       join vehicle_reception r on r.id = d.reception_id
       join customer c on c.id = r.customer_id
       join vehicle v on v.id = d.vehicle_id
       order by d.diagnosed_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const diagnosticSchema = z.object({
  receptionId: z.number().int(),
  vehicleId: z.number().int(),
  problemsFound: z.string().min(3),
  testsPerformed: z.string().optional().nullable(),
  possibleCauses: z.string().optional().nullable(),
  recommendations: z.string().optional().nullable(),
  laborEstimatedHours: z.number().nonnegative().default(0),
  estimatedCost: z.number().nonnegative().default(0),
  status: z.string().default("pending")
});

operationsRouter.post("/diagnostics", requirePermission("diagnostics.write"), async (req, res, next) => {
  try {
    const data = diagnosticSchema.parse(req.body);
    const { rows } = await query(
      `insert into diagnostic
        (reception_id, vehicle_id, problems_found, tests_performed, possible_causes, recommendations, labor_estimated_hours, estimated_cost, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       returning *`,
      [data.receptionId, data.vehicleId, data.problemsFound, data.testsPerformed, data.possibleCauses, data.recommendations, data.laborEstimatedHours, data.estimatedCost, data.status]
    );
    await audit({ userId: req.user.id, module: "diagnostics", action: "create", entity: "diagnostic", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.put("/diagnostics/:id", requirePermission("diagnostics.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = diagnosticSchema.parse(req.body);

    const previous = await query("select * from diagnostic where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Diagnostico no encontrado" });

    const { rows } = await query(
      `update diagnostic set
        reception_id = $1,
        vehicle_id = $2,
        problems_found = $3,
        tests_performed = $4,
        possible_causes = $5,
        recommendations = $6,
        labor_estimated_hours = $7,
        estimated_cost = $8,
        status = $9
       where id = $10
       returning *`,
      [data.receptionId, data.vehicleId, data.problemsFound, data.testsPerformed, data.possibleCauses, data.recommendations, data.laborEstimatedHours, data.estimatedCost, data.status, id]
    );

    await audit({
      userId: req.user.id,
      module: "diagnostics",
      action: "update",
      entity: "diagnostic",
      entityId: rows[0].id,
      oldValues: previous.rows[0],
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/diagnostics/:id", requirePermission("diagnostics.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from diagnostic where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Diagnostico no encontrado" });

    const { rows } = await query("delete from diagnostic where id = $1 returning *", [id]);

    await audit({
      userId: req.user.id,
      module: "diagnostics",
      action: "delete",
      entity: "diagnostic",
      entityId: id,
      oldValues: rows[0],
      req
    });

    res.json({ message: "Diagnostico eliminado correctamente", diagnostic: rows[0] });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar el diagnostico porque ya tiene cotizaciones u operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/quotes", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select q.*, c.full_name as customer_name, v.plate_number, d.problems_found,
              qi.item_type, qi.description as item_description, qi.quantity, qi.unit_price, qi.tax_rate, qi.discount
       from quote q
       join customer c on c.id = q.customer_id
       join vehicle v on v.id = q.vehicle_id
       left join diagnostic d on d.id = q.diagnostic_id
       left join lateral (
         select item_type, description, quantity, unit_price, tax_rate, discount
         from quote_item
         where quote_id = q.id
         order by id
         limit 1
       ) qi on true
       order by q.issue_date desc, q.id desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const quoteSchema = z.object({
  diagnosticId: z.number().int().optional().nullable(),
  customerId: z.number().int(),
  vehicleId: z.number().int(),
  observations: z.string().optional().nullable(),
  items: z.array(z.object({
    itemType: z.enum(["service", "product", "labor"]).default("labor"),
    serviceId: z.number().int().optional().nullable(),
    productId: z.number().int().optional().nullable(),
    description: z.string().min(3),
    quantity: z.number().positive().default(1),
    unitPrice: z.number().nonnegative(),
    taxRate: z.number().nonnegative().default(13),
    discount: z.number().nonnegative().default(0)
  })).min(1)
});

operationsRouter.post("/quotes", async (req, res, next) => {
  try {
    const data = quoteSchema.parse(req.body);
    const result = await withTransaction(async (client) => {
      const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice - item.discount, 0);
      const tax = data.items.reduce((sum, item) => sum + ((item.quantity * item.unitPrice - item.discount) * item.taxRate / 100), 0);
      const total = subtotal + tax;
      const inserted = await client.query(
        `insert into quote (diagnostic_id, customer_id, vehicle_id, issued_by_user_id, subtotal, tax_total, total, status, observations)
         values ($1,$2,$3,$4,$5,$6,$7,'issued',$8)
         returning *`,
        [data.diagnosticId, data.customerId, data.vehicleId, req.user.id, subtotal, tax, total, data.observations]
      );
      for (const item of data.items) {
        const lineBase = item.quantity * item.unitPrice - item.discount;
        const lineTotal = lineBase + (lineBase * item.taxRate / 100);
        await client.query(
          `insert into quote_item
            (quote_id, item_type, service_id, product_id, description, quantity, unit_price, tax_rate, discount, line_total)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [inserted.rows[0].id, item.itemType, item.serviceId, item.productId, item.description, item.quantity, item.unitPrice, item.taxRate, item.discount, lineTotal]
        );
      }
      return inserted.rows[0];
    });
    await audit({ userId: req.user.id, module: "quotes", action: "create", entity: "quote", entityId: result.id, newValues: result, req });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.put("/quotes/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = quoteSchema.parse(req.body);

    const previous = await query("select * from quote where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Cotizacion no encontrada" });
    if (previous.rows[0].status === "approved") {
      return res.status(409).json({ message: "No se puede modificar una cotizacion aprobada porque ya genero una orden." });
    }

    const result = await withTransaction(async (client) => {
      const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice - item.discount, 0);
      const tax = data.items.reduce((sum, item) => sum + ((item.quantity * item.unitPrice - item.discount) * item.taxRate / 100), 0);
      const total = subtotal + tax;

      const updated = await client.query(
        `update quote set
          diagnostic_id = $1,
          customer_id = $2,
          vehicle_id = $3,
          subtotal = $4,
          tax_total = $5,
          total = $6,
          observations = $7
         where id = $8
         returning *`,
        [data.diagnosticId, data.customerId, data.vehicleId, subtotal, tax, total, data.observations, id]
      );

      await client.query("delete from quote_item where quote_id = $1", [id]);

      for (const item of data.items) {
        const lineBase = item.quantity * item.unitPrice - item.discount;
        const lineTotal = lineBase + (lineBase * item.taxRate / 100);
        await client.query(
          `insert into quote_item
            (quote_id, item_type, service_id, product_id, description, quantity, unit_price, tax_rate, discount, line_total)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [id, item.itemType, item.serviceId, item.productId, item.description, item.quantity, item.unitPrice, item.taxRate, item.discount, lineTotal]
        );
      }

      return updated.rows[0];
    });

    await audit({
      userId: req.user.id,
      module: "quotes",
      action: "update",
      entity: "quote",
      entityId: result.id,
      oldValues: previous.rows[0],
      newValues: result,
      req
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/quotes/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from quote where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Cotizacion no encontrada" });
    if (previous.rows[0].status === "approved") {
      return res.status(409).json({ message: "No se puede eliminar una cotizacion aprobada porque ya genero una orden." });
    }

    const deleted = await withTransaction(async (client) => {
      await client.query("delete from quote_item where quote_id = $1", [id]);
      const { rows } = await client.query("delete from quote where id = $1 returning *", [id]);
      return rows[0];
    });

    await audit({
      userId: req.user.id,
      module: "quotes",
      action: "delete",
      entity: "quote",
      entityId: id,
      oldValues: deleted,
      req
    });

    res.json({ message: "Cotizacion eliminada correctamente", quote: deleted });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar la cotizacion porque ya tiene ordenes u operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.post("/quotes/:id/approve", requirePermission("quotes.approve"), async (req, res, next) => {
  try {
    const result = await withTransaction(async (client) => {
      const approved = await client.query(
        `update quote
         set status = 'approved', approved_rejected_by_user_id = $2, approved_rejected_at = now()
         where id = $1
         returning *`,
        [Number(req.params.id), req.user.id]
      );
      if (!approved.rows[0]) {
        const error = new Error("Cotizacion no encontrada");
        error.status = 404;
        throw error;
      }
      const diagnostic = approved.rows[0].diagnostic_id
        ? await client.query("select reception_id from diagnostic where id = $1", [approved.rows[0].diagnostic_id])
        : { rows: [] };
      const order = await client.query(
        `insert into work_order (quote_id, reception_id, customer_id, vehicle_id, opened_by_user_id, priority, status, observations)
         values ($1,$2,$3,$4,$5,'normal','approved','Orden generada desde cotizacion aprobada')
         returning *`,
        [approved.rows[0].id, diagnostic.rows[0]?.reception_id || null, approved.rows[0].customer_id, approved.rows[0].vehicle_id, req.user.id]
      );
      await client.query(
        `insert into work_order_status_history (work_order_id, status, changed_by_user_id, observation)
         values ($1,'approved',$2,'Cotizacion aprobada y orden generada')`,
        [order.rows[0].id, req.user.id]
      );
      return { quote: approved.rows[0], workOrder: order.rows[0] };
    });
    await audit({ userId: req.user.id, module: "quotes", action: "approve", entity: "quote", entityId: result.quote.id, newValues: result, req });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.post("/work-orders/:id/invoice", requirePermission("invoices.read"), async (req, res, next) => {
  try {
    const result = await withTransaction(async (client) => {
      const order = await client.query("select * from work_order where id = $1", [Number(req.params.id)]);
      if (!order.rows[0]) {
        const error = new Error("Orden no encontrada");
        error.status = 404;
        throw error;
      }
      if (order.rows[0].status === "invoiced") {
        const error = new Error("La orden ya esta facturada.");
        error.status = 409;
        throw error;
      }
      const existingInvoice = await client.query("select id, invoice_number from invoice where work_order_id = $1 limit 1", [order.rows[0].id]);
      if (existingInvoice.rows[0]) {
        const error = new Error("Esta orden ya tiene una factura generada: " + existingInvoice.rows[0].invoice_number);
        error.status = 409;
        throw error;
      }
      const quoteItems = order.rows[0].quote_id
        ? await client.query("select * from quote_item where quote_id = $1", [order.rows[0].quote_id])
        : { rows: [] };
      const subtotal = quoteItems.rows.length
        ? quoteItems.rows.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price) - Number(item.discount || 0), 0)
        : 25000;
      const tax = subtotal * 0.13;
      const total = subtotal + tax;
      const invoice = await client.query(
        `insert into invoice
          (customer_id, work_order_id, issued_by_user_id, subtotal, tax_total, total, balance_due, payment_method, status)
         values ($1,$2,$3,$4,$5,$6,$6,null,'pending')
         returning *`,
        [order.rows[0].customer_id, order.rows[0].id, req.user.id, subtotal, tax, total]
      );
      if (quoteItems.rows.length) {
        for (const item of quoteItems.rows) {
          await client.query(
            `insert into invoice_item (invoice_id, item_type, description, quantity, unit_price, tax_rate, line_total)
             values ($1,$2,$3,$4,$5,$6,$7)`,
            [invoice.rows[0].id, item.item_type, item.description, item.quantity, item.unit_price, item.tax_rate, item.line_total]
          );
        }
      } else {
        await client.query(
          `insert into invoice_item (invoice_id, item_type, description, quantity, unit_price, tax_rate, line_total)
           values ($1,'service','Servicio de taller segun orden de trabajo',1,$2,13,$3)`,
          [invoice.rows[0].id, subtotal, total]
        );
      }
      await client.query("update work_order set status = 'invoiced' where id = $1", [order.rows[0].id]);
      return invoice.rows[0];
    });
    await audit({ userId: req.user.id, module: "invoices", action: "create_from_work_order", entity: "invoice", entityId: result.id, newValues: result, req });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/products", requirePermission("inventory.read"), async (req, res, next) => {
  try {
    const { rows } = await query("select * from product order by name limit 200");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/suppliers", async (req, res, next) => {
  try {
    const { rows } = await query("select * from supplier where active order by business_name limit 100");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

operationsRouter.get("/purchases", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select p.*, s.business_name as supplier_name,
              pi.product_id, pi.quantity, pi.unit_cost, pi.tax_rate, pi.discount,
              pr.code as product_code, pr.name as product_name
       from purchase p
       join supplier s on s.id = p.supplier_id
       left join lateral (
         select product_id, quantity, unit_cost, tax_rate, discount
         from purchase_item
         where purchase_id = p.id
         order by id
         limit 1
       ) pi on true
       left join product pr on pr.id = pi.product_id
       order by p.purchase_date desc, p.id desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const purchaseSchema = z.object({
  supplierId: z.number().int(),
  supplierInvoiceNumber: z.string().min(3),
  paymentMethod: z.string().default("cash"),
  items: z.array(z.object({
    productId: z.number().int(),
    quantity: z.number().int().positive(),
    unitCost: z.number().nonnegative(),
    taxRate: z.number().nonnegative().default(13),
    discount: z.number().nonnegative().default(0)
  })).min(1)
});

operationsRouter.post("/purchases", requirePermission("purchases.write"), async (req, res, next) => {
  try {
    const data = purchaseSchema.parse(req.body);
    const result = await withTransaction(async (client) => {
      const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitCost - item.discount, 0);
      const tax = data.items.reduce((sum, item) => sum + ((item.quantity * item.unitCost - item.discount) * item.taxRate / 100), 0);
      const total = subtotal + tax;
      const purchase = await client.query(
        `insert into purchase
          (supplier_id, supplier_invoice_number, subtotal, tax_total, total, payment_method, status, registered_by_user_id)
         values ($1,$2,$3,$4,$5,$6,'received',$7)
         returning *`,
        [data.supplierId, data.supplierInvoiceNumber, subtotal, tax, total, data.paymentMethod, req.user.id]
      );
      for (const item of data.items) {
        const stock = await client.query("select current_stock from product where id = $1 for update", [item.productId]);
        if (!stock.rows[0]) {
          const error = new Error("Producto no encontrado");
          error.status = 404;
          throw error;
        }
        const lineBase = item.quantity * item.unitCost - item.discount;
        const lineTotal = lineBase + (lineBase * item.taxRate / 100);
        await client.query(
          `insert into purchase_item (purchase_id, product_id, quantity, unit_cost, tax_rate, discount, line_total)
           values ($1,$2,$3,$4,$5,$6,$7)`,
          [purchase.rows[0].id, item.productId, item.quantity, item.unitCost, item.taxRate, item.discount, lineTotal]
        );
        await client.query(
          `insert into inventory_movement
            (product_id, movement_type, quantity, user_id, reference_document, previous_stock, new_stock, observations)
           values ($1,'purchase',$2,$3,$4,$5,$6,'Compra registrada desde modulo de compras')`,
          [item.productId, item.quantity, req.user.id, purchase.rows[0].supplier_invoice_number, stock.rows[0].current_stock, Number(stock.rows[0].current_stock) + item.quantity]
        );
        await client.query("update product set current_stock = current_stock + $1, purchase_price = $2 where id = $3", [item.quantity, item.unitCost, item.productId]);
      }
      return purchase.rows[0];
    });
    await audit({ userId: req.user.id, module: "purchases", action: "create", entity: "purchase", entityId: result.id, newValues: result, req });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/purchases/:id", requirePermission("purchases.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from purchase where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Compra no encontrada" });

    const result = await withTransaction(async (client) => {
      const purchase = previous.rows[0];
      const items = await client.query("select * from purchase_item where purchase_id = $1", [id]);

      for (const item of items.rows) {
        const stock = await client.query("select current_stock from product where id = $1 for update", [item.product_id]);
        const previousStock = Number(stock.rows[0]?.current_stock || 0);

        if (previousStock < Number(item.quantity)) {
          const error = new Error("No se puede anular la compra porque el stock actual es menor que la cantidad comprada.");
          error.status = 409;
          throw error;
        }

        const newStock = previousStock - Number(item.quantity);

        await client.query("update product set current_stock = current_stock - $1 where id = $2", [item.quantity, item.product_id]);

        await client.query(
          `insert into inventory_movement
            (product_id, movement_type, quantity, user_id, reference_document, previous_stock, new_stock, observations)
           values ($1,'adjustment',$2,$3,$4,$5,$6,'Anulacion de compra')`,
          [item.product_id, item.quantity, req.user.id, purchase.supplier_invoice_number, previousStock, newStock]
        );
      }

      await client.query("delete from purchase_item where purchase_id = $1", [id]);
      const deleted = await client.query("delete from purchase where id = $1 returning *", [id]);

      return { purchase: deleted.rows[0] };
    });

    await audit({
      userId: req.user.id,
      module: "purchases",
      action: "void",
      entity: "purchase",
      entityId: id,
      oldValues: result,
      req
    });

    res.json({ message: "Compra anulada correctamente", result });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede anular la compra porque tiene operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/warranties", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select w.*, wo.order_number, s.sale_number, p.name as product_name
       from warranty w
       left join work_order wo on wo.id = w.work_order_id
       left join sale s on s.id = w.sale_id
       left join product p on p.id = w.product_id
       order by w.start_date desc, w.id desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const warrantySchema = z.object({
  workOrderId: z.number().int().optional().nullable(),
  saleId: z.number().int().optional().nullable(),
  productId: z.number().int().optional().nullable(),
  endDate: z.string().min(8),
  conditions: z.string().optional().nullable(),
  observations: z.string().optional().nullable()
});

operationsRouter.post("/warranties", requirePermission("warranties.write"), async (req, res, next) => {
  try {
    const data = warrantySchema.parse(req.body);
    const { rows } = await query(
      `insert into warranty (work_order_id, sale_id, product_id, end_date, conditions, observations)
       values ($1,$2,$3,$4,$5,$6)
       returning *`,
      [data.workOrderId, data.saleId, data.productId, data.endDate, data.conditions, data.observations]
    );
    await audit({ userId: req.user.id, module: "warranties", action: "create", entity: "warranty", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.put("/warranties/:id", requirePermission("warranties.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = warrantySchema.parse(req.body);

    const previous = await query("select * from warranty where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Garantia no encontrada" });

    const { rows } = await query(
      `update warranty set
        work_order_id = $1,
        sale_id = $2,
        product_id = $3,
        end_date = $4,
        conditions = $5,
        observations = $6
       where id = $7
       returning *`,
      [data.workOrderId, data.saleId, data.productId, data.endDate, data.conditions, data.observations, id]
    );

    await audit({
      userId: req.user.id,
      module: "warranties",
      action: "update",
      entity: "warranty",
      entityId: rows[0].id,
      oldValues: previous.rows[0],
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/warranties/:id", requirePermission("warranties.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from warranty where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Garantia no encontrada" });

    const { rows } = await query("delete from warranty where id = $1 returning *", [id]);

    await audit({
      userId: req.user.id,
      module: "warranties",
      action: "delete",
      entity: "warranty",
      entityId: id,
      oldValues: rows[0],
      req
    });

    res.json({ message: "Garantia eliminada correctamente", warranty: rows[0] });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar la garantia porque tiene operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/audit-logs", requirePermission("audit.read"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select a.id, a.event_at, u.username, a.module_name, a.action_name, a.operation_type, a.entity_name, a.entity_id, a.description
       from audit_log a
       left join app_user u on u.id = a.user_id
       order by a.event_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

const saleSchema = z.object({
  customerId: z.number().int().optional().nullable(),
  paymentMethod: z.string().default("cash"),
  items: z.array(z.object({
    productId: z.number().int(),
    quantity: z.number().int().positive(),
    unitPrice: z.number().nonnegative()
  })).min(1)
});

operationsRouter.post("/sales", requirePermission("sales.write"), async (req, res, next) => {
  try {
    const data = saleSchema.parse(req.body);
    const result = await withTransaction(async (client) => {
      const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      const tax = subtotal * 0.13;
      const total = subtotal + tax;
      const insertedSale = await client.query(
        `insert into sale (customer_id, seller_user_id, cashier_user_id, subtotal, tax_total, total, payment_method, status)
         values ($1,$2,$2,$3,$4,$5,$6,'confirmed')
         returning *`,
        [data.customerId, req.user.id, subtotal, tax, total, data.paymentMethod]
      );

      for (const item of data.items) {
        const stock = await client.query("select current_stock from product where id = $1 for update", [item.productId]);
        if (!stock.rows[0] || Number(stock.rows[0].current_stock) < item.quantity) {
          const error = new Error("Existencia insuficiente para registrar la venta.");
          error.status = 400;
          throw error;
        }
        await client.query(
          `insert into sale_item (sale_id, product_id, quantity, unit_price, tax_rate, line_total)
           values ($1,$2,$3,$4,13,$5)`,
          [insertedSale.rows[0].id, item.productId, item.quantity, item.unitPrice, item.quantity * item.unitPrice]
        );
        await client.query(
          `insert into inventory_movement
            (product_id, movement_type, quantity, user_id, reference_document, previous_stock, new_stock, observations)
           values ($1,'sale',$2,$3,$4,$5,$6,'Venta directa')`,
          [item.productId, item.quantity, req.user.id, insertedSale.rows[0].sale_number, stock.rows[0].current_stock, Number(stock.rows[0].current_stock) - item.quantity]
        );
        await client.query("update product set current_stock = current_stock - $1 where id = $2", [item.quantity, item.productId]);
      }

      const insertedInvoice = await client.query(
        `insert into invoice
          (customer_id, sale_id, issued_by_user_id, subtotal, tax_total, total, balance_due, payment_method, status)
         values ($1,$2,$3,$4,$5,$6,0,$7,'paid')
         returning *`,
        [data.customerId, insertedSale.rows[0].id, req.user.id, subtotal, tax, total, data.paymentMethod]
      );

      for (const item of data.items) {
        const product = await client.query("select name from product where id = $1", [item.productId]);
        await client.query(
          `insert into invoice_item (invoice_id, item_type, description, quantity, unit_price, tax_rate, line_total)
           values ($1,'product',$2,$3,$4,13,$5)`,
          [insertedInvoice.rows[0].id, product.rows[0]?.name || "Producto", item.quantity, item.unitPrice, item.quantity * item.unitPrice]
        );
      }

      return { sale: insertedSale.rows[0], invoice: insertedInvoice.rows[0] };
    });
    await audit({ userId: req.user.id, module: "sales", action: "confirm", entity: "sale", entityId: result.sale.id, newValues: result, req });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/sales/:id", requirePermission("sales.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from sale where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Venta no encontrada" });

    const result = await withTransaction(async (client) => {
      const sale = previous.rows[0];
      const invoice = await client.query("select * from invoice where sale_id = $1 limit 1", [id]);
      const items = await client.query("select * from sale_item where sale_id = $1", [id]);

      for (const item of items.rows) {
        const stock = await client.query("select current_stock from product where id = $1 for update", [item.product_id]);
        const previousStock = Number(stock.rows[0]?.current_stock || 0);
        const newStock = previousStock + Number(item.quantity);

        await client.query("update product set current_stock = current_stock + $1 where id = $2", [item.quantity, item.product_id]);

        await client.query(
          `insert into inventory_movement
            (product_id, movement_type, quantity, user_id, reference_document, previous_stock, new_stock, observations)
           values ($1,'adjustment',$2,$3,$4,$5,$6,'Anulacion de venta directa')`,
          [item.product_id, item.quantity, req.user.id, sale.sale_number, previousStock, newStock]
        );
      }

      if (invoice.rows[0]) {
        await client.query("delete from invoice_item where invoice_id = $1", [invoice.rows[0].id]);
        await client.query("delete from invoice where id = $1", [invoice.rows[0].id]);
      }

      await client.query("delete from sale_item where sale_id = $1", [id]);
      const deleted = await client.query("delete from sale where id = $1 returning *", [id]);

      return { sale: deleted.rows[0], invoice: invoice.rows[0] || null };
    });

    await audit({
      userId: req.user.id,
      module: "sales",
      action: "void",
      entity: "sale",
      entityId: id,
      oldValues: result,
      req
    });

    res.json({ message: "Venta anulada correctamente", result });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede anular la venta porque tiene operaciones relacionadas." });
    }
    next(error);
  }
});


operationsRouter.get("/invoices", requirePermission("invoices.read"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select i.*, c.full_name as customer_name, wo.order_number, s.sale_number
       from invoice i
       left join customer c on c.id = i.customer_id
       left join work_order wo on wo.id = i.work_order_id
       left join sale s on s.id = i.sale_id
       order by i.issued_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});


const invoiceUpdateSchema = z.object({
  paymentMethod: z.string().optional().nullable(),
  status: z.enum(["pending", "on_hold", "cancelled"]).default("pending")
});

operationsRouter.put("/invoices/:id", requirePermission("invoices.read"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = invoiceUpdateSchema.parse(req.body);

    const previous = await query("select * from invoice where id = $1", [id]);
    if (previous.rows.length === 0) {
      return res.status(404).json({ message: "Factura no encontrada" });
    }

    const invoice = previous.rows[0];

    if (!invoice.work_order_id) {
      return res.status(409).json({
        message: "Desde esta pantalla solo se modifica una factura generada por orden de trabajo."
      });
    }

    if (Number(invoice.balance_due) < Number(invoice.total)) {
      return res.status(409).json({
        message: "No se puede modificar la factura porque ya tiene pagos registrados."
      });
    }

    const updated = await query(
      "update invoice set payment_method = $1, status = $2 where id = $3 returning *",
      [data.paymentMethod || null, data.status, id]
    );

    await audit({
      userId: req.user.id,
      module: "invoices",
      action: "update",
      entity: "invoice",
      entityId: id,
      oldValues: invoice,
      newValues: updated.rows[0],
      req
    });

    res.json(updated.rows[0]);
  } catch (error) {
    next(error);
  }
});

operationsRouter.delete("/invoices/:id", requirePermission("invoices.read"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from invoice where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Factura no encontrada" });

    const invoice = previous.rows[0];

    if (!invoice.work_order_id) {
      return res.status(409).json({ message: "Solo se puede anular desde esta pantalla una factura generada por orden de trabajo." });
    }

    if (Number(invoice.balance_due) < Number(invoice.total)) {
      return res.status(409).json({ message: "No se puede anular la factura porque ya tiene pagos registrados." });
    }

    const deleted = await withTransaction(async (client) => {
      await client.query("delete from invoice_item where invoice_id = $1", [id]);
      const { rows } = await client.query("delete from invoice where id = $1 returning *", [id]);
      await client.query("update work_order set status = 'approved' where id = $1", [invoice.work_order_id]);
      await client.query(
        "insert into work_order_status_history (work_order_id, status, changed_by_user_id, observation) values ($1,'approved',$2,'Factura anulada y orden devuelta a aprobada')",
        [invoice.work_order_id, req.user.id]
      );
      return rows[0];
    });

    await audit({
      userId: req.user.id,
      module: "invoices",
      action: "void",
      entity: "invoice",
      entityId: id,
      oldValues: deleted,
      req
    });

    res.json({ message: "Factura anulada correctamente", invoice: deleted });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede anular la factura porque tiene pagos u operaciones relacionadas." });
    }
    next(error);
  }
});


const paymentSchema = z.object({
  invoiceId: z.number().int(),
  amount: z.number().positive(),
  paymentMethod: z.string().default("cash"),
  referenceNumber: z.string().optional().nullable()
});

operationsRouter.post("/payments", requirePermission("payments.write"), async (req, res, next) => {
  try {
    const data = paymentSchema.parse(req.body);
    await query(
      "select fn_register_payment($1,$2,$3,$4,$5)",
      [data.invoiceId, data.amount, data.paymentMethod, data.referenceNumber, req.user.id]
    );
    await audit({ userId: req.user.id, module: "payments", action: "create", entity: "invoice", entityId: data.invoiceId, newValues: data, req });
    res.status(201).json({ message: "Pago registrado" });
  } catch (error) {
    next(error);
  }
});
