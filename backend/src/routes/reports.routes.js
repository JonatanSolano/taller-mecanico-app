import { Router } from "express";
import { authenticate, requirePermission } from "../middleware/auth.js";
import { query } from "../db/pool.js";

export const reportsRouter = Router();

reportsRouter.use(authenticate, requirePermission("reports.read"));

reportsRouter.get("/sales-by-period", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select date_trunc('day', sale_at)::date as day, count(*)::int as sales_count, sum(total)::numeric(12,2) as total
       from sale
       where status = 'confirmed'
       group by 1
       order by 1 desc
       limit 30`
    );
    res.json(rows.reverse());
  } catch (error) {
    next(error);
  }
});

reportsRouter.get("/low-stock", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select code, name, current_stock, min_stock
       from product
       where current_stock <= min_stock
       order by current_stock asc, name`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

reportsRouter.get("/work-orders-by-status", async (req, res, next) => {
  try {
    const { rows } = await query(
      `select status, count(*)::int as total
       from work_order
       group by status
       order by status`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

reportsRouter.get("/charts", async (req, res, next) => {
  try {
    const [sales, workOrders, lowStock, invoices, mechanics] = await Promise.all([
      query(
        `select date_trunc('day', sale_at)::date as label, sum(total)::numeric(12,2) as total
         from sale
         where status = 'confirmed'
         group by 1
         order by 1 desc
         limit 10`
      ),
      query(
        `select status as label, count(*)::int as total
         from work_order
         group by status
         order by status`
      ),
      query(
        `select name as label, current_stock::numeric(12,2) as total, min_stock::numeric(12,2) as target
         from product
         where current_stock <= min_stock
         order by current_stock asc, name
         limit 10`
      ),
      query(
        `select date_trunc('month', issued_at)::date as label, sum(total)::numeric(12,2) as total
         from invoice
         group by 1
         order by 1 desc
         limit 6`
      ),
      query(
        `select coalesce(e.full_name, 'Sin mecanico asignado') as label,
                count(distinct wo.id)::int as total,
                coalesce(sum(woe.worked_hours), 0)::numeric(12,2) as hours
         from work_order wo
         left join work_order_employee woe on woe.work_order_id = wo.id
         left join employee e on e.id = woe.employee_id
         group by coalesce(e.full_name, 'Sin mecanico asignado')
         order by total desc, label
         limit 10`
      )
    ]);
    res.json({
      salesByDay: sales.rows.reverse(),
      workOrdersByStatus: workOrders.rows,
      lowStockProducts: lowStock.rows,
      invoicesByMonth: invoices.rows.reverse(),
      workByMechanic: mechanics.rows
    });
  } catch (error) {
    next(error);
  }
});
