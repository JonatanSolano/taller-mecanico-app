import { Router } from "express";
import { z } from "zod";
import { query } from "../db/pool.js";
import { authenticate, requirePermission } from "../middleware/auth.js";
import { audit } from "../utils/audit.js";

export const catalogRouter = Router();

catalogRouter.use(authenticate);

const clientSchema = z.object({
  customerType: z.enum(["physical", "legal"]).default("physical"),
  fullName: z.string().min(3),
  identification: z.string().min(4),
  phone: z.string().optional().nullable(),
  email: z.string().email().nullable().optional(),
  address: z.string().optional().nullable()
});

const vehicleBrandSchema = z.object({
  name: z.string().min(2).max(100)
});

const vehicleModelSchema = z.object({
  brandId: z.coerce.number().int().positive(),
  name: z.string().min(1).max(100),
  transmissionType: z.string().min(3).max(80).default("Manual / Automatica")
});

catalogRouter.get("/customers", requirePermission("customers.read"), async (req, res, next) => {
  try {
    const search = `%${req.query.search || ""}%`;
    const { rows } = await query(
      `select * from customer
       where full_name ilike $1 or identification ilike $1 or coalesce(phone,'') ilike $1 or coalesce(email,'') ilike $1
       order by full_name
       limit 100`,
      [search]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

catalogRouter.post("/customers", requirePermission("customers.write"), async (req, res, next) => {
  try {
    const data = clientSchema.parse(req.body);
    const { rows } = await query(
      `insert into customer (customer_type, full_name, identification, phone, email, address)
       values ($1,$2,$3,$4,$5,$6)
       returning *`,
      [data.customerType, data.fullName, data.identification, data.phone, data.email, data.address]
    );
    await audit({ userId: req.user.id, module: "customers", action: "create", entity: "customer", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});


catalogRouter.put("/customers/:id", requirePermission("customers.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = clientSchema.parse(req.body);

    const { rows } = await query(
      `update customer
       set customer_type = $1,
           full_name = $2,
           identification = $3,
           phone = $4,
           email = $5,
           address = $6
       where id = $7
       returning *`,
      [data.customerType, data.fullName, data.identification, data.phone, data.email, data.address, id]
    );

    if (rows.length === 0) return res.status(404).json({ message: "Cliente no encontrado" });

    await audit({
      userId: req.user.id,
      module: "customers",
      action: "update",
      entity: "customer",
      entityId: rows[0].id,
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

catalogRouter.patch("/customers/:id/active", requirePermission("customers.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const active = Boolean(req.body.active);

    const { rows } = await query(
      `update customer
       set active = $1
       where id = $2
       returning *`,
      [active, id]
    );

    if (rows.length === 0) return res.status(404).json({ message: "Cliente no encontrado" });

    await audit({
      userId: req.user.id,
      module: "customers",
      action: active ? "activate" : "deactivate",
      entity: "customer",
      entityId: rows[0].id,
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

const vehicleSchema = z.object({
  customerId: z.number().int(),
  plateNumber: z.string().min(3),
  vin: z.string().optional().nullable(),
  brandId: z.number().int(),
  modelId: z.number().int(),
  year: z.number().int().min(1950),
  vehicleTypeId: z.number().int(),
  fuelTypeId: z.number().int(),
  color: z.string().optional().nullable(),
  mileage: z.number().int().min(0).default(0),
  observations: z.string().optional().nullable()
});

catalogRouter.get("/vehicles", requirePermission("vehicles.read"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select v.*, c.full_name as customer_name, b.name as brand_name, m.name as model_name
       from vehicle v
       join customer c on c.id = v.customer_id
       join vehicle_brand b on b.id = v.brand_id
       join vehicle_model m on m.id = v.model_id
       order by v.created_at desc
       limit 100`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

catalogRouter.post("/vehicles", requirePermission("vehicles.write"), async (req, res, next) => {
  try {
    const data = vehicleSchema.parse(req.body);
    const { rows } = await query(
      `insert into vehicle
        (customer_id, plate_number, vin, brand_id, model_id, year, vehicle_type_id, fuel_type_id, color, mileage, observations)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       returning *`,
      [data.customerId, data.plateNumber, data.vin, data.brandId, data.modelId, data.year, data.vehicleTypeId, data.fuelTypeId, data.color, data.mileage, data.observations]
    );
    await audit({ userId: req.user.id, module: "vehicles", action: "create", entity: "vehicle", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});


catalogRouter.put("/vehicles/:id", requirePermission("vehicles.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = vehicleSchema.parse(req.body);

    const previous = await query("select * from vehicle where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Vehiculo no encontrado" });

    const { rows } = await query(
      `update vehicle set
        customer_id = $1,
        plate_number = $2,
        vin = $3,
        brand_id = $4,
        model_id = $5,
        year = $6,
        vehicle_type_id = $7,
        fuel_type_id = $8,
        color = $9,
        mileage = $10,
        observations = $11
       where id = $12
       returning *`,
      [data.customerId, data.plateNumber, data.vin, data.brandId, data.modelId, data.year, data.vehicleTypeId, data.fuelTypeId, data.color, data.mileage, data.observations, id]
    );

    await audit({
      userId: req.user.id,
      module: "vehicles",
      action: "update",
      entity: "vehicle",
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

catalogRouter.delete("/vehicles/:id", requirePermission("vehicles.write"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const previous = await query("select * from vehicle where id = $1", [id]);
    if (previous.rows.length === 0) return res.status(404).json({ message: "Vehiculo no encontrado" });

    const { rows } = await query("delete from vehicle where id = $1 returning *", [id]);

    await audit({
      userId: req.user.id,
      module: "vehicles",
      action: "delete",
      entity: "vehicle",
      entityId: id,
      oldValues: rows[0],
      req
    });

    res.json({ message: "Vehiculo eliminado correctamente", vehicle: rows[0] });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "No se puede eliminar el vehiculo porque ya tiene recepciones, ordenes u operaciones relacionadas." });
    }
    next(error);
  }
});


const settingsSchema = z.object({
  workshopName: z.string().min(3),
  legalIdentification: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  taxRate: z.number().min(0).max(100),
  currency: z.string().min(3).max(10),
  warrantyDays: z.number().int().min(0).max(3650)
});

catalogRouter.get("/vehicle-catalog", requirePermission("vehicles.read"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select m.id, b.name as brand_name, m.name as model_name, m.transmission_type, m.active
       from vehicle_model m
       join vehicle_brand b on b.id = m.brand_id
       where b.active = true
       order by b.name, m.name`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

catalogRouter.post("/vehicle-brands", requirePermission("catalogs.write"), async (req, res, next) => {
  try {
    const data = vehicleBrandSchema.parse(req.body);
    const { rows } = await query(
      `insert into vehicle_brand (name, active)
       values ($1, true)
       on conflict (name) do update set active = true
       returning id, name, active`,
      [data.name.trim()]
    );
    await audit({ userId: req.user.id, module: "catalogs", action: "create_brand", entity: "vehicle_brand", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

catalogRouter.post("/vehicle-models", requirePermission("catalogs.write"), async (req, res, next) => {
  try {
    const data = vehicleModelSchema.parse(req.body);
    const { rows } = await query(
      `insert into vehicle_model (brand_id, name, transmission_type, active)
       values ($1, $2, $3, true)
       on conflict (brand_id, name)
       do update set active = true, transmission_type = excluded.transmission_type
       returning id, brand_id, name, transmission_type, active`,
      [data.brandId, data.name.trim(), data.transmissionType.trim()]
    );
    await audit({ userId: req.user.id, module: "catalogs", action: "create_model", entity: "vehicle_model", entityId: rows[0].id, newValues: rows[0], req });
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/settings", requirePermission("settings.manage"), async (req, res, next) => {
  try {
    const { rows } = await query(
      `select id, workshop_name, legal_identification, address, phone, email, logo_url, tax_rate, currency, warranty_days
       from workshop_setting
       order by id
       limit 1`
    );

    if (rows.length === 0) {
      const created = await query(
        `insert into workshop_setting (workshop_name, legal_identification, phone, email, logo_url, tax_rate, currency, warranty_days)
         values ('Centro Motor', '3-101-999999', '2222-3333', 'info@centromotor.test', '/assets/centro-motor-logo.png', 13, 'CRC', 30)
         returning id, workshop_name, legal_identification, address, phone, email, logo_url, tax_rate, currency, warranty_days`
      );
      return res.json(created.rows[0]);
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

catalogRouter.put("/settings", requirePermission("settings.manage"), async (req, res, next) => {
  try {
    const data = settingsSchema.parse(req.body);

    const existing = await query("select id from workshop_setting order by id limit 1");
    const settingId = existing.rows[0]?.id;

    const params = [
      data.workshopName,
      data.legalIdentification || null,
      data.phone || null,
      data.email || null,
      data.logoUrl || null,
      data.taxRate,
      data.currency.toUpperCase(),
      data.warrantyDays
    ];

    const { rows } = settingId
      ? await query(
          `update workshop_setting
           set workshop_name = $1,
               legal_identification = $2,
               phone = $3,
               email = $4,
               logo_url = $5,
               tax_rate = $6,
               currency = $7,
               warranty_days = $8
           where id = $9
           returning id, workshop_name, legal_identification, address, phone, email, logo_url, tax_rate, currency, warranty_days`,
          [...params, settingId]
        )
      : await query(
          `insert into workshop_setting (workshop_name, legal_identification, phone, email, logo_url, tax_rate, currency, warranty_days)
           values ($1,$2,$3,$4,$5,$6,$7,$8)
           returning id, workshop_name, legal_identification, address, phone, email, logo_url, tax_rate, currency, warranty_days`,
          params
        );

    await audit({
      userId: req.user.id,
      module: "settings",
      action: "update",
      entity: "workshop_setting",
      entityId: rows[0].id,
      newValues: rows[0],
      req
    });

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/lookups", async (req, res, next) => {
  try {
    const [brands, models, vehicleTypes, fuelTypes, services] = await Promise.all([
      query("select id, name from vehicle_brand where active order by name"),
      query("select id, brand_id, name, transmission_type from vehicle_model where active order by name"),
      query("select id, name from vehicle_type where active order by name"),
      query("select id, name from fuel_type where active order by name"),
      query("select id, code, name, base_price from service_catalog where active order by name")
    ]);
    res.json({
      brands: brands.rows,
      models: models.rows,
      vehicleTypes: vehicleTypes.rows,
      fuelTypes: fuelTypes.rows,
      services: services.rows
    });
  } catch (error) {
    next(error);
  }
});

