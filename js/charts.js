/**
 * Charts Module
 * 
 * Bar charts, pie charts, and trend line visualizations using D3.js
 */

export class Charts {
    constructor(options) {
        this.exportersContainer = document.getElementById(options.exportersContainer);
        this.importersContainer = document.getElementById(options.importersContainer);
        this.commodityContainer = document.getElementById(options.commodityContainer);
        this.trendContainer = document.getElementById(options.trendContainer);
        this.tooltip = options.tooltip;

        this.colors = {
            export: '#ff6b6b',
            import: '#4ecdc4',
            commodities: ['#a855f7', '#f472b6', '#fb923c', '#facc15'],
            trend: {
                export: 'rgba(255, 107, 107, 0.8)',
                import: 'rgba(78, 205, 196, 0.8)'
            }
        };
    }

    updateExporters(data) {
        const exports = data.filter(t => t.flow === 'X');
        const aggregated = this.aggregateByCountry(exports, 'reporter', 'reporterName');
        const top10 = aggregated.slice(0, 10);

        this.drawHorizontalBarChart(this.exportersContainer, top10, this.colors.export);
    }

    updateImporters(data) {
        const imports = data.filter(t => t.flow === 'M');
        const aggregated = this.aggregateByCountry(imports, 'reporter', 'reporterName');
        const top10 = aggregated.slice(0, 10);

        this.drawHorizontalBarChart(this.importersContainer, top10, this.colors.import);
    }

    updateCommodity(data) {
        const aggregated = {};

        data.forEach(trade => {
            const key = trade.commodity;
            if (!aggregated[key]) {
                aggregated[key] = {
                    code: key,
                    name: trade.commodityName || key,
                    value: 0
                };
            }
            aggregated[key].value += trade.value || 0;
        });

        const sorted = Object.values(aggregated).sort((a, b) => b.value - a.value);
        this.drawDonutChart(this.commodityContainer, sorted);
    }

    updateTrend(allData, currentYear) {
        // Aggregate by year and flow
        const yearlyData = {};

        allData.forEach(trade => {
            const year = trade.year;
            if (!yearlyData[year]) {
                yearlyData[year] = { exports: 0, imports: 0 };
            }
            if (trade.flow === 'X') {
                yearlyData[year].exports += trade.value || 0;
            } else {
                yearlyData[year].imports += trade.value || 0;
            }
        });

        const trendData = Object.entries(yearlyData)
            .map(([year, values]) => ({
                year: parseInt(year),
                exports: values.exports,
                imports: values.imports
            }))
            .sort((a, b) => a.year - b.year);

        this.drawTrendChart(this.trendContainer, trendData, currentYear);
    }

    aggregateByCountry(data, codeField, nameField) {
        const aggregated = {};

        data.forEach(trade => {
            const code = trade[codeField];
            if (!aggregated[code]) {
                aggregated[code] = {
                    code,
                    name: trade[nameField] || code,
                    value: 0
                };
            }
            aggregated[code].value += trade.value || 0;
        });

        return Object.values(aggregated).sort((a, b) => b.value - a.value);
    }

    drawHorizontalBarChart(container, data, color) {
        container.innerHTML = '';

        const width = container.clientWidth;
        const height = container.clientHeight;
        const margin = { top: 10, right: 80, bottom: 10, left: 60 };
        const chartWidth = width - margin.left - margin.right;
        const chartHeight = height - margin.top - margin.bottom;

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`)
            .attr('class', 'bar-chart');

        const g = svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Scales
        const xScale = d3.scaleLinear()
            .domain([0, d3.max(data, d => d.value)])
            .range([0, chartWidth]);

        const yScale = d3.scaleBand()
            .domain(data.map(d => d.code))
            .range([0, chartHeight])
            .padding(0.3);

        // Bars
        g.selectAll('.bar')
            .data(data)
            .join('rect')
            .attr('class', 'bar')
            .attr('x', 0)
            .attr('y', d => yScale(d.code))
            .attr('width', d => xScale(d.value))
            .attr('height', yScale.bandwidth())
            .attr('fill', color)
            .attr('rx', 3)
            .on('mouseover', (event, d) => this.showBarTooltip(event, d))
            .on('mouseout', () => this.hideTooltip());

        // Country labels
        g.selectAll('.bar-label')
            .data(data)
            .join('text')
            .attr('class', 'bar-label')
            .attr('x', -5)
            .attr('y', d => yScale(d.code) + yScale.bandwidth() / 2)
            .attr('dy', '0.35em')
            .attr('text-anchor', 'end')
            .text(d => d.code);

        // Value labels
        g.selectAll('.bar-value')
            .data(data)
            .join('text')
            .attr('class', 'bar-value')
            .attr('x', d => xScale(d.value) + 5)
            .attr('y', d => yScale(d.code) + yScale.bandwidth() / 2)
            .attr('dy', '0.35em')
            .text(d => this.formatCompact(d.value));
    }

    drawDonutChart(container, data) {
        container.innerHTML = '';

        const width = container.clientWidth;
        const height = container.clientHeight;
        const radius = Math.min(width, height) / 2 - 20;

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`);

