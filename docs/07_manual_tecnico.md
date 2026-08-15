# Manual tecnico

## Arquitectura

El sistema utiliza una arquitectura cliente-servidor:

- Frontend demostrable: pagina web `/app-test`.
- Backend: API REST con Node.js y Express.
- Base de datos: PostgreSQL en Neon.
- Seguridad: JWT, roles y permisos.
- Auditoria: tabla `audit_log`.

## Componentes

```text
backend/
  src/
    server.js
    config.js
    db/
      pool.js
      init.js
      check.js
    middleware/
      auth.js
      errorHandler.js
    routes/
      auth.routes.js
      catalog.routes.js
      operations.routes.js
      reports.routes.js
    utils/
      audit.js
  public/
    app-test.html
    assets/
database/
  01_schema.sql
  02_seed.sql
  03_useful_queries.sql
```

## Backend

Archivo principal:

```text
backend/src/server.js
```

Rutas principales:

- `/health`
- `/api/auth/login`
- `/api/dashboard`
- `/api/customers`
- `/api/vehicles`
- `/api/receptions`
- `/api/diagnostics`
- `/api/quotes`
- `/api/work-orders`
- `/api/products`
- `/api/purchases`
- `/api/sales`
- `/api/invoices`
- `/api/payments`
- `/api/warranties`
- `/api/audit-logs`
- `/api/settings`
- `/api/reports/charts`

## Seguridad

El login retorna un token JWT. Las rutas protegidas requieren:

```http
Authorization: Bearer <token>
```

Los permisos se validan con:

```text
middleware/auth.js
```

## Base de datos

La base se crea con:

```text
database/01_schema.sql
```

Los datos de prueba se cargan con:

```text
database/02_seed.sql
```

Incluye:

- Tablas normalizadas.
- Llaves primarias.
- Llaves foraneas.
- Indices.
- Vista `vw_dashboard_summary`.
- Funcion `fn_register_payment`.

## Auditoria

La funcion utilitaria:

```text
backend/src/utils/audit.js
```

Registra eventos en:

```text
audit_log
```

Se auditan operaciones como:

- Crear cliente.
- Crear vehiculo.
- Crear recepcion.
- Crear diagnostico.
- Crear orden.
- Registrar venta.
- Registrar compra.
- Registrar pago.
- Crear garantia.

## Reportes

Archivo:

```text
backend/src/routes/reports.routes.js
```

Reportes implementados:

- Ventas por periodo.
- Ordenes por estado.
- Productos con bajo stock.
- Ingresos por mes.
- Trabajos por mecanico.

## Flujo tecnico prioritario

```mermaid
flowchart LR
  R[Recepcion] --> D[Diagnostico]
  D --> C[Cotizacion]
  C --> A[Aprobacion]
  A --> O[Orden de trabajo]
  O --> F[Factura]
  F --> P[Pago]
```

## Mantenimiento

Para modificar la base:

1. Actualizar SQL en `database/01_schema.sql`.
2. Ajustar seed en `database/02_seed.sql`.
3. Actualizar rutas en backend.
4. Probar con `/app-test`.

