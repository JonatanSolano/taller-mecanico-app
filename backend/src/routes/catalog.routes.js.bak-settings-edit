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
  email: z.string().email().optional().nullable(),
  address: z.string().optional().nullable()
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

catalogRouter.get("/lookups", async (req, res, next) => {
  try {
    const [brands, models, vehicleTypes, fuelTypes, services] = await Promise.all([
      query("select id, name from vehicle_brand where active order by name"),
      query("select id, brand_id, name from vehicle_model where active order by name"),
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
