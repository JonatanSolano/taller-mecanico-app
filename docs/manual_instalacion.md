# Manual de instalacion

## Requisitos

- Node.js 20 o superior.
- Flutter SDK 3.4 o superior.
- PostgreSQL 15 o superior.
- Git.

## Base de datos

1. Crear una base PostgreSQL en Railway.
2. Copiar la variable `DATABASE_URL`.
3. Ejecutar los scripts:

```bash
psql "$DATABASE_URL" -f database/01_schema.sql
psql "$DATABASE_URL" -f database/02_seed.sql
```

## Backend

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

Variables principales:

```text
DATABASE_URL=postgresql://...
JWT_SECRET=...
CORS_ORIGIN=http://localhost:5000
```

## Frontend

```bash
cd frontend_flutter
flutter pub get
flutter run -d chrome --dart-define=API_URL=http://localhost:4000
```

## Despliegue

- Backend en Render como Web Service.
- Frontend en Render como Static Site.
- Base de datos en Railway PostgreSQL.
