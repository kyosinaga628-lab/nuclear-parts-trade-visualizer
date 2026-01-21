/**
 * Nuclear Parts Trade Visualizer - Main Application
 * 
 * This module handles data loading, state management, and coordinates
 * all visualization components.
 */

import { WorldMap } from './worldMap.js';
import { SankeyDiagram } from './sankey.js';
import { TimelineController } from './timeline.js';
import { Charts } from './charts.js';

class NuclearTradeApp {
    constructor() {
        this.data = null;
        this.currentYear = 2024;
        this.flowFilter = 'all';
        this.commodityFilter = 'all';  // HS Code filter
        this.isPlaying = false;
        this.playbackSpeed = 1;

        // Component instances
        this.worldMap = null;
        this.sankey = null;
        this.timeline = null;
        this.charts = null;

        this.init();
    }

    async init() {
        try {
            await this.loadData();
            this.initComponents();
            this.bindEvents();
            this.updateAll();
            this.hideLoading();
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showError(error.message);
        }
    }

    async loadData() {
        try {
            const response = await fetch('data/nuclear_trade.json');
            if (!response.ok) {
                throw new Error('Data file not found');
            }
            this.data = await response.json();

            // Update data source display
            document.getElementById('dataSource').textContent =
                this.data.metadata?.source || 'Unknown';

            // Set year range from data
            if (this.data.metadata?.years) {
                const years = this.data.metadata.years;
                this.minYear = Math.min(...years);
                this.maxYear = Math.max(...years);
                this.currentYear = this.maxYear;
            }

        } catch (error) {
            console.warn('Could not load data file, generating sample data...');
            this.data = this.generateSampleData();
            document.getElementById('dataSource').textContent = 'Sample Data';
        }
    }

    generateSampleData() {
        // Generate sample data for demo if fetch fails
        const years = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
        this.minYear = 2015;
        this.maxYear = 2024;

        const countries = [
            { code: 'USA', name: 'United States', lat: 39.8, lng: -98.5 },
            { code: 'FRA', name: 'France', lat: 46.6, lng: 2.3 },
            { code: 'RUS', name: 'Russia', lat: 55.8, lng: 37.6 },
            { code: 'CHN', name: 'China', lat: 35.0, lng: 103.0 },
            { code: 'JPN', name: 'Japan', lat: 36.0, lng: 138.0 },
            { code: 'KOR', name: 'South Korea', lat: 36.5, lng: 127.8 },
            { code: 'DEU', name: 'Germany', lat: 51.0, lng: 10.5 },
            { code: 'GBR', name: 'United Kingdom', lat: 54.0, lng: -2.0 },
            { code: 'CAN', name: 'Canada', lat: 56.0, lng: -106.0 },
            { code: 'IND', name: 'India', lat: 22.0, lng: 78.0 }
        ];

        const commodities = [
            { code: '840110', name: 'Nuclear reactors' },
            { code: '840120', name: 'Isotopic separation machinery' },
            { code: '840130', name: 'Fuel elements (non-irradiated)' },
            { code: '840140', name: 'Parts of nuclear reactors' }
        ];

        const trades = [];
        const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

        for (const year of years) {
            const yearFactor = 1 + (year - 2015) * 0.03;

            for (const exporter of countries.slice(0, 5)) {
                for (const importer of countries.slice(5)) {
                    for (const commodity of commodities) {
                        const value = random(10000000, 500000000) * yearFactor;

                        trades.push({
                            year,
                            reporter: exporter.code,
                            reporterName: exporter.name,
                            reporterLat: exporter.lat,
                            reporterLng: exporter.lng,
                            partner: importer.code,
                            partnerName: importer.name,
                            partnerLat: importer.lat,
                            partnerLng: importer.lng,
                            flow: 'X',
                            flowName: 'Export',
                            commodity: commodity.code,
                            commodityName: commodity.name,
                            value
                        });

                        trades.push({
                            year,
                            reporter: importer.code,
                            reporterName: importer.name,
                            reporterLat: importer.lat,
                            reporterLng: importer.lng,
                            partner: exporter.code,
                            partnerName: exporter.name,
                            partnerLat: exporter.lat,
                            partnerLng: exporter.lng,
                            flow: 'M',
                            flowName: 'Import',
                            commodity: commodity.code,
                            commodityName: commodity.name,
                            value: value * 1.05
                        });
                    }
                }
            }
        }

        return {
            metadata: {
                source: 'Generated Sample',
                years
            },
            trades
        };
    }

    initComponents() {
        // Initialize World Map
        this.worldMap = new WorldMap('worldMap', {
            onCountryClick: (country) => this.onCountrySelect(country),
            tooltip: document.getElementById('tooltip')
        });

        // Initialize Sankey Diagram
        this.sankey = new SankeyDiagram('sankeyDiagram', {
            tooltip: document.getElementById('tooltip')
        });

        // Initialize Charts
        this.charts = new Charts({
            exportersContainer: 'topExportersChart',
            importersContainer: 'topImportersChart',
            commodityContainer: 'commodityChart',
            trendContainer: 'trendChart',
            tooltip: document.getElementById('tooltip')
        });

        // Initialize Timeline
        this.timeline = new TimelineController({
            slider: document.getElementById('yearSlider'),
            labelsContainer: document.getElementById('timelineLabels'),
            minYear: this.minYear,
            maxYear: this.maxYear,
            onYearChange: (year) => this.setYear(year)
        });
    }

