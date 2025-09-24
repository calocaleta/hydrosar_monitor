/**
 * Urban Flood Memory - SAR Flood Monitoring Platform
 *
 * A comprehensive web-based application for visualizing historical flood data
 * detected through SAR (Synthetic Aperture Radar) technology over the last 10 years.
 *
 * ROADMAP FOR BACKEND INTEGRATION:
 *
 * 1. Data Sources Replacement:
 *    - Replace floods_sample.geojson with real-time SAR data from:
 *      * Sentinel-1 via Copernicus Open Access Hub API
 *      * ALOS PALSAR via JAXA Earth Observation Research Center
 *    - Property mapping: ensure 'event_date', 'month_key', 'source', 'depth_m', 'id' fields
 *
 * 2. Backend API Endpoints (suggested PHP/MySQL):
 *    POST /api/aoi/query - AOI-based flood retrieval with spatial intersection
 *    GET /api/floods?month=YYYY-MM&bbox=... - Spatial-temporal queries
 *    GET /api/infra?type=hospital|school|road&bounds=... - Infrastructure queries
 *    GET /api/neighborhoods?search=name - Neighborhood search and stats
 *    GET /api/metadata - Dynamic metadata and available date ranges
 *
 * 3. Database Schema (MySQL/PostGIS):
 *    CREATE TABLE flood_events (
 *      id VARCHAR(50) PRIMARY KEY,
 *      month_key VARCHAR(7) NOT NULL,
 *      event_date DATE NOT NULL,
 *      source VARCHAR(100) NOT NULL,
 *      depth_m DECIMAL(4,2),
 *      geom GEOMETRY NOT NULL,
 *      INDEX idx_month_key (month_key),
 *      SPATIAL INDEX idx_geom (geom)
 *    );
 *
 *    CREATE TABLE infrastructure (
 *      id INT PRIMARY KEY AUTO_INCREMENT,
 *      name VARCHAR(200) NOT NULL,
 *      type ENUM('hospital','school','road') NOT NULL,
 *      geom GEOMETRY NOT NULL,
 *      SPATIAL INDEX idx_geom (geom)
 *    );
 *
 * 4. SAR Data Ingestion Process:
 *    - Automated download from satellite APIs
 *    - Preprocessing: water detection algorithms, noise reduction
 *    - Flood depth estimation using backscatter analysis
 *    - GeoJSON conversion and database insertion
 *
 * 5. Performance Optimizations:
 *    - Spatial indexing for fast AOI intersections
 *    - Temporal partitioning by month_key
 *    - Caching frequently accessed regions
 *    - Progressive loading for large datasets
 */

// Application State Management
const AppState = {
    // Map and layers
    map: null,
    floodLayers: {},
    infraLayers: {},
    neighborhoodLayer: null,
    drawControl: null,
    geocoder: null,

    // Data storage
    floodData: null,
    neighborhoodData: null,
    hospitalData: null,
    schoolData: null,
    roadData: null,
    metadata: null,

    // Temporal state
    months: [],
    currentMonthIndex: 0,
    showAllMonths: true,

    // AOI and filtering
    currentAOI: null,
    currentNeighborhood: null,
    filteredFeatures: null,
    highlightLayer: null,
    infrastructureHighlights: {
        hospitals: null,
        schools: null,
        roads: null
    },

    // Visual configuration
    floodColor: '#00bcd4',
    floodBorder: '#0097a7',
    maxFillOpacity: 0.85,
    minFillOpacity: 0.25,
    hospitalColor: '#e91e63',
    schoolColor: '#ff9800',
    roadColor: '#607d8b',

    // Chart
    chart: null
};

/**
 * Initialize the application
 */
async function initApp() {
    try {
        console.log('Starting Urban Flood Memory initialization...');

        // Check if required DOM elements exist
        if (!document.getElementById('map')) {
            throw new Error('Map container not found');
        }

        // Initialize map first
        console.log('Initializing map...');
        initMap();

        // Load all data in parallel
        console.log('Loading data...');
        await loadAllData();

        // Initialize components
        console.log('Initializing controls...');
        initControls();

        console.log('Initializing geocoder...');
        initGeocoder();

        console.log('Initializing draw controls...');
        initDraw();

        console.log('Initializing modals...');
        initModals();

        // Initial rendering
        console.log('Building months index...');
        buildMonthsIndex();

        console.log('Rendering all months...');
        renderAllMonths();

        console.log('Updating timeline...');
        updateTimeline();

        console.log('Rendering legend...');
        renderLegend();

        console.log('Updating neighborhood selector...');
        updateNeighborhoodSelector();

        console.log('Computing stats...');
        computeAndDisplayStats();

        console.log('Urban Flood Memory initialized successfully');
        showToast('Aplicación cargada exitosamente', 'success');

    } catch (error) {
        console.error('Error initializing app:', error);
        console.error('Stack trace:', error.stack);
        showToast('Error al cargar la aplicación: ' + error.message, 'error');

        // Show user-friendly error message
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = 'position:fixed;top:20px;left:20px;right:20px;background:#ff5722;color:white;padding:15px;border-radius:5px;z-index:9999;';
        errorDiv.innerHTML = `<h3>Error de Carga</h3><p>${error.message}</p><p><small>Revisa la consola del navegador (F12) para más detalles.</small></p>`;
        document.body.appendChild(errorDiv);
    }
}

/**
 * Initialize Leaflet map
 */
function initMap() {
    // Create map centered on Chosica, Peru
    AppState.map = L.map('map', {
        center: [-11.9444, -76.7097],
        zoom: 14,
        zoomControl: true,
        attributionControl: true
    });

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(AppState.map);

    console.log('Map initialized');
}

/**
 * Load all GeoJSON data files
 */
