FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build
WORKDIR /src

COPY global.json ./
COPY Directory.Build.props ./
COPY Directory.Packages.props ./
COPY nuget.config ./
COPY src/main/Bootstrap/Bootstrap.csproj src/main/Bootstrap/
COPY src/main/Core/Core.csproj src/main/Core/
COPY src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj src/main/EntryPoint.WebApi/
COPY src/main/Infra.Persistence/Infra.Persistence.csproj src/main/Infra.Persistence/
RUN dotnet restore src/main/Bootstrap/Bootstrap.csproj -p:AuditPipeline=true

COPY src/main src/main
RUN dotnet publish src/main/Bootstrap/Bootstrap.csproj --configuration Release --no-restore --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS runtime
WORKDIR /app

ENV ASPNETCORE_HTTP_PORTS=8080

RUN addgroup -S -g 10001 codegen && adduser -S -D -H -u 10001 -G codegen codegen

COPY --from=build --chown=10001:10001 /app/publish/ /app/

USER 10001:10001

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget --quiet --spider http://localhost:8080/health-check/ready || exit 1

ENTRYPOINT ["dotnet", "Io.Github.Jtsato.Customerorderservice.Bootstrap.dll"]
