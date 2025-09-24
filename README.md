# Urban Flood Memory - Ciudades con cicatrices invisibles

![Urban Flood Memory Logo](assets/logo.svg)

**Un visor urbano SAR para monitoreo histórico de inundaciones urbanas**

## 🎯 Objetivo

Urban Flood Memory es una plataforma web que visualiza el histórico mensual de inundaciones detectadas con tecnología SAR (Radar de Apertura Sintética) en los últimos 10 años, superpuesto a infraestructura crítica. El sistema muestra la evolución temporal usando gradientes de opacidad: eventos recientes son más opacos, eventos históricos más transparentes.

## 🚀 Características Principales

### Visualización Temporal Avanzada
- **Gradiente por recencia**: Inundaciones recientes = alta opacidad, históricas = transparente
- **Timeline interactivo**: Slider de meses + chips por año
- **Dos modos**: "Todos con degradado" vs "Solo mes seleccionado"

### Análisis Espacial
- **Búsqueda por dirección/lugar** usando Leaflet Control Geocoder
- **Dibujo de AOI (Área de Interés)** con herramientas de rectángulo/polígono
- **Filtrado por barrio** con selector autocompletado
- **Análisis de intersección** usando Turf.js

### Infraestructura Crítica
- **Hospitales** (puntos rojos, alta prioridad)
- **Colegios** (puntos naranjas, media prioridad)
- **Carreteras principales** (líneas grises, media prioridad)

### Panel de Resultados
- Contador de eventos de inundación
- Infraestructura afectada en AOI/barrio seleccionado
- **Gráfico anual** con Chart.js
- **Top 5 barrios** más recurrentemente inundados

## 📦 Estructura del Proyecto

```
/urban-flood-memory
├── index.html              # Aplicación principal
├── styles.css               # Estilos responsivos profesionales
├── app.js                   # Lógica de visualización modular
├── README.md                # Documentación
├── /assets
│   ├── logo.svg            # Logo Urban Flood Memory
│   └── hero.jpg            # Imagen hero con visualización SAR
└── /data
    ├── floods_sample.geojson       # Datos demo de inundaciones (24 eventos)
    ├── neighborhoods_sample.geojson # Barrios de Lima (10 distritos)
    ├── infra_hospitals.geojson     # Hospitales (12 puntos)
    ├── infra_schools.geojson       # Colegios (12 puntos)
    ├── infra_roads.geojson         # Vías principales (10 líneas)
    └── metadata.json               # Metadatos del proyecto
```

## 🛠️ Tecnologías Utilizadas

- **Leaflet.js**: Mapas interactivos con tiles OpenStreetMap
- **Leaflet.draw**: Herramientas de dibujo AOI
- **Leaflet Control Geocoder**: Búsqueda de ubicaciones
- **Turf.js**: Análisis geoespacial y intersecciones
- **Chart.js**: Gráficos anuales de barras
- **Vanilla JavaScript**: Enfoque modular sin frameworks

## 🚀 Instalación y Uso

### Desarrollo Local

1. **Clona o descarga** el proyecto
2. **Sirve localmente** usando cualquier servidor HTTP:

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .

# PHP
php -S localhost:8000
```

3. **Abre en navegador**: `http://localhost:8000`

### Pruebas de Funcionalidad

✅ **Carga del mapa** OSM + geocoder + herramientas de dibujo
✅ **Visualización histórica** agrupada por mes con opacidad por recencia
✅ **Timeline funcional** (slider + chips de año) rápido y responsivo
✅ **Filtros AOI y barrio** actualizan conteos correctamente
✅ **Leyenda temporal** refleja opacidades reales del mapa
✅ **Infraestructura visible** y consultable con popups
✅ **Gráfico anual** claro con Chart.js
✅ **UI responsiva** con sidebar plegable en móvil
✅ **Demo de 90 segundos** incluida y optimizada para jurado

## 🎬 Demo Script (90 segundos)

La aplicación incluye un script de demostración automatizada:

