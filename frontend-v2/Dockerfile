# syntax=docker/dockerfile:1

# =============================================================================
# Dockerfile del frontend (React + Vite → nginx)
# Se construye en dos etapas:
#   1) `build`: instala dependencias y compila React con Node.
#   2) `final`: sirve los archivos estáticos con nginx (sin Node en producción).
# El contexto de build es la carpeta `frontend/`.
# =============================================================================

# ---------- Etapa 1: compilar React ----------
FROM node:24-alpine AS build
WORKDIR /app

# Primero las dependencias: si no cambian, Docker reutiliza la caché de npm ci.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Etapa 2: servir con nginx ----------
FROM nginx:alpine AS final

# Configuración propia: proxy de /api hacia el servicio `api` y fallback de SPA.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Resultado del build (HTML, JS y CSS estáticos).
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