        const g = svg.append('g')
            .attr('transform', `translate(${width / 2},${height / 2})`);

        // Pie generator
        const pie = d3.pie()
            .value(d => d.value)
            .sort(null);

        // Arc generator
        const arc = d3.arc()
            .innerRadius(radius * 0.5)
            .outerRadius(radius);

        const labelArc = d3.arc()
            .innerRadius(radius * 0.75)
            .outerRadius(radius * 0.75);

        // Draw slices
        const slices = g.selectAll('path')
            .data(pie(data))
            .join('path')
            .attr('d', arc)
            .attr('fill', (d, i) => this.colors.commodities[i % this.colors.commodities.length])
            .attr('stroke', 'var(--bg-primary)')
            .attr('stroke-width', 2)
            .on('mouseover', (event, d) => this.showPieTooltip(event, d.data))
            .on('mouseout', () => this.hideTooltip());

        // Labels
        const labels = g.selectAll('text')
            .data(pie(data))
            .join('text')
            .attr('transform', d => `translate(${labelArc.centroid(d)})`)
            .attr('text-anchor', 'middle')
            .attr('font-size', '9px')
            .attr('fill', 'var(--text-primary)');

        labels.append('tspan')
            .attr('x', 0)
            .attr('dy', '-0.3em')
            .text(d => this.truncateText(d.data.name, 12));