1. **Búsqueda por dirección** → "Plaza de Armas" → centrar mapa
2. **Crear AOI** → Click "Usar esta ubicación" → genera buffer 500m
3. **Visualización temporal** → "Todos con degradado" → reciente vs antiguo
4. **Timeline interactivo** → Mover a evento significativo → mostrar evolución
5. **Análisis de impacto** → Conteo AOI + hospitales/colegios afectados
6. **Enfoque temporal** → "Solo mes seleccionado" para zoom específico
7. **Análisis por barrio** → "¿cuántas veces se inundó en 10 años?" + gráfico
8. **Impacto final** → Valor para planeamiento resiliente

**Ejecutar demo**: Botón "Demo (90s)" o `runDemoSequence()` en consola.

## 💡 Casos de Uso

### Para Ciudadanos
- **"¿Cuántas veces se inundó mi barrio en 10 años?"**
- Identificar patrones históricos antes de mudarse
- Entender riesgo de inundación por ubicación

### Para Autoridades Municipales
- **Priorización de obras de drenaje** basada en recurrencia histórica
- **Planeamiento urbano resiliente** con datos históricos SAR
- **Evaluación de infraestructura crítica** en zonas de riesgo

### Para Investigadores
- **Análisis de patrones temporales** de inundaciones urbanas
- **Correlación infraestructura-vulnerabilidad**
- **Validación de modelos hidrológicos**

## 🔬 Valor Científico y Tecnológico

### Ventajas de Tecnología SAR
- **✅ Independiente del clima**: Penetra nubes y lluvia
- **✅ Operación 24/7**: Funciona día y noche
- **✅ Detección precisa**: Identifica agua en áreas urbanas complejas
- **✅ Histórico confiable**: Datos consistentes a largo plazo

### Limitaciones Actuales (Demo)
- Datos simulados para propósitos de prototipo
- Profundidades estimadas algorítmicamente
- Cobertura geográfica limitada a Lima centro
- Requiere integración con fuentes SAR operacionales

## 🛤️ Roadmap Backend (Escalabilidad)

### APIs Sugeridas (PHP/MySQL)
```
POST /api/aoi/query           # Consulta espacial AOI → features
GET  /api/floods?month=YYYY-MM&bbox=...  # Consultas espacio-temporales
GET  /api/infra?type=hospital|school&bounds=...  # Infraestructura
GET  /api/neighborhoods?search=name  # Búsqueda y estadísticas
GET  /api/metadata            # Metadatos dinámicos y rangos disponibles
```

### Base de Datos (MySQL/PostGIS)
```sql
CREATE TABLE flood_events (
  id VARCHAR(50) PRIMARY KEY,
  month_key VARCHAR(7) NOT NULL,
  event_date DATE NOT NULL,
  source VARCHAR(100) NOT NULL,
  depth_m DECIMAL(4,2),
  geom GEOMETRY NOT NULL,
  INDEX idx_month_key (month_key),
  SPATIAL INDEX idx_geom (geom)
);
```

### Ingesta de Datos SAR
- **Automatización**: Descarga de Copernicus/ESA (Sentinel-1)
- **Procesamiento**: Algoritmos de detección de agua + estimación profundidad
- **Normalización**: Conversión a GeoJSON + inserción BD
- **Optimización**: Índices espaciales + particionado temporal

## 🏆 Criterios NASA Space Apps

### ✅ Comunicación Científica Clara
- Visualización intuitiva de datos SAR complejos
- Interfaz accesible para ciudadanos y autoridades
- Demostración del valor de observación terrestre

### ✅ Visualización Impresionante
- Gradiente temporal innovador (opacidad por recencia)
- Integración fluida mapa + timeline + análisis
- Estética profesional responsiva

### ✅ Potencial Operacional
- Listo para integración con datos SAR reales
- Arquitectura escalable documentada
- Casos de uso prácticos identificados

### ✅ Presentación Fluida
- Demo automatizada de 90 segundos
- Script optimizado para jurado
- Funcionalidad sin errores

## 🤝 Contribuciones

El proyecto está optimizado para facilitar contribuciones:

- **Código modular** con comentarios extensivos
- **Datos demo realistas** pero claramente simulados
- **Documentación completa** de escalabilidad
- **Estándares web** modernos y accesibles

## 📄 Licencia

Desarrollado para NASA Space Apps Challenge 2025 - Disponible para uso educativo y de investigación.

---

**Urban Flood Memory**: *Revelando las cicatrices invisibles que las inundaciones dejan en nuestras ciudades, para construir un futuro más resiliente.*