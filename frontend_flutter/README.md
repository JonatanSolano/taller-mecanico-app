# Frontend Flutter Web

## Ejecutar en desarrollo

```bash
flutter pub get
flutter run -d chrome --dart-define=API_URL=http://localhost:4000
```

## Compilar para Render

```bash
flutter build web --release --dart-define=API_URL=https://URL-DEL-BACKEND.onrender.com
```

Publicar la carpeta:

```text
build/web
```

## Usuario de prueba

- Usuario: `admin`
- Contrasena: `Admin12345`
