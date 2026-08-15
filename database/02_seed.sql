insert into workshop_setting (workshop_name, legal_identification, address, phone, email, logo_url)
values ('Centro Motor', '3-101-999999', 'San Jose, Costa Rica', '2222-3333', 'info@centromotor.test', '/assets/centro-motor-logo.png');

insert into permission (code, name, module_name) values
('users.read','Consultar usuarios','users'),
('users.write','Registrar y modificar usuarios','users'),
('roles.manage','Administrar roles y permisos','roles'),
('customers.read','Consultar clientes','customers'),
('customers.write','Registrar y modificar clientes','customers'),
('vehicles.read','Consultar vehiculos','vehicles'),
('vehicles.write','Registrar y modificar vehiculos','vehicles'),
('appointments.write','Registrar citas','appointments'),
('receptions.write','Registrar recepciones','receptions'),
('diagnostics.write','Registrar diagnosticos','diagnostics'),
('quotes.approve','Aprobar cotizaciones','quotes'),
('work_orders.read','Consultar ordenes','work_orders'),
('work_orders.write','Registrar ordenes','work_orders'),
('inventory.read','Consultar inventario','inventory'),
('inventory.adjust','Ajustar inventario','inventory'),
('purchases.write','Registrar compras','purchases'),
('sales.write','Registrar ventas','sales'),
('invoices.read','Consultar facturas','invoices'),
('invoices.void','Anular facturas','invoices'),
('payments.write','Registrar pagos','payments'),
('discounts.approve','Aprobar descuentos','sales'),
('reports.read','Consultar reportes','reports'),
('audit.read','Consultar auditoria','audit'),
('settings.manage','Administrar configuracion','settings'),
('warranties.write','Registrar garantias','warranties'),
('products.write','Registrar productos','products'),
('suppliers.write','Registrar proveedores','suppliers'),
('catalogs.write','Administrar catalogos','catalogs'),
('invoices.print','Imprimir facturas','invoices'),
('orders.approve','Aprobar ordenes','work_orders');

insert into role (code, name) values
('admin','Administrador'),
('receptionist','Recepcionista'),
('mechanic','Mecanico'),
('inventory_manager','Encargado de inventario'),
('seller','Vendedor'),
('cashier','Cajero'),
('manager','Supervisor o gerente');

insert into role_permission
select r.id, p.id
from role r cross join permission p
where r.code = 'admin';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('customers.read','customers.write','vehicles.read','vehicles.write','appointments.write','receptions.write','work_orders.read')
where r.code = 'receptionist';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('vehicles.read','work_orders.read','diagnostics.write','inventory.read')
where r.code = 'mechanic';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('inventory.read','inventory.adjust','purchases.write','products.write','suppliers.write','reports.read')
where r.code = 'inventory_manager';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('customers.read','customers.write','inventory.read','sales.write','invoices.read')
where r.code = 'seller';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('invoices.read','payments.write','sales.write','reports.read')
where r.code = 'cashier';

insert into role_permission
select r.id, p.id from role r join permission p on p.code in
('reports.read','audit.read','quotes.approve','orders.approve','discounts.approve','work_orders.read','invoices.read')
where r.code = 'manager';

insert into employee (identification, full_name, phone, email, position_name, specialty)
select 'EMP-' || lpad(gs::text,3,'0'),
       'Empleado ' || gs,
       '8888-' || lpad(gs::text,4,'0'),
       'empleado' || gs || '@taller.test',
       case when gs <= 4 then 'Mecanico' when gs <= 7 then 'Recepcionista' when gs <= 10 then 'Ventas' else 'Administrativo' end,
       case when gs <= 4 then 'Mecanica general' else null end
from generate_series(1,15) gs;

insert into app_user (employee_id, username, email, password_hash)
select id,
       case id
         when 1 then 'admin'
         when 2 then 'recepcion'
         when 3 then 'mecanico'
         when 4 then 'inventario'
         when 5 then 'vendedor'
         when 6 then 'cajero'
         when 7 then 'gerente'
         else 'usuario' || id
       end,
       'usuario' || id || '@taller.test',
       crypt('Admin12345', gen_salt('bf'))
from employee
where id <= 10;

insert into user_role
select u.id, r.id
from app_user u
join role r on r.code =
  case u.username
    when 'admin' then 'admin'
    when 'recepcion' then 'receptionist'
    when 'mecanico' then 'mechanic'
    when 'inventario' then 'inventory_manager'
    when 'vendedor' then 'seller'
    when 'cajero' then 'cashier'
    when 'gerente' then 'manager'
    else 'receptionist'
  end;

insert into customer (customer_type, full_name, identification, phone, email, address)
select case when gs % 8 = 0 then 'legal' else 'physical' end,
       case when gs % 8 = 0 then 'Empresa Cliente ' || gs else 'Cliente ' || gs end,
       'CLI-' || lpad(gs::text,4,'0'),
       '7000-' || lpad(gs::text,4,'0'),
       'cliente' || gs || '@correo.test',
       'Direccion cliente ' || gs
from generate_series(1,50) gs;