    bindEvents() {
        // Playback controls
        document.getElementById('playPause').addEventListener('click', () => this.togglePlay());
        document.getElementById('prevYear').addEventListener('click', () => this.prevYear());
        document.getElementById('nextYear').addEventListener('click', () => this.nextYear());

        // Speed control
        document.getElementById('playbackSpeed').addEventListener('input', (e) => {
            this.playbackSpeed = parseFloat(e.target.value);
            document.getElementById('speedValue').textContent = `${this.playbackSpeed}x`;
        });

        // Map flow filter
        document.getElementById('mapFlowFilter').addEventListener('change', (e) => {
            this.flowFilter = e.target.value;
            this.updateMap();
        });

        // Sankey mode
        document.getElementById('sankeyMode').addEventListener('change', (e) => {
            this.sankey.setMode(e.target.value);
            this.updateSankey();
        });

        // HS Code filter chips
        const hsCodeFilter = document.getElementById('hsCodeFilter');
        if (hsCodeFilter) {
            hsCodeFilter.addEventListener('click', (e) => {
                const chip = e.target.closest('.filter-chip');
                if (chip) {
                    // Remove active from all chips
                    hsCodeFilter.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                    // Add active to clicked chip
                    chip.classList.add('active');
                    // Update filter
                    this.commodityFilter = chip.dataset.code;
                    this.updateAll();
                }
            });
        }
    }

    setYear(year) {
        this.currentYear = year;
        document.getElementById('selectedYear').textContent = year;
        this.updateAll();
    }

    togglePlay() {
        this.isPlaying = !this.isPlaying;

        const playIcon = document.getElementById('playIcon');
        const pauseIcon = document.getElementById('pauseIcon');

        if (this.isPlaying) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
            this.startPlayback();
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
            this.stopPlayback();
        }
    }

    startPlayback() {
        this.playInterval = setInterval(() => {
            if (this.currentYear >= this.maxYear) {
                this.currentYear = this.minYear;
            } else {
                this.currentYear++;
            }
            this.timeline.setYear(this.currentYear);
            this.setYear(this.currentYear);
        }, 2000 / this.playbackSpeed);
    }

    stopPlayback() {
        if (this.playInterval) {
            clearInterval(this.playInterval);
            this.playInterval = null;
        }
    }

    prevYear() {
        if (this.currentYear > this.minYear) {
            this.currentYear--;
            this.timeline.setYear(this.currentYear);
            this.setYear(this.currentYear);
        }
    }

    nextYear() {
        if (this.currentYear < this.maxYear) {
            this.currentYear++;
            this.timeline.setYear(this.currentYear);
            this.setYear(this.currentYear);
        }
    }

    getFilteredData() {
        let filtered = this.data.trades.filter(t => t.year === this.currentYear);

        if (this.flowFilter !== 'all') {
            filtered = filtered.filter(t => t.flow === this.flowFilter);
        }

        if (this.commodityFilter !== 'all') {
            filtered = filtered.filter(t => t.commodity === this.commodityFilter);
        }

        return filtered;
    }

    updateAll() {
        this.updateStats();
        this.updateMap();
        this.updateSankey();
        this.updateCharts();
    }

    updateStats() {
        const yearData = this.getFilteredData();

        const totalExports = yearData
            .filter(t => t.flow === 'X')
            .reduce((sum, t) => sum + (t.value || 0), 0);

        const totalImports = yearData
            .filter(t => t.flow === 'M')
            .reduce((sum, t) => sum + (t.value || 0), 0);

        const activeCountries = new Set([
            ...yearData.map(t => t.reporter),
            ...yearData.map(t => t.partner)
        ]).size;

        document.getElementById('totalExports').textContent = this.formatCurrency(totalExports);
        document.getElementById('totalImports').textContent = this.formatCurrency(totalImports);
        document.getElementById('activeCountries').textContent = activeCountries;
    }

    updateMap() {
        const filtered = this.getFilteredData();
        this.worldMap.update(filtered);
    }

    updateSankey() {
        const filtered = this.getFilteredData();
        this.sankey.update(filtered);
    }

    updateCharts() {
        // For commodity filter, show filtered data; for trend, show all data for that commodity
        const yearData = this.getFilteredData();
        let allData = this.data.trades;
        if (this.commodityFilter !== 'all') {
            allData = allData.filter(t => t.commodity === this.commodityFilter);
        }

        this.charts.updateExporters(yearData);
        this.charts.updateImporters(yearData);
        this.charts.updateCommodity(yearData);
        this.charts.updateTrend(allData, this.currentYear);
    }

    onCountrySelect(country) {
        // Could implement country-specific filtering
        console.log('Selected country:', country);
    }

    formatCurrency(value) {
        if (value >= 1e9) {
            return `$${(value / 1e9).toFixed(1)}B`;
        } else if (value >= 1e6) {
            return `$${(value / 1e6).toFixed(1)}M`;
        } else if (value >= 1e3) {
            return `$${(value / 1e3).toFixed(1)}K`;
        }
        return `$${value.toFixed(0)}`;
    }

    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        overlay.classList.add('hidden');
        setTimeout(() => overlay.remove(), 500);
    }

    showError(message) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.innerHTML = `
            <div style="color: var(--accent-export); font-size: 2rem;">⚠️</div>
            <p>Error loading data</p>
            <p style="font-size: 0.8rem; color: var(--text-muted);">${message}</p>
        `;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new NuclearTradeApp();
});
