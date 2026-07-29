# Rumbo

Rumbo es una PWA para seguimiento mensual de hábitos, objetivos y revisiones.

## Cómo verla en la computadora

Abrí una terminal dentro de esta carpeta y ejecutá:

```powershell
python -m http.server 5173
```

Después abrí:

```text
http://localhost:5173
```

## Cómo usarla en iPhone

Cuando esté publicada en GitHub Pages:

1. Abrí la URL desde Safari.
2. Tocá Compartir.
3. Tocá Agregar a pantalla de inicio.
4. Abrila desde el ícono nuevo.

La app guarda los datos en el dispositivo usando almacenamiento local. El modo offline se activa después de abrirla al menos una vez con conexión.

## Archivos principales

- `index.html`: estructura de la app.
- `styles.css`: diseño visual.
- `app.js`: lógica y guardado.
- `sw.js`: soporte offline.
- `manifest.webmanifest`: instalación como PWA.
