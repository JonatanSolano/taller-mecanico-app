# Configurar Railway PostgreSQL

## 1. Crear base de datos

1. Entrar a Railway.
2. Crear un nuevo proyecto.
3. Agregar un servicio PostgreSQL.
4. Copiar la variable publica o privada llamada `DATABASE_URL`.

## 2. Configurar backend local

En `backend/.env`:

```text
PORT=4000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DB
JWT_SECRET=una_clave_larga_y_segura
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5000
```

## 3. Crear tablas y datos de prueba

```bash
cd backend
npm install
npm run db:check
npm run db:init
```

`npm run db:init` ejecuta:

- `database/01_schema.sql`
- `database/02_seed.sql`

## 4. Ejecutar backend

```bash
npm run dev
```

Probar:

```text
http://localhost:4000/health
```

## 5. Credenciales de prueba

```text
Usuario: admin
Contrasena: Admin12345
```
