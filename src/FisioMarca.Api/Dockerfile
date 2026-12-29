# syntax=docker/dockerfile:1

# =============================================================================
# Dockerfile de la API (.NET 10)
# Se construye en dos etapas para que la imagen final sea pequeña:
#   1) `build`: usa el SDK completo para restaurar y publicar la API.
#   2) `final`: usa solo el runtime de ASP.NET para ejecutarla.
# El contexto de build es la raíz del repositorio (ver docker-compose.yml).
# =============================================================================

# ---------- Etapa 1: compilar y publicar ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Primero se copian solo los archivos de proyecto. Si el código cambia pero las
# dependencias no, Docker reutiliza la caché de `restore`.
COPY src/FisioMarca.Domain/FisioMarca.Domain.csproj src/FisioMarca.Domain/
COPY src/FisioMarca.Application/FisioMarca.Application.csproj src/FisioMarca.Application/
COPY src/FisioMarca.Infrastructure/FisioMarca.Infrastructure.csproj src/FisioMarca.Infrastructure/
COPY src/FisioMarca.Api/FisioMarca.Api.csproj src/FisioMarca.Api/
RUN dotnet restore src/FisioMarca.Api/FisioMarca.Api.csproj

# Ahora el código fuente y la publicación en modo Release.
# SkipFrontendBuild=true: en Docker la web React la sirve el contenedor `web` (nginx),
# así que la imagen de la API no necesita Node ni incluir la SPA en wwwroot.
COPY src/ src/
RUN dotnet publish src/FisioMarca.Api/FisioMarca.Api.csproj \
    -c Release -o /app/publish --no-restore /p:UseAppHost=false /p:SkipFrontendBuild=true

# ---------- Etapa 2: imagen final ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Solo se copian los archivos publicados (no el SDK ni el código fuente).
COPY --from=build /app/publish .

# Dentro del contenedor la API escucha siempre en el puerto 8080.
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

# Usuario sin privilegios que ya incluye la imagen oficial de ASP.NET.
USER $APP_UID

ENTRYPOINT ["dotnet", "FisioMarca.Api.dll"]