insert into vehicle_brand (name) values
('Toyota'),('Nissan'),('Hyundai'),('Kia'),('Honda'),('Suzuki'),('Ford'),('Chevrolet');

insert into vehicle_model (brand_id, name)
select b.id, m.name
from vehicle_brand b
join lateral (values ('Modelo A'),('Modelo B'),('Modelo C')) as m(name) on true;

insert into vehicle_type (name) values ('Sedan'),('SUV'),('Pickup'),('Hatchback'),('Motocicleta');
insert into fuel_type (name) values ('Gasolina'),('Diesel'),('Electrico'),('Hibrido');
insert into vehicle_category (name) values ('Liviano'),('Carga'),('Trabajo'),('Familiar');

insert into vehicle (customer_id, plate_number, vin, brand_id, model_id, year, vehicle_type_id, fuel_type_id, category_id, color, mileage)
select ((gs - 1) % 50) + 1,
       'PL-' || lpad(gs::text,4,'0'),
       'VIN' || lpad(gs::text,14,'0'),
       ((gs - 1) % 8) + 1,
       ((gs - 1) % 24) + 1,
       2010 + (gs % 15),
       ((gs - 1) % 5) + 1,
       ((gs - 1) % 4) + 1,
       ((gs - 1) % 4) + 1,
       case gs % 5 when 0 then 'Blanco' when 1 then 'Negro' when 2 then 'Rojo' when 3 then 'Azul' else 'Gris' end,
       25000 + gs * 900
from generate_series(1,75) gs;

insert into service_catalog (code, name, category, base_price, estimated_minutes) values
('SER-001','Cambio de aceite','Mantenimiento',18000,45),
('SER-002','Revision de frenos','Seguridad',22000,60),
('SER-003','Alineamiento','Llantas',20000,50),
('SER-004','Balanceo','Llantas',16000,40),
('SER-005','Diagnostico electronico','Diagnostico',30000,60),
('SER-006','Reparacion de motor','Motor',180000,480),
('SER-007','Reparacion de transmision','Transmision',160000,420),
('SER-008','Sistema electrico','Electricidad',65000,180),
('SER-009','Cambio de llantas','Llantas',12000,30),
('SER-010','Mantenimiento preventivo','Mantenimiento',45000,120),
('SER-011','Cambio de bateria','Electricidad',10000,30),
('SER-012','Revision de suspension','Suspension',28000,75),
('SER-013','Lavado de inyectores','Motor',38000,90),
('SER-014','Cambio de bujias','Motor',24000,60),
('SER-015','Revision pre-viaje','Inspeccion',35000,90);

insert into supplier (identification, business_name, phone, email, payment_terms)
select 'PROV-' || lpad(gs::text,3,'0'), 'Proveedor ' || gs, '6000-' || lpad(gs::text,4,'0'), 'proveedor' || gs || '@correo.test',
       case when gs % 2 = 0 then 'Credito 30 dias' else 'Contado' end
from generate_series(1,10) gs;

insert into product (code, barcode, name, category, brand, purchase_price, sale_price, current_stock, min_stock, max_stock, warehouse_location, main_supplier_id, product_kind)
select 'PROD-' || lpad(gs::text,3,'0'),
       '740000000' || lpad(gs::text,4,'0'),
       'Producto/Repuesto ' || gs,
       case gs % 5 when 0 then 'Filtros' when 1 then 'Frenos' when 2 then 'Lubricantes' when 3 then 'Electricos' else 'Suspension' end,
       case gs % 4 when 0 then 'Bosch' when 1 then 'NGK' when 2 then 'Mobil' else 'Generico' end,
       3000 + gs * 150,
       5000 + gs * 250,
       5 + (gs % 25),
       6,
       60,
       'B-' || ((gs - 1) % 8 + 1),
       ((gs - 1) % 10) + 1,
       case gs % 4 when 0 then 'lubricant' when 1 then 'spare_part' when 2 then 'accessory' else 'tool' end
from generate_series(1,50) gs;

insert into vehicle_reception (customer_id, vehicle_id, received_by_user_id, current_mileage, fuel_level, visit_reason, customer_problem, estimated_delivery_at)
select v.customer_id, v.id, 1, v.mileage + 100, 'Medio', 'Revision general', 'Ruido o mantenimiento preventivo', now() + interval '3 days'
from vehicle v
where v.id <= 40;

insert into diagnostic (reception_id, vehicle_id, responsible_employee_id, problems_found, tests_performed, possible_causes, recommendations, labor_estimated_hours, estimated_cost, status)
select r.id, r.vehicle_id, ((r.id - 1) % 4) + 1, 'Problemas encontrados en inspeccion ' || r.id, 'Pruebas de ruta y escaner',
       'Desgaste normal', 'Realizar servicio recomendado', 2 + (r.id % 4), 50000 + r.id * 1000, 'approved'
from vehicle_reception r
where r.id <= 30;

