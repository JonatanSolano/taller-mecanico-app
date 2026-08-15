create extension if not exists pgcrypto;

drop view if exists vw_dashboard_summary;

drop table if exists audit_log cascade;
drop table if exists warranty_claim cascade;
drop table if exists warranty cascade;
drop table if exists payment cascade;
drop table if exists invoice_item cascade;
drop table if exists invoice cascade;
drop table if exists sale_item cascade;
drop table if exists sale cascade;
drop table if exists purchase_item cascade;
drop table if exists purchase cascade;
drop table if exists inventory_movement cascade;
drop table if exists product_compatibility cascade;
drop table if exists product cascade;
drop table if exists supplier_contact cascade;
drop table if exists supplier cascade;
drop table if exists work_order_employee cascade;
drop table if exists work_order_part cascade;
drop table if exists work_order_service cascade;
drop table if exists work_order_status_history cascade;
drop table if exists work_order cascade;
drop table if exists quote_item cascade;
drop table if exists quote cascade;
drop table if exists diagnostic cascade;
drop table if exists vehicle_reception_photo cascade;
drop table if exists vehicle_reception cascade;
drop table if exists appointment cascade;
drop table if exists service_catalog cascade;
drop table if exists employee cascade;
drop table if exists vehicle cascade;
drop table if exists vehicle_model cascade;
drop table if exists vehicle_brand cascade;
drop table if exists vehicle_type cascade;
drop table if exists fuel_type cascade;
drop table if exists vehicle_category cascade;
drop table if exists customer cascade;
drop table if exists user_role cascade;
drop table if exists role_permission cascade;
drop table if exists app_user cascade;
drop table if exists role cascade;
drop table if exists permission cascade;
drop table if exists workshop_setting cascade;

create table workshop_setting (
  id bigserial primary key,
  workshop_name varchar(150) not null default 'Taller Mecanico Central',
  legal_identification varchar(60),
  address text,
  phone varchar(40),
  email varchar(120),
  logo_url text,
  tax_rate numeric(5,2) not null default 13,
  currency varchar(10) not null default 'CRC',
  discount_limit_percent numeric(5,2) not null default 10,
  numbering_prefix varchar(20) not null default 'TMC',
  warranty_days int not null default 30,
  created_at timestamptz not null default now()
);

create table permission (
  id bigserial primary key,
  code varchar(80) not null unique,
  name varchar(120) not null,
  module_name varchar(80) not null
);

create table role (
  id bigserial primary key,
  code varchar(60) not null unique,
  name varchar(120) not null,
  active boolean not null default true
);

