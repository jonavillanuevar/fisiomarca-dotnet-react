#!/usr/bin/env bash
# Reinicia FisioMarca con una base de datos limpia (solo datos semilla).
# Uso: ./scripts/reset-demo.sh [--dev] [--build] [--yes]
#   Por defecto usa docker-compose.demo.yml (web en WEB_PORT o 80).
#   --dev usa docker-compose.yml (web en http://localhost:8080).
#   --build fuerza la reconstrucción de imágenes y --yes omite la confirmación.
set -euo pipefail

cd "$(dirname "$0")/.."

COMPOSE_FILE="docker-compose.demo.yml"
FORCE=0
BUILD=0
for arg in "$@"; do
  case "$arg" in
    --dev) COMPOSE_FILE="docker-compose.yml" ;;
    --build) BUILD=1 ;;
    --yes|-y) FORCE=1 ;;
    *)
      echo "Uso: $0 [--dev] [--build] [--yes]" >&2
      exit 1
      ;;
  esac
done

if [[ $FORCE -ne 1 && -t 0 ]]; then
  read -r -p "Se borrarán los contenedores y el volumen de la base ($COMPOSE_FILE). ¿Continuar? (s/N) " answer
  if [[ ! "$answer" =~ ^[sS]$ ]]; then
    echo "Cancelado."
    exit 0
  fi
fi

docker compose -f "$COMPOSE_FILE" down -v --remove-orphans

up_args=(compose -f "$COMPOSE_FILE" up -d)
if [[ $BUILD -eq 1 ]]; then
  up_args+=(--build)
fi
docker "${up_args[@]}"

if [[ "$COMPOSE_FILE" == "docker-compose.yml" ]]; then
  port=8080
else
  port="${WEB_PORT:-}"
  if [[ -z "$port" && -f .env ]]; then
    port="$(grep -E '^[[:space:]]*WEB_PORT[[:space:]]*=' .env | tail -n 1 | cut -d= -f2- | tr -d "\"' " || true)"
  fi
  port="${port:-80}"
fi

health_url="http://localhost:${port}/api/health"
for _ in $(seq 1 60); do
  if curl -fsS "$health_url" >/dev/null 2>&1; then
    echo "Base de datos limpia y lista. Web: http://localhost:${port} (health OK)"
    exit 0
  fi
  sleep 3
done

echo "La API no respondió en $health_url. Revisa: docker compose -f $COMPOSE_FILE logs" >&2
exit 1
