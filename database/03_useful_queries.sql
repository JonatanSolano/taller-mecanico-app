-- Reporte: ventas por periodo
select date_trunc('day', sale_at)::date as fecha,
       count(*) as cantidad_ventas,
       sum(total) as total_ventas
from sale
where status = 'confirmed'
group by 1
order by 1;

-- Reporte: productos con poca existencia
select code, name, current_stock, min_stock
from product
where current_stock <= min_stock
order by current_stock asc;

-- Reporte: ordenes por estado
select status, count(*) as total
from work_order
group by status
order by status;

-- Historial de un vehiculo
select v.plate_number, wo.order_number, wo.status, wo.opened_at, wo.observations
from vehicle v
join work_order wo on wo.vehicle_id = v.id
where v.plate_number = 'PL-0001'
order by wo.opened_at desc;
