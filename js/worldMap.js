/**
 * World Map Visualization
 * 
 * Interactive map showing trade flows between countries using Leaflet.js
 */

export class WorldMap {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.options = options;
        this.map = null;
        this.markersLayer = null;
        this.flowsLayer = null;
        this.countryData = {};

        this.init();
    }

    init() {
        // Initialize Leaflet map
        this.map = L.map(this.containerId, {
            center: [20, 0],
            zoom: 2,
            minZoom: 1,
            maxZoom: 8,
            worldCopyJump: true,
            preferCanvas: true
        });

        // Add light tile layer (CARTO Positron)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(this.map);

        // Create layer groups
        this.flowsLayer = L.layerGroup().addTo(this.map);
        this.markersLayer = L.layerGroup().addTo(this.map);

        // Store tooltip reference
        this.tooltip = this.options.tooltip;
    }

    update(data) {
        // Clear existing layers
        this.markersLayer.clearLayers();
        this.flowsLayer.clearLayers();

        if (!data || data.length === 0) return;

        // Aggregate data by country
        const countryExports = {};
        const countryImports = {};
        const flows = [];

        data.forEach(trade => {
            const { reporter, reporterName, reporterLat, reporterLng,
                partner, partnerName, partnerLat, partnerLng,
                flow, value } = trade;

            if (flow === 'X') {
                // Export
                if (!countryExports[reporter]) {
                    countryExports[reporter] = {
                        code: reporter,
                        name: reporterName,
                        lat: reporterLat,
                        lng: reporterLng,
                        value: 0
                    };
                }
                countryExports[reporter].value += value || 0;

                // Track flow
                flows.push({
                    from: { code: reporter, name: reporterName, lat: reporterLat, lng: reporterLng },
                    to: { code: partner, name: partnerName, lat: partnerLat, lng: partnerLng },
                    value: value || 0
                });
            } else {
                // Import
                if (!countryImports[reporter]) {
                    countryImports[reporter] = {
                        code: reporter,
                        name: reporterName,
                        lat: reporterLat,
                        lng: reporterLng,
                        value: 0
                    };
                }
                countryImports[reporter].value += value || 0;
            }
        });

        // Draw flow lines (top flows only to avoid clutter)
        const topFlows = flows
            .sort((a, b) => b.value - a.value)
            .slice(0, 30);

        this.drawFlows(topFlows);

        // Draw country markers
        this.drawMarkers(countryExports, 'export');
        this.drawMarkers(countryImports, 'import');
    }

    drawMarkers(countries, type) {
        const maxValue = Math.max(...Object.values(countries).map(c => c.value), 1);
        const color = type === 'export' ? '#ff6b6b' : '#4ecdc4';

        Object.values(countries).forEach(country => {
            if (!country.lat || !country.lng) return;

            const radius = this.calculateRadius(country.value, maxValue);

            const marker = L.circleMarker([country.lat, country.lng], {
                radius,
                fillColor: color,
                fillOpacity: 0.7,
                color: color,
                weight: 2,
                opacity: 1
            });

            marker.on('mouseover', (e) => this.showTooltip(e, country, type));
            marker.on('mouseout', () => this.hideTooltip());
            marker.on('click', () => {
                if (this.options.onCountryClick) {
                    this.options.onCountryClick(country);
                }
            });

            this.markersLayer.addLayer(marker);
        });
    }

    drawFlows(flows) {
        const maxValue = Math.max(...flows.map(f => f.value), 1);

        flows.forEach(flow => {
            if (!flow.from.lat || !flow.to.lat) return;

            const weight = Math.max(1, Math.min(8, (flow.value / maxValue) * 8));
            const opacity = 0.3 + (flow.value / maxValue) * 0.4;

            // Create curved path using SVG
            const midLat = (flow.from.lat + flow.to.lat) / 2;
            const midLng = (flow.from.lng + flow.to.lng) / 2;

            // Add some curve offset
            const dx = flow.to.lng - flow.from.lng;
            const dy = flow.to.lat - flow.from.lat;
            const curveOffset = Math.sqrt(dx * dx + dy * dy) * 0.15;

            const controlLat = midLat + (dx > 0 ? curveOffset : -curveOffset);
            const controlLng = midLng;

            // Use polyline with intermediate point for curve effect
            const latlngs = [
                [flow.from.lat, flow.from.lng],
                [controlLat, controlLng],
                [flow.to.lat, flow.to.lng]
            ];

            const polyline = L.polyline(latlngs, {
                color: this.getGradientColor(flow.from.lat < flow.to.lat),
                weight,
                opacity,
                smoothFactor: 2,
                dashArray: '5, 10',
                className: 'flow-line'
            });

            polyline.on('mouseover', (e) => this.showFlowTooltip(e, flow));
            polyline.on('mouseout', () => this.hideTooltip());

            this.flowsLayer.addLayer(polyline);
        });
    }

    calculateRadius(value, maxValue) {
        const minRadius = 5;
        const maxRadius = 30;
        const normalized = value / maxValue;
        return minRadius + Math.sqrt(normalized) * (maxRadius - minRadius);
    }

    getGradientColor(direction) {
        // Simple color based on direction
        return direction ? '#ff6b6b' : '#4ecdc4';
    }

    showTooltip(event, country, type) {
        const tooltip = this.tooltip;
        if (!tooltip) return;

        const typeLabel = type === 'export' ? 'Total Exports' : 'Total Imports';
        const typeIcon = type === 'export' ? '📤' : '📥';

        tooltip.innerHTML = `
            <div class="tooltip-title">${country.name} (${country.code})</div>
            <div class="tooltip-row">
                <span>${typeIcon} ${typeLabel}:</span>
                <strong>${this.formatValue(country.value)}</strong>
            </div>
        `;

        this.positionTooltip(event.originalEvent);
        tooltip.classList.add('visible');
    }

    showFlowTooltip(event, flow) {
        const tooltip = this.tooltip;
        if (!tooltip) return;

        tooltip.innerHTML = `
            <div class="tooltip-title">Trade Flow</div>
            <div class="tooltip-row">
                <span>From:</span>
                <strong>${flow.from.name}</strong>
            </div>
            <div class="tooltip-row">
                <span>To:</span>
                <strong>${flow.to.name}</strong>
            </div>
            <div class="tooltip-row">
                <span>Value:</span>
                <strong>${this.formatValue(flow.value)}</strong>
            </div>
        `;

        this.positionTooltip(event.originalEvent);
        tooltip.classList.add('visible');
    }

    hideTooltip() {
        if (this.tooltip) {
            this.tooltip.classList.remove('visible');
        }
    }

    positionTooltip(event) {
        const tooltip = this.tooltip;
        const offset = 15;

        let x = event.clientX + offset;
        let y = event.clientY + offset;

        // Keep tooltip in viewport
        const rect = tooltip.getBoundingClientRect();
        if (x + rect.width > window.innerWidth) {
            x = event.clientX - rect.width - offset;
        }
        if (y + rect.height > window.innerHeight) {
            y = event.clientY - rect.height - offset;
        }

        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
    }

    formatValue(value) {
        if (value >= 1e9) {
            return `$${(value / 1e9).toFixed(2)}B`;
        } else if (value >= 1e6) {
            return `$${(value / 1e6).toFixed(2)}M`;
        } else if (value >= 1e3) {
            return `$${(value / 1e3).toFixed(2)}K`;
        }
        return `$${value.toFixed(0)}`;
    }

    destroy() {
        if (this.map) {
            this.map.remove();
        }
    }
}