        labels.append('tspan')
            .attr('x', 0)
            .attr('dy', '1.2em')
            .attr('fill', 'var(--text-secondary)')
            .text(d => this.formatCompact(d.data.value));
    }

    drawTrendChart(container, data, currentYear) {
        container.innerHTML = '';

        const width = container.clientWidth;
        const height = container.clientHeight;
        const margin = { top: 20, right: 80, bottom: 30, left: 60 };
        const chartWidth = width - margin.left - margin.right;
        const chartHeight = height - margin.top - margin.bottom;

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`);

        const g = svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Scales
        const xScale = d3.scaleLinear()
            .domain(d3.extent(data, d => d.year))
            .range([0, chartWidth]);

        const yMax = d3.max(data, d => Math.max(d.exports, d.imports));
        const yScale = d3.scaleLinear()
            .domain([0, yMax * 1.1])
            .range([chartHeight, 0]);

        // Grid lines
        g.append('g')
            .attr('class', 'grid')
            .call(d3.axisLeft(yScale)
                .tickSize(-chartWidth)
                .tickFormat('')
                .ticks(5))
            .call(g => g.select('.domain').remove())
            .call(g => g.selectAll('.tick line')
                .attr('stroke', 'rgba(255,255,255,0.05)'));

        // Area generators
        const areaExport = d3.area()
            .x(d => xScale(d.year))
            .y0(chartHeight)
            .y1(d => yScale(d.exports))
            .curve(d3.curveMonotoneX);

        const areaImport = d3.area()
            .x(d => xScale(d.year))
            .y0(chartHeight)
            .y1(d => yScale(d.imports))
            .curve(d3.curveMonotoneX);

        // Draw areas
        g.append('path')
            .datum(data)
            .attr('fill', 'rgba(255, 107, 107, 0.1)')
            .attr('d', areaExport);

        g.append('path')
            .datum(data)
            .attr('fill', 'rgba(78, 205, 196, 0.1)')
            .attr('d', areaImport);

        // Line generators
        const lineExport = d3.line()
            .x(d => xScale(d.year))
            .y(d => yScale(d.exports))
            .curve(d3.curveMonotoneX);

        const lineImport = d3.line()
            .x(d => xScale(d.year))
            .y(d => yScale(d.imports))
            .curve(d3.curveMonotoneX);

        // Draw lines
        g.append('path')
            .datum(data)
            .attr('fill', 'none')
            .attr('stroke', this.colors.trend.export)
            .attr('stroke-width', 2.5)
            .attr('d', lineExport);

        g.append('path')
            .datum(data)
            .attr('fill', 'none')
            .attr('stroke', this.colors.trend.import)
            .attr('stroke-width', 2.5)
            .attr('d', lineImport);

        // Current year marker
        const currentData = data.find(d => d.year === currentYear);
        if (currentData) {
            g.append('line')
                .attr('x1', xScale(currentYear))
                .attr('x2', xScale(currentYear))
                .attr('y1', 0)
                .attr('y2', chartHeight)
                .attr('stroke', 'rgba(0, 212, 170, 0.5)')
                .attr('stroke-width', 2)
                .attr('stroke-dasharray', '5,5');

            // Current year dots
            g.append('circle')
                .attr('cx', xScale(currentYear))
                .attr('cy', yScale(currentData.exports))
                .attr('r', 5)
                .attr('fill', this.colors.export);

            g.append('circle')
                .attr('cx', xScale(currentYear))
                .attr('cy', yScale(currentData.imports))
                .attr('r', 5)
                .attr('fill', this.colors.import);
        }

        // X axis
        g.append('g')
            .attr('transform', `translate(0,${chartHeight})`)
            .call(d3.axisBottom(xScale)
                .tickFormat(d => d.toString())
                .ticks(data.length))
            .call(g => g.select('.domain').attr('stroke', 'var(--border-color)'))
            .call(g => g.selectAll('.tick text')
                .attr('fill', 'var(--text-muted)')
                .attr('font-size', '10px'));

        // Y axis
        g.append('g')
            .call(d3.axisLeft(yScale)
                .tickFormat(d => this.formatCompact(d))
                .ticks(5))
            .call(g => g.select('.domain').remove())
            .call(g => g.selectAll('.tick text')
                .attr('fill', 'var(--text-muted)')
                .attr('font-size', '10px'));

        // Legend
        const legend = svg.append('g')
            .attr('transform', `translate(${width - margin.right + 10}, ${margin.top})`);

        legend.append('rect')
            .attr('width', 12)
            .attr('height', 12)
            .attr('fill', this.colors.export);

        legend.append('text')
            .attr('x', 18)
            .attr('y', 10)
            .attr('font-size', '10px')
            .attr('fill', 'var(--text-secondary)')
            .text('Export');

        legend.append('rect')
            .attr('y', 20)
            .attr('width', 12)
            .attr('height', 12)
            .attr('fill', this.colors.import);

        legend.append('text')
            .attr('x', 18)
            .attr('y', 30)
            .attr('font-size', '10px')
            .attr('fill', 'var(--text-secondary)')
            .text('Import');
    }

    showBarTooltip(event, d) {
        if (!this.tooltip) return;

        this.tooltip.innerHTML = `
            <div class="tooltip-title">${d.name}</div>
            <div class="tooltip-row">
                <span>Value:</span>
                <strong>${this.formatValue(d.value)}</strong>
            </div>
        `;

        this.positionTooltip(event);
        this.tooltip.classList.add('visible');
    }

    showPieTooltip(event, d) {
        if (!this.tooltip) return;

        this.tooltip.innerHTML = `
            <div class="tooltip-title">🔬 ${d.name}</div>
            <div class="tooltip-row">
                <span>Total Value:</span>
                <strong>${this.formatValue(d.value)}</strong>
            </div>
        `;

        this.positionTooltip(event);
        this.tooltip.classList.add('visible');
    }

    hideTooltip() {
        if (this.tooltip) {
            this.tooltip.classList.remove('visible');
        }
    }

    positionTooltip(event) {
        const offset = 15;
        this.tooltip.style.left = `${event.clientX + offset}px`;
        this.tooltip.style.top = `${event.clientY + offset}px`;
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

    formatCompact(value) {
        if (value >= 1e9) {
            return `$${(value / 1e9).toFixed(1)}B`;
        } else if (value >= 1e6) {
            return `$${(value / 1e6).toFixed(0)}M`;
        } else if (value >= 1e3) {
            return `$${(value / 1e3).toFixed(0)}K`;
        }
        return `$${value.toFixed(0)}`;
    }

    truncateText(text, maxLength) {
        if (!text) return '';
        return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
    }
}
