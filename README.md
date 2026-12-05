# Black Method — Study Comfortably, Study Better

Plataforma académica personalizable con soporte multilingüe (11 idiomas), sistemas educativos internacionales (16 escalas de calificación y períodos), +35 temas visuales, +55 widgets interactivos, biblioteca de notas por materia, Focus Mode, historial de años cursados y sincronización en la nube con Cloudflare Workers + D1.

## Estructura del Proyecto

```text
black-method/
├── index.html                 # Estructura principal limpia (sin estilos ni scripts embebidos)
├── README.md                  # Documentación y guía de despliegue
├── css/
│   └── styles.css             # Hoja de estilos completa y variables dinámicas de temas
├── js/
│   ├── education-systems.js   # 16 sistemas educativos internacionales, escalas y lapsos/semestres
│   ├── i18n.js                # Traducciones completas en 11 idiomas (incluye RTL para árabe)
│   ├── themes-widgets.js      # Catálogo de 35 temas y 55 widgets interactivos
│   └── app.js                 # Lógica de autenticación, notas, Focus Mode, historial y sync D1
├── assets/
│   ├── logo-white.svg         # Logotipo oficial transparente en blanco (temas oscuros)
│   └── logo-black.svg         # Logotipo oficial transparente en negro (temas claros)
└── worker/
    ├── wrangler.toml          # Configuración del Cloudflare Worker y binding D1
    ├── schema.sql             # Esquema SQL de la tabla users en D1
    └── src/
        └── index.js           # API REST (/api/auth/register, /api/auth/login, /api/sync)
```

## Despliegue del Backend (Cloudflare Workers + D1)

1. Entra en la carpeta `worker/`:
   ```bash
   cd worker
   npx wrangler d1 create black_method_db
   ```
2. Copia el `database_id` generado dentro de `worker/wrangler.toml`.
3. Ejecuta el esquema SQL en remoto:
   ```bash
   npx wrangler d1 execute black_method_db --remote --file=./schema.sql
   ```
4. Despliega el Worker:
   ```bash
   npx wrangler deploy
   ```
5. Copia la URL resultante (`https://black-method-api.tu-subdominio.workers.dev`) en la constante `API_BASE_URL` al inicio de `js/app.js`.