async function loadAllData() {
    try {
        const [floodResponse, neighborhoodResponse, hospitalResponse,
               schoolResponse, roadResponse, metadataResponse] = await Promise.all([
            fetch('data/floods_sample.geojson'),
            fetch('data/neighborhoods_sample.geojson'),
            fetch('data/infra_hospitals.geojson'),
            fetch('data/infra_schools.geojson'),
            fetch('data/infra_roads.geojson'),
            fetch('data/metadata.json')
        ]);

        if (!floodResponse.ok) throw new Error('Failed to load flood data');
        if (!neighborhoodResponse.ok) throw new Error('Failed to load neighborhood data');
        if (!hospitalResponse.ok) throw new Error('Failed to load hospital data');
        if (!schoolResponse.ok) throw new Error('Failed to load school data');
        if (!roadResponse.ok) throw new Error('Failed to load road data');
        if (!metadataResponse.ok) throw new Error('Failed to load metadata');

        AppState.floodData = await floodResponse.json();
        AppState.neighborhoodData = await neighborhoodResponse.json();
        AppState.hospitalData = await hospitalResponse.json();
        AppState.schoolData = await schoolResponse.json();
        AppState.roadData = await roadResponse.json();
        AppState.metadata = await metadataResponse.json();

        console.log('All data loaded successfully');
        console.log('Flood events:', AppState.floodData.features.length);
        console.log('Neighborhoods:', AppState.neighborhoodData.features.length);

    } catch (error) {
        console.error('Error loading data:', error);
        throw error;
    }
}

/**
 * Build ordered months index from flood data
 */
function buildMonthsIndex() {
    const monthSet = new Set();

    AppState.floodData.features.forEach(feature => {
        if (feature.properties.month_key) {
            monthSet.add(feature.properties.month_key);
        }
    });

    AppState.months = Array.from(monthSet).sort();
    AppState.currentMonthIndex = AppState.months.length - 1; // Start with most recent

    console.log('Months index built:', AppState.months);
}

/**
 * Calculate fill opacity based on temporal recency
 */
function getFillOpacityFor(monthKey) {
    const monthIndex = AppState.months.indexOf(monthKey);
    if (monthIndex === -1) return AppState.minFillOpacity;

    const totalMonths = AppState.months.length;
    if (totalMonths === 1) return AppState.maxFillOpacity;

    // Linear interpolation: recent = high opacity, old = low opacity
    const normalizedIndex = monthIndex / (totalMonths - 1);
    return AppState.minFillOpacity + (normalizedIndex * (AppState.maxFillOpacity - AppState.minFillOpacity));
}

/**
 * Create flood layer style function
 */
function getFloodStyle(feature) {
    const monthKey = feature.properties.month_key;
    const fillOpacity = getFillOpacityFor(monthKey);

    return {
        fillColor: AppState.floodColor,
        weight: 2,
        opacity: 0.8,
        color: AppState.floodBorder,
        fillOpacity: fillOpacity
    };
}

/**
 * Render all months with gradient opacity
 */
function renderAllMonths() {
    // Clear existing flood layers
    Object.values(AppState.floodLayers).forEach(layer => {
        AppState.map.removeLayer(layer);
    });
    AppState.floodLayers = {};

    // Group features by month
    const featuresByMonth = {};
    const activeFeatures = AppState.filteredFeatures || AppState.floodData.features;

    activeFeatures.forEach(feature => {
        const monthKey = feature.properties.month_key;
        if (!featuresByMonth[monthKey]) {
            featuresByMonth[monthKey] = [];
        }
        featuresByMonth[monthKey].push(feature);
    });

    // Create layer for each month
    Object.keys(featuresByMonth).forEach(monthKey => {
        const monthFeatures = featuresByMonth[monthKey];
        const layer = L.geoJSON(monthFeatures, {
            style: getFloodStyle,
            onEachFeature: bindFloodPopups
        });

        AppState.floodLayers[monthKey] = layer;
        layer.addTo(AppState.map);
    });

    // Render infrastructure
    renderInfrastructure();

    console.log('All months rendered with gradient opacity');
}

/**
 * Render single selected month
 */
function renderSingleMonth(monthKey) {
    // Clear existing flood layers
    Object.values(AppState.floodLayers).forEach(layer => {
        AppState.map.removeLayer(layer);
    });
    AppState.floodLayers = {};

    // Filter features for selected month
    const activeFeatures = AppState.filteredFeatures || AppState.floodData.features;
    const monthFeatures = activeFeatures.filter(feature =>
        feature.properties.month_key === monthKey
    );

    if (monthFeatures.length > 0) {
        const layer = L.geoJSON(monthFeatures, {
            style: feature => ({
                fillColor: AppState.floodColor,
                weight: 2,
                opacity: 0.8,
                color: AppState.floodBorder,
                fillOpacity: AppState.maxFillOpacity
            }),
            onEachFeature: bindFloodPopups
        });

        AppState.floodLayers[monthKey] = layer;
        layer.addTo(AppState.map);
    }

    // Render infrastructure
    renderInfrastructure();

    console.log('Single month rendered:', monthKey);
}

/**
 * Render infrastructure layers
 */
