# Aparta web

Landing y panel del negocio con TanStack Start y Tailwind CSS. Usa la misma API y las mismas reglas (`../src/domain`, `../src/utils`) que la app móvil.

```sh
pnpm install
cp .env.example .env
pnpm run dev
```

Abre `http://localhost:3000`. El API debe estar corriendo (`pnpm run backend:up` en la raíz).

| Variable | Valor |
| --- | --- |
| `API_URL` | Dirección del API vista desde el servidor web |
| `SESSION_SECRET` | Al menos 32 caracteres (`openssl rand -hex 32`); obligatoria en producción |

`vite` carga `.env` en desarrollo. En producción, define ambas en el entorno del contenedor:

```sh
docker build -f web/Dockerfile -t aparta-web .
```

En el API, `WEB_APP_URL` y `PASSWORD_RESET_URL` deben apuntar a esta web. Si `API_URL` es una dirección interna, define también `PUBLIC_BASE_URL` en el API para que las fotos y los enlaces públicos usen la dirección pública.

- `src/routes/`: páginas. `_auth` es para visitantes y `_panel` exige sesión.
- `src/server/`: funciones de servidor. Son lo único que habla con el API; los tokens viven en una cookie cifrada `httpOnly` y nunca llegan al navegador.
- `src/queries/`: consultas por dominio (perfil, productos, clientes, apartados) y mutaciones optimistas de TanStack Query. Las claves y la invalidación se comparten con la app desde `../src/queries`.
- `src/features/`, `src/components/`, `src/lib/`: interfaz y utilidades.

`pnpm run check` corre tipos y pruebas; `pnpm run build` genera `.output/`.
