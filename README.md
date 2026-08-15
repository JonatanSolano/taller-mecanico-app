# Sistema Web Taller Mecanico

Proyecto final de Administracion de Base de Datos.

## Arquitectura

- Frontend: Flutter Web
- Backend: Node.js + Express
- Base de datos: PostgreSQL
- Hosting sugerido:
  - Frontend: Render Static Site
  - Backend: Render Web Service
  - Base de datos: Railway PostgreSQL

## Carpetas

- `backend`: API REST, autenticacion, roles, permisos y modulos principales.
- `database`: scripts SQL de creacion, vistas, funciones y datos de prueba.
- `frontend_flutter`: aplicacion Flutter Web.
- `docs`: documentos tecnicos iniciales.

## Flujo minimo de demostracion

1. Iniciar sesion.
2. Ver panel principal.
3. Registrar cliente.
4. Registrar vehiculo.
5. Crear recepcion.
6. Crear diagnostico y cotizacion.
7. Aprobar cotizacion y generar orden de trabajo.
8. Consumir repuestos desde inventario.
9. Generar factura.
10. Registrar pago.
11. Revisar reportes y auditoria.

## Estado actual

Primera base del proyecto. Incluye scripts SQL, API inicial y estructura Flutter.