function renderInfrastructure() {
    // Clear existing infrastructure layers
    Object.values(AppState.infraLayers).forEach(layer => {
        AppState.map.removeLayer(layer);
    });
    AppState.infraLayers = {};

    // Hospital layer
    const hospitalLayer = L.geoJSON(AppState.hospitalData, {
        pointToLayer: (feature, latlng) => {
            return L.circleMarker(latlng, {
                radius: 6,
                fillColor: AppState.hospitalColor,
                color: '#ffffff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            });
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(`
                <div class="popup-content">
                    <h4>🏥 ${feature.properties.name}</h4>
                    <p><strong>Tipo:</strong> Hospital</p>
                    <p><strong>Prioridad:</strong> Alta vulnerabilidad</p>
                </div>
            `);
        }
    });
    AppState.infraLayers.hospitals = hospitalLayer;
    hospitalLayer.addTo(AppState.map);

    // School layer
    const schoolLayer = L.geoJSON(AppState.schoolData, {
        pointToLayer: (feature, latlng) => {
            return L.circleMarker(latlng, {
                radius: 5,
                fillColor: AppState.schoolColor,
                color: '#ffffff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            });
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(`
                <div class="popup-content">
                    <h4>🏫 ${feature.properties.name}</h4>
                    <p><strong>Tipo:</strong> Institución Educativa</p>
                    <p><strong>Prioridad:</strong> Media vulnerabilidad</p>
                </div>
            `);
        }
    });
    AppState.infraLayers.schools = schoolLayer;
    schoolLayer.addTo(AppState.map);

    // Road layer
    const roadLayer = L.geoJSON(AppState.roadData, {
        style: {
            color: AppState.roadColor,
            weight: 3,
            opacity: 0.7
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(`
                <div class="popup-content">
                    <h4>🛣️ ${feature.properties.name}</h4>
                    <p><strong>Tipo:</strong> Vía Principal</p>
                    <p><strong>Prioridad:</strong> Media vulnerabilidad</p>
                </div>
            `);
        }
    });
    AppState.infraLayers.roads = roadLayer;
    roadLayer.addTo(AppState.map);
}

/**
 * Bind popups to flood features
 */
function bindFloodPopups(feature, layer) {
    const props = feature.properties;
    const popup = `
        <div class="popup-content">
            <h4>💧 Evento de Inundación</h4>
            <p><strong>Fecha:</strong> ${new Date(props.event_date).toLocaleDateString('es-ES')}</p>
            <p><strong>Mes:</strong> ${props.month_key}</p>
            <p><strong>Fuente:</strong> ${props.source}</p>
            <p><strong>Profundidad:</strong> ${props.depth_m}m</p>
            <p><strong>ID:</strong> ${props.id}</p>
        </div>
    `;
    layer.bindPopup(popup);
}

/**
 * Initialize UI controls
 */
function initControls() {
    // Timeline mode toggle
    const timelineMode = document.getElementById('timelineMode');
    if (timelineMode) {
        timelineMode.addEventListener('change', (e) => {
            AppState.showAllMonths = e.target.checked;
            updateVisualization();
            renderLegend();

            const modeLabel = document.querySelector('.mode-label');
            if (modeLabel) {
                modeLabel.textContent = AppState.showAllMonths ? 'Todos con degradado' : 'Solo mes seleccionado';
            }
        });
    }

    // Month slider
    const monthSlider = document.getElementById('monthSlider');
    if (monthSlider) {
        monthSlider.addEventListener('input', (e) => {
            AppState.currentMonthIndex = parseInt(e.target.value);
            updateVisualization();
            updateTimeline();
            renderLegend();
        });
    }

    // Neighborhood selector
    const neighborhoodSelect = document.getElementById('neighborhoodSelect');
    if (neighborhoodSelect) {
        neighborhoodSelect.addEventListener('change', (e) => {
            if (e.target.value) {
                selectNeighborhood(e.target.value);
            } else {
                resetNeighborhood();
            }
        });
    }

    // Reset buttons with null checks
    const resetAllBtn = document.getElementById('resetAllBtn');
    if (resetAllBtn) {
        resetAllBtn.addEventListener('click', resetAll);
    }

    const useLocationBtn = document.getElementById('useLocationBtn');
    if (useLocationBtn) {
        useLocationBtn.addEventListener('click', useGeocoderLocation);
    }

    // Sidebar toggle for mobile
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', toggleSidebar);
    }

    // Infrastructure count click handlers - highlight affected infrastructure
    const floodCount = document.getElementById('floodCount');
    if (floodCount) {
        floodCount.addEventListener('click', highlightDetectedFloods);
    }

    const hospitalCount = document.getElementById('hospitalCount');
    if (hospitalCount) {
        hospitalCount.addEventListener('click', () => highlightAffectedInfrastructure('hospitals'));
    }

    const schoolCount = document.getElementById('schoolCount');
    if (schoolCount) {
        schoolCount.addEventListener('click', () => highlightAffectedInfrastructure('schools'));
    }

    const roadCount = document.getElementById('roadCount');
    if (roadCount) {
        roadCount.addEventListener('click', () => highlightAffectedInfrastructure('roads'));
    }

    console.log('Controls initialized');
}

/**
 * Initialize geocoder
 */
function initGeocoder() {
    try {
        const geocoderContainer = document.getElementById('geocoder-container');
        if (!geocoderContainer) {
            console.warn('Geocoder container not found, skipping geocoder initialization');
            return;
        }

        if (typeof L.Control.Geocoder === 'undefined') {
            console.warn('Leaflet Geocoder not loaded, skipping geocoder initialization');
            return;
        }

        const geocoder = L.Control.Geocoder.nominatim({
            defaultMarkGeocode: false
        });

        AppState.geocoder = L.control.geocoder({
            geocoder: geocoder,
            defaultMarkGeocode: false
        });

        // Add to custom container instead of map
        geocoderContainer.appendChild(AppState.geocoder.onAdd(AppState.map));

        // Handle geocoding results
        AppState.geocoder.on('markgeocode', function(e) {
            const result = e.geocode;
            AppState.map.setView(result.center, 15);

            // Store result for "Use this location" button
            AppState.geocoderResult = result;
            const useLocationBtn = document.getElementById('useLocationBtn');
            if (useLocationBtn) {
                useLocationBtn.style.display = 'block';
            }

            showToast(`Ubicación encontrada: ${result.name}`, 'success');
        });

        console.log('Geocoder initialized successfully');

    } catch (error) {
        console.error('Error initializing geocoder:', error);
        showToast('Error al inicializar el geocoder', 'warning');
    }
}

/**
 * Use geocoder result location to create AOI
 */
function useGeocoderLocation() {
    if (!AppState.geocoderResult) return;

    const center = AppState.geocoderResult.center;
    const radius = 500; // 500m buffer

    // Create circular AOI
    const bufferedPoint = turf.buffer(turf.point([center.lng, center.lat]), radius, {units: 'meters'});

    // Apply AOI
    applyAOIFilter(bufferedPoint.geometry);

    document.getElementById('useLocationBtn').style.display = 'none';
    showToast('AOI creada alrededor de la ubicación seleccionada', 'success');
}

/**
 * Initialize drawing controls
 */
function initDraw() {
    try {
        if (typeof L.Control.Draw === 'undefined') {
            console.warn('Leaflet Draw not loaded, skipping draw controls initialization');
            return;
        }

        const drawnItems = new L.FeatureGroup();
        AppState.map.addLayer(drawnItems);

        const drawControl = new L.Control.Draw({
            edit: {
                featureGroup: drawnItems
            },
            draw: {
                polygon: true,
                rectangle: true,
                circle: false,
                marker: false,
                polyline: false,
                circlemarker: false
            }
        });

        AppState.map.addControl(drawControl);
        AppState.drawControl = drawControl;

        // Handle draw events
        AppState.map.on(L.Draw.Event.CREATED, function(event) {
            const layer = event.layer;
            drawnItems.clearLayers();
            drawnItems.addLayer(layer);

            // Convert to GeoJSON and apply filter
            const geoJson = layer.toGeoJSON();
            applyAOIFilter(geoJson.geometry);
        });

        AppState.map.on(L.Draw.Event.EDITED, function(event) {
            const layers = event.layers;
            layers.eachLayer(function(layer) {
                const geoJson = layer.toGeoJSON();
                applyAOIFilter(geoJson.geometry);
            });
        });

        AppState.map.on(L.Draw.Event.DELETED, function(event) {
            resetAOI();
        });

        console.log('Draw controls initialized successfully');

    } catch (error) {
        console.error('Error initializing draw controls:', error);
        showToast('Error al inicializar controles de dibujo', 'warning');
    }
}

/**
 * Apply AOI filter using Turf.js
 */
function applyAOIFilter(aoiGeometry) {
    try {
        if (typeof turf === 'undefined') {
            console.error('Turf.js not loaded, cannot apply AOI filter');
            showToast('Error: Turf.js no disponible para análisis espacial', 'error');
            return;
        }

        if (!AppState.floodData || !AppState.floodData.features) {
            console.error('Flood data not available for filtering');
            showToast('Error: Datos de inundación no disponibles', 'error');
            return;
        }

        AppState.currentAOI = aoiGeometry;

        // Filter flood features that intersect with AOI
        AppState.filteredFeatures = AppState.floodData.features.filter(feature => {
            try {
                return turf.booleanIntersects(feature, aoiGeometry);
            } catch (e) {
                console.warn('Intersection check failed for feature:', feature.properties?.id || 'unknown');
                return false;
            }
        });

        // Update visualization
        updateVisualization();

        // Update stats
        computeAndDisplayStats();

        // Update AOI status
        updateAOIStatus(true);

        showToast(`AOI aplicada: ${AppState.filteredFeatures.length} eventos encontrados`, 'success');

    } catch (error) {
        console.error('Error applying AOI filter:', error);
        showToast('Error al aplicar filtro AOI', 'error');
    }
}

/**
 * Reset AOI filter
 */
function resetAOI() {
    AppState.currentAOI = null;
    AppState.filteredFeatures = null;

    // Clear drawn layers
    AppState.map.eachLayer(function(layer) {
        if (layer instanceof L.FeatureGroup && layer !== AppState.map) {
            layer.clearLayers();
        }
    });

    // Update visualization
    updateVisualization();

    // Update stats
    computeAndDisplayStats();

    // Update AOI status
    updateAOIStatus(false);

    showToast('AOI eliminada', 'info');
}

/**
 * Update AOI status display
 */
function updateAOIStatus(hasAOI) {
    const statusElement = document.getElementById('aoiStatus');
    const resetBtn = document.getElementById('resetAOIBtn');

    if (statusElement) {
        const statusText = statusElement.querySelector('.status-text');
        if (statusText) {
            if (hasAOI) {
                statusText.textContent = 'AOI activa - filtrando datos';
                statusText.classList.add('active');
            } else {
                statusText.textContent = 'Sin AOI definida';
                statusText.classList.remove('active');
            }
        }
    }

    if (resetBtn) {
        resetBtn.disabled = !hasAOI;
    }
}

/**
 * Select neighborhood for analysis
 */
function selectNeighborhood(neighborhoodName) {
    const neighborhood = AppState.neighborhoodData.features.find(
        feature => feature.properties.name === neighborhoodName
    );

    if (!neighborhood) return;

    AppState.currentNeighborhood = neighborhood;

    // Zoom to neighborhood
    const layer = L.geoJSON(neighborhood);
    AppState.map.fitBounds(layer.getBounds());

    // Highlight neighborhood
    if (AppState.neighborhoodLayer) {
        AppState.map.removeLayer(AppState.neighborhoodLayer);
    }

    AppState.neighborhoodLayer = L.geoJSON(neighborhood, {
        style: {
            fillColor: 'transparent',
            weight: 3,
            opacity: 1,
            color: '#ff6b6b',
            dashArray: '5, 5'
        }
    }).addTo(AppState.map);

    // Filter floods by neighborhood intersection
    AppState.filteredFeatures = AppState.floodData.features.filter(feature => {
        try {
            return turf.booleanIntersects(feature, neighborhood);
        } catch (e) {
            return false;
        }
    });

    // Update visualization and stats
    updateVisualization();
    computeAndDisplayStats();

    showToast(`Barrio seleccionado: ${neighborhoodName}`, 'success');
}

/**
 * Reset neighborhood selection
 */
function resetNeighborhood() {
    AppState.currentNeighborhood = null;

    if (AppState.neighborhoodLayer) {
        AppState.map.removeLayer(AppState.neighborhoodLayer);
        AppState.neighborhoodLayer = null;
    }

    // Only reset filtered features if no AOI is active
    if (!AppState.currentAOI) {
        AppState.filteredFeatures = null;
        updateVisualization();
        computeAndDisplayStats();
    }

    document.getElementById('neighborhoodSelect').value = '';
}

/**
 * Update visualization based on current mode
 */
function updateVisualization() {
    if (AppState.showAllMonths) {
        renderAllMonths();
    } else {
        const currentMonth = AppState.months[AppState.currentMonthIndex];
        renderSingleMonth(currentMonth);
    }
}

/**
 * Highlight detected floods in the current view
 */
function highlightDetectedFloods() {
    try {
        const floodCountElement = document.getElementById('floodCount');
        const activeFeatures = AppState.filteredFeatures || AppState.floodData.features;

        if (!activeFeatures || activeFeatures.length === 0) {
            showToast('No hay inundaciones para resaltar en la vista actual', 'info');
            return;
        }

        // Add highlighting class to counter
        floodCountElement.classList.add('highlighting');

        // Remove highlighting after animation
        setTimeout(() => {
            floodCountElement.classList.remove('highlighting');
        }, 4000);

        // Create highlighted flood layers
        highlightFloodLayers(activeFeatures);

        // Show notification
        showToast(`Resaltando ${activeFeatures.length} inundaciones detectadas en la zona`, 'success');

        console.log('Highlighting', activeFeatures.length, 'flood events');

    } catch (error) {
        console.error('Error highlighting floods:', error);
        showToast('Error al resaltar inundaciones', 'error');
    }
}

/**
 * Create highlighted flood layers with pulsing animation
 */
function highlightFloodLayers(features) {
    // Remove any existing highlight layers
    if (AppState.highlightLayer) {
        AppState.map.removeLayer(AppState.highlightLayer);
    }

    // Create new highlight layer with pulsing effect
    AppState.highlightLayer = L.geoJSON(features, {
        style: function(feature) {
            return {
                fillColor: '#ff6b6b',
                weight: 3,
                opacity: 1,
                color: '#ff3030',
                fillOpacity: 0.7,
                dashArray: '10, 5',
                className: 'flood-highlight-layer'
            };
        },
        onEachFeature: function(feature, layer) {
            const props = feature.properties;
            const popup = `
                <div class="popup-content highlight-popup">
                    <h4>🚨 Inundación Resaltada</h4>
                    <p><strong>Fecha:</strong> ${new Date(props.event_date).toLocaleDateString('es-ES')}</p>
                    <p><strong>Mes:</strong> ${props.month_key}</p>
                    <p><strong>Fuente:</strong> ${props.source}</p>
                    <p><strong>Profundidad:</strong> ${props.depth_m}m</p>
                    <p><strong>ID:</strong> ${props.id}</p>
                    <p><em>Click en el mapa para quitar resaltado</em></p>
                </div>
            `;
            layer.bindPopup(popup);

            // Add pulsing effect
            layer.on('add', function() {
                const element = layer.getElement ? layer.getElement() : null;
                if (element) {
                    element.style.animation = 'floodPulse 2s infinite';
                }
            });
        }
    }).addTo(AppState.map);

    // Auto-remove highlight after 10 seconds
    setTimeout(() => {
        clearFloodHighlight();
    }, 10000);

    // Add click handler to map to clear highlight
    const clearHighlightHandler = function() {
        clearFloodHighlight();
        AppState.map.off('click', clearHighlightHandler);
    };

    AppState.map.once('click', clearHighlightHandler);

    // Fit map to highlighted floods if there are many
    if (features.length > 3) {
        const bounds = AppState.highlightLayer.getBounds();
        AppState.map.fitBounds(bounds, { padding: [20, 20] });
    }
}

/**
 * Clear flood highlight layers
 */
function clearFloodHighlight() {
    if (AppState.highlightLayer) {
        AppState.map.removeLayer(AppState.highlightLayer);
        AppState.highlightLayer = null;
        showToast('Resaltado de inundaciones eliminado', 'info');
    }
}

/**
 * Highlight affected infrastructure in the current view
 */
function highlightAffectedInfrastructure(type) {
    try {
        const activeFeatures = AppState.filteredFeatures || AppState.floodData.features;

        if (!activeFeatures || activeFeatures.length === 0) {
            showToast('No hay inundaciones activas para determinar infraestructura afectada', 'info');
            return;
        }

        // Clear existing infrastructure highlights
        clearInfrastructureHighlights();

        // Get infrastructure data
        let infraData, countElementId, colorClass, infraName;
        switch(type) {
            case 'hospitals':
                infraData = AppState.hospitalData;
                countElementId = 'hospitalCount';
                colorClass = 'hospital';
                infraName = 'hospitales';
                break;
            case 'schools':
                infraData = AppState.schoolData;
                countElementId = 'schoolCount';
                colorClass = 'school';
                infraName = 'colegios';
                break;
            case 'roads':
                infraData = AppState.roadData;
                countElementId = 'roadCount';
                colorClass = 'road';
                infraName = 'carreteras';
                break;
            default:
                return;
        }

        // Find affected infrastructure (within 200m of floods)
        const affectedInfra = infraData.features.filter(infraFeature => {
            return activeFeatures.some(floodFeature => {
                try {
                    const distance = turf.distance(
                        turf.centroid(floodFeature),
                        infraFeature,
                        {units: 'meters'}
                    );
                    return distance <= 200;
                } catch (e) {
                    return false;
                }
            });
        });

        if (affectedInfra.length === 0) {
            showToast(`No hay ${infraName} afectados en la zona actual`, 'info');
            return;
        }

        // Add highlighting class to counter
        const countElement = document.getElementById(countElementId);
        countElement.classList.add('highlighting', colorClass);

        // Remove highlighting after animation
        setTimeout(() => {
            countElement.classList.remove('highlighting', colorClass);
        }, 4000);

        // Create infrastructure highlight layer
        highlightInfrastructureLayer(type, affectedInfra, colorClass);

        // Show notification
        showToast(`Resaltando ${affectedInfra.length} ${infraName} afectados`, 'success');

        console.log(`Highlighting ${affectedInfra.length} affected ${type}`);

    } catch (error) {
        console.error(`Error highlighting ${type}:`, error);
        showToast(`Error al resaltar ${type}`, 'error');
    }
}

/**
 * Create highlighted infrastructure layers
 */
function highlightInfrastructureLayer(type, infraFeatures, colorClass) {
    // Get colors based on type
    let highlightColor, strokeColor;
    switch(type) {
        case 'hospitals':
            highlightColor = '#e91e63';
            strokeColor = '#ad1457';
            break;
        case 'schools':
            highlightColor = '#ff9800';
            strokeColor = '#f57c00';
            break;
        case 'roads':
            highlightColor = '#607d8b';
            strokeColor = '#455a64';
            break;
    }

    let layer;

    if (type === 'roads') {
        // Roads are lines
        layer = L.geoJSON(infraFeatures, {
            style: {
                color: highlightColor,
                weight: 8,
                opacity: 1,
                dashArray: '15, 5',
                className: `infrastructure-highlight-${colorClass}`
            },
            onEachFeature: function(feature, layer) {
                const popup = `
                    <div class="popup-content highlight-popup">
                        <h4>🚨 ${getInfraIcon(type)} ${feature.properties.name}</h4>
                        <p><strong>Tipo:</strong> Carretera afectada</p>
                        <p><strong>Estado:</strong> En zona de riesgo por inundación</p>
                        <p><em>Click en el mapa para quitar resaltado</em></p>
                    </div>
                `;
                layer.bindPopup(popup);
            }
        });
    } else {
        // Hospitals and schools are points
        layer = L.geoJSON(infraFeatures, {
            pointToLayer: (feature, latlng) => {
                return L.circleMarker(latlng, {
                    radius: 12,
                    fillColor: highlightColor,
                    color: strokeColor,
                    weight: 4,
                    opacity: 1,
                    fillOpacity: 0.9,
                    className: `infrastructure-highlight-${colorClass}`
                });
            },
            onEachFeature: function(feature, layer) {
                const popup = `
                    <div class="popup-content highlight-popup">
                        <h4>🚨 ${getInfraIcon(type)} ${feature.properties.name}</h4>
                        <p><strong>Tipo:</strong> ${type === 'hospitals' ? 'Centro de salud' : 'Institución educativa'} afectado</p>
                        <p><strong>Estado:</strong> En zona de riesgo por inundación</p>
                        <p><strong>Prioridad:</strong> ${type === 'hospitals' ? 'Alta' : 'Media'} vulnerabilidad</p>
                        <p><em>Click en el mapa para quitar resaltado</em></p>
                    </div>
                `;
                layer.bindPopup(popup);
            }
        });
    }

    layer.addTo(AppState.map);
    AppState.infrastructureHighlights[type] = layer;

    // Auto-remove highlight after 10 seconds
    setTimeout(() => {
        clearInfrastructureHighlights(type);
    }, 10000);

    // Add click handler to map to clear highlight
    const clearHighlightHandler = function() {
        clearInfrastructureHighlights();
        AppState.map.off('click', clearHighlightHandler);
    };

    AppState.map.once('click', clearHighlightHandler);

    // Fit map to infrastructure if there are many
    if (infraFeatures.length > 3) {
        const bounds = layer.getBounds();
        AppState.map.fitBounds(bounds, { padding: [20, 20] });
    }
}

/**
 * Get infrastructure icon for popup
 */
function getInfraIcon(type) {
    switch(type) {
        case 'hospitals': return '🏥';
        case 'schools': return '🏫';
        case 'roads': return '🛣️';
        default: return '📍';
    }
}

/**
 * Clear infrastructure highlight layers
 */
function clearInfrastructureHighlights(specificType = null) {
    if (specificType) {
        if (AppState.infrastructureHighlights[specificType]) {
            AppState.map.removeLayer(AppState.infrastructureHighlights[specificType]);
            AppState.infrastructureHighlights[specificType] = null;
        }
    } else {
        // Clear all infrastructure highlights
        Object.keys(AppState.infrastructureHighlights).forEach(type => {
            if (AppState.infrastructureHighlights[type]) {
                AppState.map.removeLayer(AppState.infrastructureHighlights[type]);
                AppState.infrastructureHighlights[type] = null;
            }
        });
        showToast('Resaltado de infraestructura eliminado', 'info');
    }
}

/**
 * Update timeline controls
 */
function updateTimeline() {
    const slider = document.getElementById('monthSlider');
    const currentMonthLabel = document.getElementById('currentMonthLabel');

    slider.max = AppState.months.length - 1;
    slider.value = AppState.currentMonthIndex;

    if (AppState.months.length > 0) {
        currentMonthLabel.textContent = AppState.months[AppState.currentMonthIndex];
    }

    // Update year chips
    updateYearChips();
}

/**
 * Update year chips
 */
function updateYearChips() {
    const yearChipsContainer = document.getElementById('yearChips');
    const years = [...new Set(AppState.months.map(month => month.split('-')[0]))].sort();

    yearChipsContainer.innerHTML = '';

    years.forEach(year => {
        const chip = document.createElement('button');
        chip.className = 'year-chip';
        chip.textContent = year;

        // Check if current month belongs to this year
        const currentMonth = AppState.months[AppState.currentMonthIndex];
        if (currentMonth && currentMonth.startsWith(year)) {
            chip.classList.add('active');
        }

        chip.addEventListener('click', () => {
            // Find first month of this year
            const yearMonths = AppState.months.filter(month => month.startsWith(year));
            if (yearMonths.length > 0) {
                AppState.currentMonthIndex = AppState.months.indexOf(yearMonths[0]);
                updateVisualization();
                updateTimeline();
                renderLegend();
            }
        });

        yearChipsContainer.appendChild(chip);
    });
}

/**
 * Render temporal legend
 */
function renderLegend() {
    const legendItems = document.getElementById('legendItems');
    legendItems.innerHTML = '';

    if (AppState.showAllMonths) {
        // Show gradient legend
        const sampleMonths = AppState.months.filter((_, index) => index % Math.ceil(AppState.months.length / 5) === 0);

        sampleMonths.forEach(monthKey => {
            const item = document.createElement('div');
            item.className = 'legend-item';

            const swatch = document.createElement('div');
            swatch.className = 'legend-swatch';
            swatch.style.opacity = getFillOpacityFor(monthKey);

            const label = document.createElement('span');
            label.className = 'legend-label';
            label.textContent = monthKey;

            item.appendChild(swatch);
            item.appendChild(label);
            legendItems.appendChild(item);
        });
    } else {
        // Show single month legend
        const currentMonth = AppState.months[AppState.currentMonthIndex];
        const item = document.createElement('div');
        item.className = 'legend-item';

        const swatch = document.createElement('div');
        swatch.className = 'legend-swatch';
        swatch.style.opacity = AppState.maxFillOpacity;

        const label = document.createElement('span');
        label.className = 'legend-label current';
        label.textContent = `${currentMonth} (actual)`;

        item.appendChild(swatch);
        item.appendChild(label);
        legendItems.appendChild(item);
    }
}

/**
 * Update neighborhood selector options
 */
function updateNeighborhoodSelector() {
    const select = document.getElementById('neighborhoodSelect');

    AppState.neighborhoodData.features.forEach(feature => {
        const option = document.createElement('option');
        option.value = feature.properties.name;
        option.textContent = feature.properties.name;
        select.appendChild(option);
    });
}

/**
 * Compute and display statistics
 */
function computeAndDisplayStats() {
    const activeFeatures = AppState.filteredFeatures || AppState.floodData.features;

    // Count flood events
    document.getElementById('floodCount').textContent = activeFeatures.length;

    // Count affected infrastructure
    if (AppState.currentAOI || AppState.currentNeighborhood) {
        const aoiGeometry = AppState.currentAOI || AppState.currentNeighborhood.geometry;

        // Count hospitals within 200m of flood areas
        let hospitalCount = 0;
        AppState.hospitalData.features.forEach(hospital => {
            const isAffected = activeFeatures.some(flood => {
                try {
                    const distance = turf.distance(
                        turf.centroid(flood),
                        hospital,
                        {units: 'meters'}
                    );
                    return distance <= 200;
                } catch (e) {
                    return false;
                }
            });
            if (isAffected) hospitalCount++;
        });

        // Count schools within 200m of flood areas
        let schoolCount = 0;
        AppState.schoolData.features.forEach(school => {
            const isAffected = activeFeatures.some(flood => {
                try {
                    const distance = turf.distance(
                        turf.centroid(flood),
                        school,
                        {units: 'meters'}
                    );
                    return distance <= 200;
                } catch (e) {
                    return false;
                }
            });
            if (isAffected) schoolCount++;
        });

        // Count roads that intersect flood areas
        let roadCount = 0;
        AppState.roadData.features.forEach(road => {
            const isAffected = activeFeatures.some(flood => {
                try {
                    return turf.booleanIntersects(flood, road);
                } catch (e) {
                    return false;
                }
            });
            if (isAffected) roadCount++;
        });

        document.getElementById('hospitalCount').textContent = hospitalCount;
        document.getElementById('schoolCount').textContent = schoolCount;
        document.getElementById('roadCount').textContent = roadCount;

    } else {
        document.getElementById('hospitalCount').textContent = '0';
        document.getElementById('schoolCount').textContent = '0';
        document.getElementById('roadCount').textContent = '0';
    }

    // Update yearly chart
    updateYearlyChart(activeFeatures);

    // Update top neighborhoods
    updateTopNeighborhoods();
}

/**
 * Update yearly chart
 */
function updateYearlyChart(features) {
    try {
        const chartElement = document.getElementById('yearlyChart');
        if (!chartElement) {
            console.warn('Chart element not found, skipping chart update');
            return;
        }

        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded, skipping chart update');
            return;
        }

        const ctx = chartElement.getContext('2d');

        // Group by year
        const yearCounts = {};
        features.forEach(feature => {
            if (feature.properties && feature.properties.month_key) {
                const year = feature.properties.month_key.split('-')[0];
                yearCounts[year] = (yearCounts[year] || 0) + 1;
            }
        });

        const years = Object.keys(yearCounts).sort();
        const counts = years.map(year => yearCounts[year]);

        // Destroy existing chart
        if (AppState.chart) {
            AppState.chart.destroy();
        }

        // Create new chart
        AppState.chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: years,
            datasets: [{
                label: 'Inundaciones por año',
                data: counts,
                backgroundColor: AppState.floodColor + '80',
                borderColor: AppState.floodBorder,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    } catch (error) {
        console.error('Error updating yearly chart:', error);
        showToast('Error al actualizar gráfico anual', 'warning');
    }
}

/**
 * Update top neighborhoods list
 */
function updateTopNeighborhoods() {
    const neighborhoodCounts = {};

    // Count floods per neighborhood
    AppState.neighborhoodData.features.forEach(neighborhood => {
        const name = neighborhood.properties.name;
        const floodCount = AppState.floodData.features.filter(flood => {
            try {
                return turf.booleanIntersects(flood, neighborhood);
            } catch (e) {
                return false;
            }
        }).length;

        if (floodCount > 0) {
            neighborhoodCounts[name] = floodCount;
        }
    });

    // Sort and get top 5
    const topNeighborhoods = Object.entries(neighborhoodCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    // Update list
    const topList = document.getElementById('topList');
    topList.innerHTML = '';

    topNeighborhoods.forEach(([name, count]) => {
        const li = document.createElement('li');
        li.textContent = `${name}: ${count} eventos`;
        topList.appendChild(li);
    });
}

/**
 * Reset all filters and selections
 */
function resetAll() {
    resetAOI();
    resetNeighborhood();

    // Clear any highlights
    clearFloodHighlight();
    clearInfrastructureHighlights();

    // Reset timeline to show all months
    AppState.showAllMonths = true;
    document.getElementById('timelineMode').checked = true;
    document.querySelector('.mode-label').textContent = 'Todos con degradado';

    // Reset to most recent month
    AppState.currentMonthIndex = AppState.months.length - 1;

    updateVisualization();
    updateTimeline();
    renderLegend();

    // Reset geocoder result
    AppState.geocoderResult = null;
    document.getElementById('useLocationBtn').style.display = 'none';

    showToast('Todo resetado', 'info');
}

/**
 * Toggle sidebar for mobile
 */
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('open');
}

/**
 * Initialize modals
 */
function initModals() {
    // Demo modal
    const demoBtn = document.getElementById('demoBtn');
    const demoModal = document.getElementById('demoModal');
    const demoClose = document.getElementById('demoModalClose');

    if (demoBtn && demoModal && demoClose) {
        demoBtn.addEventListener('click', () => {
            demoModal.classList.add('show');
        });

        demoClose.addEventListener('click', () => {
            demoModal.classList.remove('show');
        });

        // Close modal when clicking outside
        demoModal.addEventListener('click', (e) => {
            if (e.target === demoModal) {
                demoModal.classList.remove('show');
            }
        });
    }

    // About modal (you can add this functionality later)
    const aboutModal = document.getElementById('aboutModal');
    const aboutClose = document.getElementById('aboutModalClose');

    if (aboutClose && aboutModal) {
        aboutClose.addEventListener('click', () => {
            aboutModal.classList.remove('show');
        });

        aboutModal.addEventListener('click', (e) => {
            if (e.target === aboutModal) {
                aboutModal.classList.remove('show');
            }
        });
    }

    console.log('Modals initialized');
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    console.log(`Toast ${type}: ${message}`);

    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        console.warn('Toast container not found, creating temporary notification');

        // Create temporary notification if container doesn't exist
        const tempToast = document.createElement('div');
        tempToast.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 9999;
            padding: 12px 20px; border-radius: 5px; color: white; font-size: 14px;
            background: ${type === 'error' ? '#ff5722' : type === 'success' ? '#4caf50' : '#2196f3'};
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        `;
        tempToast.textContent = message;
        document.body.appendChild(tempToast);

        setTimeout(() => {
            if (tempToast.parentNode) {
                tempToast.parentNode.removeChild(tempToast);
            }
        }, 4000);
        return;
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    toastContainer.appendChild(toast);

    // Auto remove after 4 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 4000);
}

/**
 * Demo sequence for 90-second presentation
 */
async function runDemoSequence() {
    showToast('Iniciando demostración de 90 segundos...', 'info');

    try {
        // 1. Search for "Plaza de Chosica"
        showToast('1. Buscando Plaza de Chosica...', 'info');
        await sleep(2000);

        // Simulate geocoder search
        AppState.map.setView([-11.9444, -76.7097], 15);
        AppState.geocoderResult = {
            center: { lat: -11.9444, lng: -76.7097 },
            name: 'Plaza de Chosica'
        };
        document.getElementById('useLocationBtn').style.display = 'block';

        await sleep(3000);

        // 2. Create AOI
        showToast('2. Creando área de interés...', 'info');
        useGeocoderLocation();
        await sleep(3000);

        // 3. Enable "All months with gradient"
        showToast('3. Activando visualización temporal...', 'info');
        document.getElementById('timelineMode').checked = true;
        AppState.showAllMonths = true;
        updateVisualization();
        renderLegend();
        await sleep(3000);

        // 4. Move slider to significant event
        showToast('4. Navegando a evento significativo...', 'info');
        AppState.currentMonthIndex = Math.floor(AppState.months.length * 0.7);
        updateTimeline();
        updateVisualization();
        await sleep(3000);

        // 5. Show impact analysis
        showToast('5. Analizando impacto en infraestructura...', 'info');
        computeAndDisplayStats();
        await sleep(3000);

        // 6. Switch to single month mode
        showToast('6. Cambiando a vista de mes único...', 'info');
        document.getElementById('timelineMode').checked = false;
        AppState.showAllMonths = false;
        updateVisualization();
        renderLegend();
        await sleep(3000);

        // 7. Select neighborhood
        showToast('7. Seleccionando barrio para análisis...', 'info');
        const neighborhoodSelect = document.getElementById('neighborhoodSelect');
        neighborhoodSelect.value = 'Centro de Chosica';
        selectNeighborhood('Centro de Chosica');
        await sleep(3000);

        // 8. Highlight detected floods interactively
        showToast('8. Resaltando inundaciones detectadas (click en contador)...', 'info');
        highlightDetectedFloods();
        await sleep(4000);

        // 9. Final impact message
        showToast('Demo completa: Urban Flood Memory - Memoria histórica para ciudades resilientes', 'success');

    } catch (error) {
        console.error('Demo sequence error:', error);
        showToast('Error en la demostración', 'error');
    }
}

/**
 * Utility function for demo delays
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, starting Urban Flood Memory initialization...');
    initApp();
});

// Expose demo function globally for easy access
window.runDemoSequence = runDemoSequence;

// Log that script loaded
console.log('Urban Flood Memory script loaded successfully');