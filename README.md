# HydroSAR Monitor - Rainfall & Flood Risk Radar Platform

<img width="1477" height="1262" alt="image" src="https://github.com/user-attachments/assets/9c874afb-fc72-47f1-9378-b2724216f742" />


**Plataforma web interactiva que integra datos SAR y fuentes meteorológicas para monitoreo de precipitaciones e inundaciones**

## 🎯 Descripción del Proyecto

HydroSAR Monitor es una plataforma web interactiva que integra de manera gráfica datos de Radar de Apertura Sintética (SAR) y fuentes meteorológicas abiertas para mostrar en tiempo real la evolución de la humedad, lluvias e inundaciones.

La herramienta permite:

- **Visualizar en un mapa dinámico** las precipitaciones actuales y proyectadas en zonas urbanas y rurales
- **Consultar un histórico temporal** de humedad para entender patrones de acumulación de agua y riesgos asociados
- **Detectar en tiempo real inundaciones** o desbordes de ríos y generar hipótesis sobre posibles huaycos o movimientos de masa en regiones vulnerables
- **Proveer información accesible** tanto para ciudadanos que planifican sus viajes como para autoridades locales que gestionan emergencias

El proyecto se basa en un principio de **ciencia abierta y acceso libre**, para que cualquier persona pueda usarlo desde un navegador sin necesidad de conocimientos técnicos avanzados.

## 🚀 Características Principales

### Visualización Temporal con Animaciones Avanzadas
- **Gradiente por recencia**: Eventos recientes = alta opacidad, históricos = transparente
- **Timeline interactivo**: Slider de meses + chips clicleables por año
- **Animaciones mejoradas**: Aparición secuencial, pulsos dinámicos, efectos de ondas
- **Modo crítico**: Flash de alerta para eventos recientes o profundos
- **Dos modos**: "Gradient Mode" vs "Solo mes seleccionado"

### Búsqueda y Navegación
- **Búsqueda por dirección/lugar** usando Leaflet Control Geocoder
- **Filtrado por distrito** con selector dropdown
- **Navegación intuitiva** con controles NASA-style

### Infraestructura Crítica
- **Hospitales** (puntos rojos con iconografía médica)
- **Colegios** (puntos naranjas con iconografía educativa)
- **Carreteras principales** (líneas grises representando vías importantes)

### Panel de Análisis de Impacto
- **Conteo de eventos de inundación** detectados
- **Hospitales afectados**: Número de hospitales dentro de 200m de zonas inundadas
- **Colegios afectados**: Número de centros educativos en riesgo
- **Carreteras afectadas**: Vías que intersectan con áreas inundadas
- **Gráfico anual** interactivo con Chart.js
- **Análisis histórico** de distritos más afectados

## 📦 Estructura del Proyecto

```
/hydrosar-monitor
├── index.html              # Aplicación principal con diseño NASA-style
├── styles.css               # Estilos responsivos con paleta NASA
├── app.js                   # Lógica de visualización + sistema de animaciones
├── README.md                # Documentación actualizada
├── /assets
│   ├── logo.svg            # Logo HydroSAR Monitor
│   └── hero.jpg            # Imagen hero con visualización SAR
└── /data
    ├── floods_sample.geojson       # Datos demo de inundaciones
    ├── neighborhoods_sample.geojson # Distritos de muestra
    ├── infra_hospitals.geojson     # Hospitales (datos reales)
    ├── infra_schools.geojson       # Colegios (datos reales)
    ├── infra_roads.geojson         # Vías principales
    └── metadata.json               # Metadatos del proyecto
```

## 🛠️ Tecnologías Utilizadas

- **Leaflet.js**: Mapas interactivos con tiles OpenStreetMap
- **Leaflet Control Geocoder**: Búsqueda de ubicaciones global
- **Turf.js**: Análisis geoespacial y cálculos de intersección
- **Chart.js**: Gráficos estadísticos interactivos
- **CSS Animations**: Sistema avanzado de animaciones GPU-accelerated
- **Inter Font**: Tipografía NASA-style para interfaz profesional
- **Vanilla JavaScript**: Arquitectura modular y performante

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

