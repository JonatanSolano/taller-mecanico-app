# Modelo entidad-relacion y diccionario de datos

## Modelo entidad-relacion resumido

```mermaid
erDiagram
  CUSTOMER ||--o{ VEHICLE : posee
  CUSTOMER ||--o{ VEHICLE_RECEPTION : registra
  VEHICLE ||--o{ VEHICLE_RECEPTION : ingresa
  VEHICLE_RECEPTION ||--o{ DIAGNOSTIC : genera
  DIAGNOSTIC ||--o{ QUOTE : origina
  QUOTE ||--o{ QUOTE_ITEM : contiene
  QUOTE ||--o{ WORK_ORDER : aprueba
  WORK_ORDER ||--o{ WORK_ORDER_SERVICE : incluye
  WORK_ORDER ||--o{ WORK_ORDER_PART : usa
  WORK_ORDER ||--o{ INVOICE : factura
  PRODUCT ||--o{ WORK_ORDER_PART : usado_en
  SUPPLIER ||--o{ PURCHASE : vende
  PURCHASE ||--o{ PURCHASE_ITEM : contiene
  PRODUCT ||--o{ PURCHASE_ITEM : comprado
  PRODUCT ||--o{ INVENTORY_MOVEMENT : mueve
  CUSTOMER ||--o{ SALE : compra
  SALE ||--o{ SALE_ITEM : contiene
  PRODUCT ||--o{ SALE_ITEM : vendido
  SALE ||--o{ INVOICE : genera
  INVOICE ||--o{ INVOICE_ITEM : contiene
  INVOICE ||--o{ PAYMENT : recibe
  WORK_ORDER ||--o{ WARRANTY : cubre
  SALE ||--o{ WARRANTY : cubre
  PRODUCT ||--o{ WARRANTY : cubre
  APP_USER ||--o{ AUDIT_LOG : registra
```

## Entidades principales

### customer

Almacena clientes fisicos o juridicos.

Campos principales:

- id: identificador primario.
- customer_type: tipo de cliente.
- full_name: nombre completo o razon social.
- identification: identificacion unica.
- phone: telefono.
- email: correo.
- address: direccion.

### vehicle

Almacena vehiculos de los clientes.

Campos principales:

- id: identificador primario.
- customer_id: cliente propietario.
- plate_number: placa.
- brand_id: marca.
- model_id: modelo.
- year: ano.
- mileage: kilometraje.

### vehicle_reception

Registra el ingreso del vehiculo al taller.

Campos principales:

- id: identificador primario.
- reception_number: numero de recepcion.
- customer_id: cliente.
- vehicle_id: vehiculo.
- visit_reason: motivo de visita.
- customer_problem: problema reportado.
- status: estado.

### diagnostic

Registra revision tecnica.

Campos principales:

- id: identificador primario.
- reception_id: recepcion asociada.
- vehicle_id: vehiculo diagnosticado.
- problems_found: problemas encontrados.
- tests_performed: pruebas realizadas.
- recommendations: recomendaciones.
- estimated_cost: costo estimado.
- status: estado.

### quote

Registra cotizaciones.

Campos principales:

- id: identificador primario.
- quote_number: numero de cotizacion.
- diagnostic_id: diagnostico relacionado.
- customer_id: cliente.
- vehicle_id: vehiculo.
- subtotal: subtotal.
- tax_total: impuesto.
- total: total.
- status: estado.

### work_order

Controla trabajos autorizados.

Campos principales:

- id: identificador primario.
- order_number: numero de orden.
- quote_id: cotizacion origen.
- customer_id: cliente.
- vehicle_id: vehiculo.
- priority: prioridad.
- status: estado.

### product

Almacena repuestos y productos.

Campos principales:

- id: identificador primario.
- code: codigo.
- name: nombre.
- purchase_price: precio de compra.
- sale_price: precio de venta.
- current_stock: existencia actual.
- min_stock: stock minimo.

### purchase

Registra compras a proveedores.

Campos principales:

- id: identificador primario.
- supplier_id: proveedor.
- supplier_invoice_number: factura del proveedor.
- subtotal: subtotal.
- tax_total: impuesto.
- total: total.
- status: estado.

### sale

Registra ventas de productos.

Campos principales:

- id: identificador primario.
- sale_number: numero de venta.
- customer_id: cliente.
- subtotal: subtotal.
- tax_total: impuesto.
- total: total.
- status: estado.

### invoice

Registra facturas.

Campos principales:

- id: identificador primario.
- invoice_number: numero de factura.
- customer_id: cliente.
- work_order_id: orden relacionada.
- sale_id: venta relacionada.
- total: total.
- balance_due: saldo.
- status: estado.

### payment

Registra pagos de facturas.

Campos principales:

- id: identificador primario.
- invoice_id: factura pagada.
- amount: monto.
- payment_method: metodo.
- reference_number: referencia.

### audit_log

Registra auditoria del sistema.

Campos principales:

- id: identificador primario.
- user_id: usuario.
- event_at: fecha del evento.
- module_name: modulo.
- action_name: accion.
- entity_name: entidad.
- entity_id: identificador afectado.

## Diccionario de datos resumido

| Tabla | Proposito | Llaves principales |
|---|---|---|
| workshop_setting | Configuracion general del taller | id |
| app_user | Usuarios del sistema | id, employee_id |
| role | Roles de usuario | id |
| permission | Permisos por modulo | id |
| customer | Clientes | id |
| vehicle | Vehiculos | id, customer_id |
| vehicle_reception | Recepcion de vehiculos | id, customer_id, vehicle_id |
| diagnostic | Diagnosticos tecnicos | id, reception_id, vehicle_id |
| quote | Cotizaciones | id, diagnostic_id, customer_id, vehicle_id |
| quote_item | Detalle de cotizacion | id, quote_id |
| work_order | Ordenes de trabajo | id, quote_id, customer_id, vehicle_id |
| product | Productos e inventario | id, supplier_id |
| inventory_movement | Movimientos de inventario | id, product_id |
| supplier | Proveedores | id |
| purchase | Compras | id, supplier_id |
| purchase_item | Detalle de compra | id, purchase_id, product_id |
| sale | Ventas | id, customer_id |
| sale_item | Detalle de venta | id, sale_id, product_id |
| invoice | Facturas | id, customer_id, sale_id, work_order_id |
| invoice_item | Detalle de factura | id, invoice_id |
| payment | Pagos | id, invoice_id |
| warranty | Garantias | id, work_order_id, sale_id, product_id |
| audit_log | Auditoria | id, user_id |