create table role_permission (
  role_id bigint not null references role(id) on delete cascade,
  permission_id bigint not null references permission(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table employee (
  id bigserial primary key,
  identification varchar(60) not null unique,
  full_name varchar(160) not null,
  phone varchar(40),
  email varchar(120),
  address text,
  hire_date date not null default current_date,
  position_name varchar(100) not null,
  specialty varchar(120),
  employment_status varchar(30) not null default 'active',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table app_user (
  id bigserial primary key,
  employee_id bigint references employee(id),
  username varchar(80) not null unique,
  email varchar(120) not null unique,
  password_hash text not null,
  active boolean not null default true,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table user_role (
  user_id bigint not null references app_user(id) on delete cascade,
  role_id bigint not null references role(id) on delete cascade,
  primary key (user_id, role_id)
);

create table customer (
  id bigserial primary key,
  customer_type varchar(20) not null check (customer_type in ('physical','legal')),
  full_name varchar(180) not null,
  identification varchar(80) not null unique,
  phone varchar(40),
  email varchar(120),
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table vehicle_brand (
  id bigserial primary key,
  name varchar(100) not null unique,
  active boolean not null default true
);

create table vehicle_model (
  id bigserial primary key,
  brand_id bigint not null references vehicle_brand(id),
  name varchar(100) not null,
  active boolean not null default true,
  unique (brand_id, name)
);

create table vehicle_type (
  id bigserial primary key,
  name varchar(100) not null unique,
  active boolean not null default true
);

create table fuel_type (
  id bigserial primary key,
  name varchar(100) not null unique,
  active boolean not null default true
);

create table vehicle_category (
  id bigserial primary key,
  name varchar(100) not null unique,
  active boolean not null default true
);

create table vehicle (
  id bigserial primary key,
  customer_id bigint not null references customer(id),
  plate_number varchar(30) not null unique,
  vin varchar(80),
  brand_id bigint not null references vehicle_brand(id),
  model_id bigint not null references vehicle_model(id),
  year int not null check (year between 1950 and extract(year from now())::int + 1),
  vehicle_type_id bigint not null references vehicle_type(id),
  fuel_type_id bigint not null references fuel_type(id),
  category_id bigint references vehicle_category(id),
  color varchar(50),
  engine_displacement varchar(40),
  mileage int not null default 0 check (mileage >= 0),
  observations text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table service_catalog (
  id bigserial primary key,
  code varchar(40) not null unique,
  name varchar(120) not null,
  description text,
  category varchar(100),
  base_price numeric(12,2) not null check (base_price >= 0),
  estimated_minutes int not null default 60,
  tax_rate numeric(5,2) not null default 13,
  active boolean not null default true
);

create table appointment (
  id bigserial primary key,
  customer_id bigint not null references customer(id),
  vehicle_id bigint not null references vehicle(id),
  service_id bigint references service_catalog(id),
  assigned_employee_id bigint references employee(id),
  scheduled_at timestamptz not null,
  estimated_minutes int not null default 60,
  status varchar(30) not null default 'scheduled',
  observations text,
  created_at timestamptz not null default now()
);

create table vehicle_reception (
  id bigserial primary key,
  reception_number varchar(40) not null unique default ('REC-' || lpad(nextval('vehicle_reception_id_seq')::text, 6, '0')),
  customer_id bigint not null references customer(id),
  vehicle_id bigint not null references vehicle(id),
  received_by_user_id bigint not null references app_user(id),
  received_at timestamptz not null default now(),
  current_mileage int not null check (current_mileage >= 0),
  fuel_level varchar(40),
  visit_reason text not null,
  customer_problem text not null,
  delivered_accessories text,
  visible_damage text,
  estimated_delivery_at timestamptz,
  observations text,
  status varchar(30) not null default 'open'
);

create table vehicle_reception_photo (
  id bigserial primary key,
  reception_id bigint not null references vehicle_reception(id) on delete cascade,
  photo_url text not null,
  description text,
  created_at timestamptz not null default now()
);

create table diagnostic (
  id bigserial primary key,
  reception_id bigint not null references vehicle_reception(id),
  vehicle_id bigint not null references vehicle(id),
  responsible_employee_id bigint references employee(id),
  problems_found text not null,
  tests_performed text,
  possible_causes text,
  recommendations text,
  labor_estimated_hours numeric(8,2) not null default 0,
  estimated_repair_minutes int,
  estimated_cost numeric(12,2) not null default 0,
  status varchar(30) not null default 'pending',
  diagnosed_at timestamptz not null default now()
);

create table quote (
  id bigserial primary key,
  quote_number varchar(40) not null unique default ('COT-' || lpad(nextval('quote_id_seq')::text, 6, '0')),
  diagnostic_id bigint references diagnostic(id),
  customer_id bigint not null references customer(id),
  vehicle_id bigint not null references vehicle(id),
  issued_by_user_id bigint not null references app_user(id),
  issue_date date not null default current_date,
  expires_at date not null default current_date + 15,
  subtotal numeric(12,2) not null default 0,
  tax_total numeric(12,2) not null default 0,
  discount_total numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  status varchar(30) not null default 'draft',
  approved_rejected_by_user_id bigint references app_user(id),
  approved_rejected_at timestamptz,
  observations text
);

create table quote_item (
  id bigserial primary key,
  quote_id bigint not null references quote(id) on delete cascade,
  item_type varchar(30) not null check (item_type in ('service','product','labor')),
  service_id bigint references service_catalog(id),
  product_id bigint,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null,
  tax_rate numeric(5,2) not null default 13,
  discount numeric(12,2) not null default 0,
  line_total numeric(12,2) not null
);

create table work_order (
  id bigserial primary key,
  order_number varchar(40) not null unique default ('OT-' || lpad(nextval('work_order_id_seq')::text, 6, '0')),
  quote_id bigint references quote(id),
  reception_id bigint references vehicle_reception(id),
  customer_id bigint not null references customer(id),
  vehicle_id bigint not null references vehicle(id),
  opened_by_user_id bigint not null references app_user(id),
  opened_at timestamptz not null default now(),
  estimated_delivery_at timestamptz,
  priority varchar(20) not null default 'normal',
  status varchar(40) not null default 'registered',
  observations text,
  created_at timestamptz not null default now()
);

create table work_order_status_history (
  id bigserial primary key,
  work_order_id bigint not null references work_order(id) on delete cascade,
  status varchar(40) not null,
  changed_by_user_id bigint not null references app_user(id),
  changed_at timestamptz not null default now(),
  observation text
);

create table work_order_service (
  id bigserial primary key,
  work_order_id bigint not null references work_order(id) on delete cascade,
  service_id bigint not null references service_catalog(id),
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null,
  status varchar(30) not null default 'pending'
);

create table supplier (
  id bigserial primary key,
  identification varchar(80) not null unique,
  business_name varchar(180) not null,
  phone varchar(40),
  email varchar(120),
  address text,
  main_contact varchar(120),
  payment_terms varchar(120),
  active boolean not null default true
);

create table supplier_contact (
  id bigserial primary key,
  supplier_id bigint not null references supplier(id) on delete cascade,
  full_name varchar(150) not null,
  phone varchar(40),
  email varchar(120),
  position_name varchar(100)
);

create table product (
  id bigserial primary key,
  code varchar(50) not null unique,
  barcode varchar(80),
  name varchar(150) not null,
  description text,
  category varchar(100),
  brand varchar(100),
  unit_measure varchar(40) not null default 'unidad',
  purchase_price numeric(12,2) not null check (purchase_price >= 0),
  sale_price numeric(12,2) not null check (sale_price >= 0),
  tax_rate numeric(5,2) not null default 13,
  current_stock numeric(12,2) not null default 0,
  min_stock numeric(12,2) not null default 0,
  max_stock numeric(12,2) not null default 0,
  warehouse_location varchar(80),
  main_supplier_id bigint references supplier(id),
  product_kind varchar(40) not null default 'spare_part',
  active boolean not null default true
);

create table product_compatibility (
  product_id bigint not null references product(id) on delete cascade,
  brand_id bigint not null references vehicle_brand(id),
  model_id bigint references vehicle_model(id),
  year_from int,
  year_to int,
  primary key (product_id, brand_id, model_id, year_from)
);

create table inventory_movement (
  id bigserial primary key,
  product_id bigint not null references product(id),
  movement_type varchar(40) not null,
  quantity numeric(12,2) not null check (quantity > 0),
  movement_at timestamptz not null default now(),
  user_id bigint not null references app_user(id),
  reference_document varchar(80),
  previous_stock numeric(12,2) not null,
  new_stock numeric(12,2) not null,
  observations text
);

create table work_order_part (
  id bigserial primary key,
  work_order_id bigint not null references work_order(id) on delete cascade,
  product_id bigint not null references product(id),
  quantity numeric(12,2) not null,
  unit_price numeric(12,2) not null,
  status varchar(30) not null default 'authorized'
);

create table purchase (
  id bigserial primary key,
  supplier_id bigint not null references supplier(id),
  supplier_invoice_number varchar(80) not null,
  purchase_date date not null default current_date,
  subtotal numeric(12,2) not null default 0,
  tax_total numeric(12,2) not null default 0,
  discount_total numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  payment_method varchar(40) not null default 'cash',
  status varchar(40) not null default 'draft',
  registered_by_user_id bigint not null references app_user(id)
);

create table purchase_item (
  id bigserial primary key,
  purchase_id bigint not null references purchase(id) on delete cascade,
  product_id bigint not null references product(id),
  quantity numeric(12,2) not null,
  unit_cost numeric(12,2) not null,
  tax_rate numeric(5,2) not null default 13,
  discount numeric(12,2) not null default 0,
  line_total numeric(12,2) not null
);

create table sale (
  id bigserial primary key,
  sale_number varchar(40) not null unique default ('VEN-' || lpad(nextval('sale_id_seq')::text, 6, '0')),
  customer_id bigint references customer(id),
  seller_user_id bigint not null references app_user(id),
  cashier_user_id bigint references app_user(id),
  sale_at timestamptz not null default now(),
  subtotal numeric(12,2) not null,
  tax_total numeric(12,2) not null,
  discount_total numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  payment_method varchar(40) not null,
  status varchar(40) not null default 'draft',
  created_at timestamptz not null default now()
);

create table sale_item (
  id bigserial primary key,
  sale_id bigint not null references sale(id) on delete cascade,
  product_id bigint not null references product(id),
  quantity numeric(12,2) not null,
  unit_price numeric(12,2) not null,
  tax_rate numeric(5,2) not null default 13,
  discount numeric(12,2) not null default 0,
  line_total numeric(12,2) not null
);

create table invoice (
  id bigserial primary key,
  invoice_number varchar(40) not null unique default ('FAC-' || lpad(nextval('invoice_id_seq')::text, 6, '0')),
  customer_id bigint references customer(id),
  work_order_id bigint references work_order(id),
  sale_id bigint references sale(id),
  issued_by_user_id bigint not null references app_user(id),
  issued_at timestamptz not null default now(),
  subtotal numeric(12,2) not null,
  tax_total numeric(12,2) not null,
  discount_total numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  balance_due numeric(12,2) not null,
  payment_method varchar(40),
  status varchar(40) not null default 'pending'
);

create table invoice_item (
  id bigserial primary key,
  invoice_id bigint not null references invoice(id) on delete cascade,
  item_type varchar(30) not null,
  description text not null,
  quantity numeric(12,2) not null,
  unit_price numeric(12,2) not null,
  tax_rate numeric(5,2) not null default 13,
  line_total numeric(12,2) not null
);

create table payment (
  id bigserial primary key,
  invoice_id bigint not null references invoice(id),
  amount numeric(12,2) not null check (amount > 0),
  payment_method varchar(40) not null,
  reference_number varchar(100),
  paid_at timestamptz not null default now(),
  received_by_user_id bigint not null references app_user(id),
  observations text
);

create table work_order_employee (
  id bigserial primary key,
  work_order_id bigint not null references work_order(id) on delete cascade,
  employee_id bigint not null references employee(id),
  activity_description text not null,
  started_at timestamptz,
  finished_at timestamptz,
  worked_hours numeric(8,2) not null default 0,
  hourly_cost numeric(12,2) not null default 0,
  status varchar(30) not null default 'assigned',
  observations text
);

create table warranty (
  id bigserial primary key,
  work_order_id bigint references work_order(id),
  sale_id bigint references sale(id),
  product_id bigint references product(id),
  service_id bigint references service_catalog(id),
  start_date date not null default current_date,
  end_date date not null,
  conditions text,
  status varchar(30) not null default 'active',
  observations text
);

create table warranty_claim (
  id bigserial primary key,
  warranty_id bigint not null references warranty(id),
  claim_date date not null default current_date,
  description text not null,
  resolution text,
  status varchar(30) not null default 'open'
);

create table audit_log (
  id bigserial primary key,
  user_id bigint references app_user(id),
  event_at timestamptz not null default now(),
  ip_address varchar(80),
  module_name varchar(80) not null,
  action_name varchar(80) not null,
  operation_type varchar(80) not null,
  entity_name varchar(100),
  entity_id varchar(80),
  old_values jsonb,
  new_values jsonb,
  description text
);

create index idx_customer_search on customer using gin (to_tsvector('spanish', full_name || ' ' || identification));
create index idx_vehicle_plate on vehicle (plate_number);
create index idx_product_code on product (code);
create index idx_product_stock on product (current_stock, min_stock);
create index idx_work_order_status on work_order (status);
create index idx_invoice_status on invoice (status);
create index idx_audit_event_at on audit_log (event_at);

create or replace function fn_register_payment(
  p_invoice_id bigint,
  p_amount numeric,
  p_method varchar,
  p_reference varchar,
  p_user_id bigint
) returns void as $$
declare
  v_balance numeric(12,2);
begin
  select balance_due into v_balance
  from invoice
  where id = p_invoice_id
  for update;

  if v_balance is null then
    raise exception 'Invoice not found';
  end if;

  if p_amount <= 0 or p_amount > v_balance then
    raise exception 'Invalid payment amount';
  end if;

  insert into payment(invoice_id, amount, payment_method, reference_number, received_by_user_id)
  values (p_invoice_id, p_amount, p_method, p_reference, p_user_id);

  update invoice
  set balance_due = balance_due - p_amount,
      status = case
        when balance_due - p_amount = 0 then 'paid'
        when balance_due - p_amount < total then 'partially_paid'
        else status
      end
  where id = p_invoice_id;
end;
$$ language plpgsql;

create or replace view vw_dashboard_summary as
select
  (select count(*) from vehicle_reception where status = 'open')::int as vehicles_in_shop,
  (select count(*) from work_order where status in ('registered','approved','in_process','waiting_parts'))::int as pending_work_orders,
  (select count(*) from work_order where estimated_delivery_at < now() and status not in ('finalized','invoiced','delivered','cancelled'))::int as delayed_work_orders,
  (select count(*) from appointment where scheduled_at::date = current_date)::int as appointments_today,
  (select coalesce(sum(total),0) from sale where sale_at::date = current_date and status = 'confirmed')::numeric(12,2) as sales_today,
  (select coalesce(sum(total),0) from invoice where date_trunc('month', issued_at) = date_trunc('month', now()))::numeric(12,2) as month_income,
  (select count(*) from product where current_stock <= min_stock)::int as low_stock_products,
  (select count(*) from invoice where status in ('pending','partially_paid'))::int as pending_invoices;