### Características Implementadas

✅ **Carga del mapa** OpenStreetMap + geocoder funcional
✅ **Visualización temporal** con gradientes y animaciones avanzadas
✅ **Timeline interactivo** (slider + chips) responsivo
✅ **Filtros por distrito** con conteos dinámicos
✅ **Leyenda temporal** que refleja opacidades reales
✅ **Infraestructura crítica** visible con popups informativos
✅ **Conteo preciso** de hospitales y escuelas afectados
✅ **Gráfico estadístico** anual con Chart.js
✅ **Interfaz responsiva** con diseño NASA profesional
✅ **Animaciones controlables** con toggle de accesibilidad

## 💡 Casos de Uso

### Para Ciudadanos
- **Planificación de viajes**: Ver condiciones actuales de precipitaciones
- **Evaluación de riesgo residencial**: Entender histórico de inundaciones por zona
- **Preparación ante emergencias**: Identificar rutas de evacuación seguras

### Para Autoridades Locales
- **Gestión de emergencias**: Respuesta rápida basada en datos en tiempo real
- **Planificación urbana**: Desarrollo resiliente basado en patrones históricos
- **Priorización de infraestructura**: Obras de drenaje en zonas más afectadas

### Para Investigadores
- **Análisis climático**: Patrones de precipitación y cambio climático
- **Validación de modelos**: Comparación con datos SAR históricos
- **Estudios de vulnerabilidad**: Correlación infraestructura-riesgo

## 🔬 Valor Científico y Tecnológico

### Ventajas de Tecnología SAR
- **✅ Independiente del clima**: Penetra nubes y lluvia
- **✅ Operación 24/7**: Funciona día y noche sin limitaciones
- **✅ Detección precisa**: Identifica agua en áreas urbanas complejas
- **✅ Cobertura amplia**: Monitoreo de grandes extensiones territoriales

### Implementación Actual
- Visualización temporal innovadora con gradientes de opacidad
- Sistema de animaciones que mejora la comprensión de datos
- Interfaz NASA-style profesional y accesible
- Arquitectura modular preparada para escalabilidad

## 🛤️ Roadmap Futuro

### Integración de Datos en Tiempo Real
- **APIs meteorológicas**: Integración con servicios como OpenWeatherMap
- **Datos SAR operacionales**: Conexión con Copernicus/ESA (Sentinel-1)
- **Alertas automáticas**: Sistema de notificaciones push
- **Predicción**: Modelos de machine learning para pronósticos

### Mejoras de Funcionalidad
- **Análisis multi-temporal**: Comparación entre años/décadas
- **Exportación de datos**: PDF reports y datos GIS
- **API pública**: Endpoints para desarrolladores terceros
- **Apps móviles**: Versiones iOS/Android nativas

## 🎯 Principios de Ciencia Abierta

- **Acceso libre**: Sin barreras económicas o técnicas
- **Código abierto**: Disponible para modificación y mejora
- **Datos transparentes**: Fuentes claramente identificadas
- **Metodología documentada**: Procesos reproducibles
- **Interfaz inclusiva**: Accesible para usuarios no técnicos

## 📊 Métricas de Impacto

El sistema proporciona métricas cuantificables:
- **Número de eventos de inundación** detectados por período
- **Infraestructura crítica afectada** (hospitales, escuelas, vías)
- **Tendencias temporales** de incremento/disminución de riesgo
- **Áreas de mayor vulnerabilidad** para priorización de recursos

## 🤝 Contribuciones

El proyecto facilita contribuciones mediante:
- **Arquitectura modular** con separación clara de responsabilidades
- **Documentación exhaustiva** en código y README
- **Estándares web modernos** y mejores prácticas
- **Sistema de animaciones extensible** para nuevas visualizaciones

## 📄 Licencia

Desarrollado para NASA Space Apps Challenge 2025 bajo principios de ciencia abierta.
Disponible para uso educativo, investigativo y gubernamental.

---

**HydroSAR Monitor**: *Democratizando el acceso a información crítica sobre riesgos hídricos para construir comunidades más resilientes y preparadas.*
