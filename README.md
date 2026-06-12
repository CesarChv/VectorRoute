# VectorRoute

Aplicación web de generación de rutas geográficas con **dos modos de mapa** conmutables por configuración (`Map:Mode` en `appsettings.json`):

- **`world` (por defecto):** mundo real — tiles vectoriales de [OpenFreeMap](https://openfreemap.org) (OpenStreetMap) renderizados con MapLibre GL, rutas reales por carretera con OSRM y búsqueda de lugares con Nominatim. **Sin cuentas, sin API keys, sin costos.**
- **`procedural`:** API de mapas 100% propia — el servidor genera una ciudad determinista, expone su geometría y calcula rutas sobre el grafo de calles con Dijkstra. Funciona completamente offline.

- **Backend:** .NET 8 · Clean Architecture · Entity Framework Core (SQLite) · JWT · Swagger
- **Frontend:** React 18 + Vite · MapLibre GL (modo mundo) o mapa vectorial SVG propio (modo procedural) · componentes reutilizables

## Funcionalidades

- Mapa interactivo (clic para añadir puntos, arrastre, zoom con rueda).
- Origen, destino y múltiples paradas intermedias, reordenables.
- Hasta 3 rutas posibles por consulta (recomendada + alternativas), con **distancia, duración y coordenadas** de cada una.
- Entrada de coordenadas en decimal o GMS, y búsqueda de lugares por nombre (gazetteer).
- Autenticación JWT (registro/login). Con sesión iniciada, cada cálculo se guarda en el **historial** del usuario (consultar, recargar, eliminar).
- Exportación a GeoJSON.

## Estructura

```
VectorRoute/
├── design/                          # Prototipo original (referencia de UI y del motor)
├── backend/
│   ├── VectorRoute.sln
│   └── src/
│       ├── VectorRoute.Domain/          # Entidades y value objects (sin dependencias)
│       ├── VectorRoute.Application/     # Casos de uso, DTOs e interfaces (puertos)
│       ├── VectorRoute.Infrastructure/  # EF Core + motor de mapas + JWT (adaptadores)
│       └── VectorRoute.Api/             # Controladores REST, middleware, Program.cs
└── frontend/
    └── src/
        ├── api/            # Cliente HTTP con JWT y endpoints tipados
        ├── components/     # VectorMap, Sidebar, RouteList, WaypointList, AuthPanel…
        ├── context/        # AuthContext (sesión y token)
        └── lib/geo.js      # Proyección, GMS, suavizado de paths, GeoJSON
```

### Capas (Clean Architecture)

| Capa | Contenido | Depende de |
|---|---|---|
| Domain | `User`, `Place`, `RouteRequest`, `RouteWaypoint`, `RouteOption`, `GeoCoordinate` | nada |
| Application | casos de uso (`CalculateRoutes`, `RegisterUser`, `LoginUser`, `GetRouteHistory`, `SearchPlaces`, `GetMapData`…) e interfaces (`IRouteEngine`, `IPlaceSearch`, repositorios, `IJwtTokenGenerator`) | Domain |
| Infrastructure | `AppDbContext` (EF Core SQLite), repositorios, motores de rutas (`DijkstraRouteEngine` propio y `OsrmRouteEngine`), geocoders (`GazetteerPlaceSearch` y `NominatimPlaceSearch`), `JwtTokenGenerator`, `Pbkdf2PasswordHasher` | Application |
| Api | controladores REST, middleware de excepciones, configuración JWT/CORS/Swagger | Infrastructure |

Según `Map:Mode`, la inyección de dependencias enchufa `OsrmRouteEngine` + `NominatimPlaceSearch` (world) o `DijkstraRouteEngine` + `GazetteerPlaceSearch` (procedural). Casos de uso, controladores y persistencia no cambian.

### Servicios externos (modo world)

| Servicio | Uso | Cuenta/costo |
|---|---|---|
| OpenFreeMap (`tiles.openfreemap.org`) | tiles vectoriales del mapa | no requiere |
| OSRM demo (`router.project-osrm.org`) | cálculo de rutas reales | no requiere |
| Nominatim (`nominatim.openstreetmap.org`) | búsqueda de lugares (máx. ~1 req/s) | no requiere |

Son servicios comunitarios con políticas de uso justo, ideales para desarrollo y proyectos pequeños. Para producción con tráfico alto, auto-hospeda OSRM/tiles y cambia las URLs en `Routing:OsrmBaseUrl` y `Geocoding:NominatimBaseUrl` — sin tocar código.

### Motor de mapas propio

Puerto a C# del motor del prototipo (`design/mapdata.js`):

- Ciudad procedural determinista (semilla configurable en `Map:Seed`, por defecto `73219`): malla de calles con jitter, avenidas principales y diagonales, agua, parques y 15 lugares con nombre.
- Encuadre geográfico real (centro 40.4168, −3.7038) con proyección equirectangular compartida entre cliente y servidor.
- Rutas: Dijkstra por tramo con penalización de aristas ya usadas para generar alternativas; velocidad estimada `26 + 24 × fracción de vías rápidas` km/h.

## API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/config` | — | Modo de mapa y centro inicial para el cliente |
| POST | `/api/auth/register` | — | Crea cuenta y devuelve JWT |
| POST | `/api/auth/login` | — | Devuelve JWT |
| GET | `/api/map` | — | Geometría de la ciudad (nodos, calles, agua, parques, bounds) |
| GET | `/api/places?search=` | — | Búsqueda de lugares por nombre |
| POST | `/api/routes/calculate` | opcional | Calcula hasta N rutas; con JWT, guarda en historial |
| GET | `/api/routes` | JWT | Historial del usuario |
| GET | `/api/routes/{id}` | JWT | Detalle con geometría completa |
| DELETE | `/api/routes/{id}` | JWT | Elimina del historial |

Swagger disponible en desarrollo en `http://localhost:5210/swagger`.

## Ejecución

Requisitos: .NET SDK 8 y Node 18+.

```powershell
# Terminal 1 — API (crea la BD SQLite y siembra los lugares al arrancar)
cd backend
dotnet run --project src\VectorRoute.Api --urls http://localhost:5210

# Terminal 2 — Cliente (proxy /api -> localhost:5210)
cd frontend
npm install
npm run dev
```

Abrir `http://localhost:5173`.

> **Producción:** cambia `Jwt:SigningKey` (en `appsettings.json` solo hay una clave de desarrollo) por un secreto gestionado fuera del repositorio, y ajusta `Cors:Origins`.