insert into quote (diagnostic_id, customer_id, vehicle_id, issued_by_user_id, subtotal, tax_total, total, status, approved_rejected_by_user_id, approved_rejected_at)
select d.id, v.customer_id, d.vehicle_id, 1, d.estimated_cost, d.estimated_cost * 0.13, d.estimated_cost * 1.13,
       case when d.id % 5 = 0 then 'rejected' else 'approved' end,
       7, now()
from diagnostic d
join vehicle v on v.id = d.vehicle_id;

insert into work_order (quote_id, reception_id, customer_id, vehicle_id, opened_by_user_id, priority, status, estimated_delivery_at)
select q.id, d.reception_id, q.customer_id, q.vehicle_id, 1,
       case q.id % 10 when 0 then 'urgent' when 1 then 'high' else 'normal' end,
       case q.id % 6 when 0 then 'finalized' when 1 then 'in_process' when 2 then 'waiting_parts' else 'approved' end,
       now() + ((q.id % 5) || ' days')::interval
from quote q
join diagnostic d on d.id = q.diagnostic_id
where q.status = 'approved';

insert into work_order (customer_id, vehicle_id, opened_by_user_id, priority, status, estimated_delivery_at)
select v.customer_id, v.id, 1, 'normal',
       case gs % 5 when 0 then 'registered' when 1 then 'approved' when 2 then 'in_process' when 3 then 'finalized' else 'invoiced' end,
       now() + ((gs % 7) || ' days')::interval
from generate_series(1,76) gs
join vehicle v on v.id = ((gs - 1) % 75) + 1;

insert into work_order_status_history (work_order_id, status, changed_by_user_id, observation)
select id, status, 1, 'Estado inicial de prueba'
from work_order;

insert into inventory_movement (product_id, movement_type, quantity, user_id, reference_document, previous_stock, new_stock, observations)
select ((gs - 1) % 50) + 1,
       case gs % 7 when 0 then 'purchase' when 1 then 'sale' when 2 then 'work_order_use' when 3 then 'positive_adjustment' when 4 then 'negative_adjustment' when 5 then 'customer_return' else 'damaged_product' end,
       1 + (gs % 5),
       1,
       'REF-' || lpad(gs::text,5,'0'),
       20,
       20 + (gs % 8),
       'Movimiento de prueba'
from generate_series(1,150) gs;

insert into sale (customer_id, seller_user_id, cashier_user_id, subtotal, tax_total, total, payment_method, status, sale_at)
select ((gs - 1) % 50) + 1,
       5,
       6,
       10000 + gs * 100,
       (10000 + gs * 100) * 0.13,
       (10000 + gs * 100) * 1.13,
       case gs % 4 when 0 then 'cash' when 1 then 'card' when 2 then 'transfer' else 'sinpe' end,
       'confirmed',
       now() - ((gs % 45) || ' days')::interval
from generate_series(1,100) gs;

insert into sale_item (sale_id, product_id, quantity, unit_price, tax_rate, line_total)
select s.id, ((s.id - 1) % 50) + 1, 1 + (s.id % 3), 7000 + s.id * 20, 13, (1 + (s.id % 3)) * (7000 + s.id * 20)
from sale s;

insert into invoice (customer_id, sale_id, issued_by_user_id, subtotal, tax_total, total, balance_due, payment_method, status)
select customer_id, id, 6, subtotal, tax_total, total,
       case when id % 4 = 0 then total / 2 when id % 5 = 0 then total else 0 end,
       payment_method,
       case when id % 4 = 0 then 'partially_paid' when id % 5 = 0 then 'pending' else 'paid' end
from sale;

insert into payment (invoice_id, amount, payment_method, reference_number, received_by_user_id)
select id, total - balance_due, coalesce(payment_method,'cash'), 'PAGO-' || id, 6
from invoice
where total - balance_due > 0;

insert into purchase (supplier_id, supplier_invoice_number, subtotal, tax_total, total, payment_method, status, registered_by_user_id)
select ((gs - 1) % 10) + 1, 'FPROV-' || lpad(gs::text,4,'0'), 50000 + gs * 1000, (50000 + gs * 1000) * 0.13,
       (50000 + gs * 1000) * 1.13, case gs % 2 when 0 then 'cash' else 'credit' end, 'confirmed', 4
from generate_series(1,20) gs;

insert into appointment (customer_id, vehicle_id, service_id, assigned_employee_id, scheduled_at, status, observations)
select v.customer_id, v.id, ((gs - 1) % 15) + 1, ((gs - 1) % 4) + 1, now() + ((gs % 10) || ' days')::interval,
       case gs % 4 when 0 then 'scheduled' when 1 then 'confirmed' when 2 then 'attended' else 'rescheduled' end,
       'Cita de prueba'
from generate_series(1,30) gs
join vehicle v on v.id = ((gs - 1) % 75) + 1;

insert into warranty (work_order_id, start_date, end_date, conditions, status)
select id, current_date, current_date + 30, 'Garantia limitada de mano de obra', 'active'
from work_order
where id <= 20;

insert into audit_log (user_id, module_name, action_name, operation_type, entity_name, entity_id, description)
select 1, 'seed', 'create', 'insert', 'demo_data', gs::text, 'Registro de auditoria generado para pruebas'
from generate_series(1,30) gs;
