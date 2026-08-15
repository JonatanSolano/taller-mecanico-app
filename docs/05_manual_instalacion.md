# Manual de instalacion

## Requisitos

- Node.js instalado.
- Navegador web.
- Conexion a internet.
- Base de datos PostgreSQL en Neon.
- Archivo `.env` configurado en `backend`.

## Estructura

```text
taller_mecanico_app/
  backend/
  database/
  docs/
  frontend_flutter/
  iniciar_backend.bat
```

## Configuracion del backend

Entrar a la carpeta:

```powershell
cd "C:\Users\JONATAN SOLANO\Desktop\CUC\IX CUATRIMESTRE\Administracion de Base de Datos\Proyecto final\taller_mecanico_app\backend"
```

Instalar dependencias:

```powershell
npm install
```

Configurar `.env`:

```env
PORT=4000
DATABASE_URL=postgresql://...
JWT_SECRET=dev_secret_change_me
JWT_EXPIRES_IN=8h
CORS_ORIGIN=*
```

No se debe publicar el valor real de `DATABASE_URL` porque contiene credenciales.

## Inicializar base de datos

Si la base esta vacia:

```powershell
npm run db:init
```

Esto ejecuta los scripts SQL de `database`.

## Ejecutar localmente

Desde la carpeta raiz del proyecto:

```powershell
.\iniciar_backend.bat
```

Luego abrir:

```text
http://localhost:4000/app-test
```

Credenciales de prueba:

```text
Usuario: admin
Contrasena: Admin12345
```

## Verificar servicio

Abrir:

```text
http://localhost:4000/health
```

Respuesta esperada:

```json
{
  "status": "ok",
  "service": "taller-mecanico-api"
}
```

## Despliegue sugerido

- Backend: Render Web Service.
- Base de datos: Neon PostgreSQL.
- Frontend demostrable: servido por Express en `/app-test`.

Variables necesarias en Render:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CORS_ORIGIN`

