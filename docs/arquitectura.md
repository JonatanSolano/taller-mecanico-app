# Arquitectura del sistema

## Vista general

El sistema usa una arquitectura cliente-servidor.

- El cliente Flutter Web consume la API REST.
- La API valida autenticacion, permisos, reglas de negocio y transacciones.
- PostgreSQL conserva datos normalizados y operaciones historicas.

## Componentes

```mermaid
flowchart LR
  U["Usuario"] --> F["Flutter Web en Render"]
  F --> A["API REST Node/Express en Render"]
  A --> R["Railway PostgreSQL"]
  A --> L["Auditoria"]
```

## Seguridad

- JWT para sesion.
- Hash de contrasenas con bcrypt/pgcrypto.
- Bloqueo temporal por intentos fallidos.
- RBAC con tablas `role`, `permission`, `user_role` y `role_permission`.
- Validacion en servidor con Zod.
- Consultas parametrizadas con `pg`.
- Transacciones en ventas, pagos, inventario y facturacion.

## Modulos principales

- Autenticacion
- Usuarios, roles y permisos
- Clientes
- Vehiculos
- Citas
- Recepcion
- Diagnosticos
- Cotizaciones
- Ordenes de trabajo
- Servicios
- Productos y repuestos
- Inventario
- Proveedores
- Compras
- Ventas
- Facturacion
- Pagos
- Garantias
- Reportes
- Auditoria
- Configuracion
