/**
 * Sankey Diagram Visualization
 * 
 * Shows trade flows between exporters and importers using D3-sankey
 */

export class SankeyDiagram {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.options = options;
        this.mode = 'country'; // 'country' or 'commodity'
        this.svg = null;

        this.colors = {
            exporters: ['#ff6b6b', '#ff8787', '#ffa8a8', '#ffc9c9', '#ffe3e3'],
            importers: ['#4ecdc4', '#63d6cf', '#79dfd9', '#8fe8e3', '#a5f1ed'],
            commodities: ['#a855f7', '#b86ef9', '#c987fb', '#d9a0fc', '#eab9fe']
        };

        this.init();
    }

    init() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight || 400;

        this.svg = d3.select(`#${this.containerId}`)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${this.width} ${this.height}`)
            .attr('class', 'sankey');

        // Store tooltip reference
        this.tooltip = this.options.tooltip;

        // Handle resize
        window.addEventListener('resize', () => this.resize());
    }

    setMode(mode) {
        this.mode = mode;
    }

    resize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight || 400;

        this.svg.attr('viewBox', `0 0 ${this.width} ${this.height}`);
    }

    update(data) {
        if (!data || data.length === 0) {
            this.svg.selectAll('*').remove();
            return;
        }

        // Clear previous content
        this.svg.selectAll('*').remove();

        // Prepare data for sankey
        const sankeyData = this.mode === 'country'
            ? this.prepareCountryData(data)
            : this.prepareCommodityData(data);

        if (!sankeyData || !sankeyData.nodes.length) return;

        this.drawSankey(sankeyData);
    }

    prepareCountryData(data) {
        // Aggregate exports only for country-to-country flow
        const exports = data.filter(t => t.flow === 'X');

        // Aggregate by exporter-importer pairs
        const flows = {};
        const exporterSet = new Set();
        const importerSet = new Set();

        exports.forEach(trade => {
            const key = `${trade.reporter}-${trade.partner}`;
            if (!flows[key]) {
                flows[key] = {
                    source: trade.reporterName || trade.reporter,
                    target: trade.partnerName || trade.partner,
                    sourceCode: trade.reporter,
                    targetCode: trade.partner,
                    value: 0
                };
            }
            flows[key].value += trade.value || 0;
            exporterSet.add(trade.reporter);
            importerSet.add(trade.partner);
        });

        // Get top flows
        const topFlows = Object.values(flows)
            .sort((a, b) => b.value - a.value)
            .slice(0, 20);

        // Build nodes and links
        const nodeMap = new Map();
        let nodeIndex = 0;

        topFlows.forEach(flow => {
            const sourceKey = `exp_${flow.sourceCode}`;
            const targetKey = `imp_${flow.targetCode}`;

            if (!nodeMap.has(sourceKey)) {
                nodeMap.set(sourceKey, {
                    index: nodeIndex++,
                    name: flow.source,
                    code: flow.sourceCode,
                    type: 'exporter'
                });
            }
            if (!nodeMap.has(targetKey)) {
                nodeMap.set(targetKey, {
                    index: nodeIndex++,
                    name: flow.target,
                    code: flow.targetCode,
                    type: 'importer'
                });
            }
        });

        const nodes = Array.from(nodeMap.values());
        const links = topFlows.map(flow => ({
            source: nodeMap.get(`exp_${flow.sourceCode}`).index,
            target: nodeMap.get(`imp_${flow.targetCode}`).index,
            value: flow.value,
            sourceName: flow.source,
            targetName: flow.target
        }));

        return { nodes, links };
    }

    prepareCommodityData(data) {
        // Flow: Exporter -> Commodity -> Importer
        const exports = data.filter(t => t.flow === 'X');

        // Aggregate
        const exporterCommodity = {};
        const commodityImporter = {};

        exports.forEach(trade => {
            const expCmdKey = `${trade.reporter}-${trade.commodity}`;
            const cmdImpKey = `${trade.commodity}-${trade.partner}`;

            if (!exporterCommodity[expCmdKey]) {
                exporterCommodity[expCmdKey] = {
                    exporter: trade.reporterName || trade.reporter,
                    exporterCode: trade.reporter,
                    commodity: trade.commodityName || trade.commodity,
                    commodityCode: trade.commodity,
                    value: 0
                };
            }
            exporterCommodity[expCmdKey].value += trade.value || 0;

            if (!commodityImporter[cmdImpKey]) {
                commodityImporter[cmdImpKey] = {
                    commodity: trade.commodityName || trade.commodity,
                    commodityCode: trade.commodity,
                    importer: trade.partnerName || trade.partner,
                    importerCode: trade.partner,
                    value: 0
                };
            }
            commodityImporter[cmdImpKey].value += trade.value || 0;
        });

        // Get top flows
        const topExpCmd = Object.values(exporterCommodity)
            .sort((a, b) => b.value - a.value)
            .slice(0, 15);

        const topCmdImp = Object.values(commodityImporter)
            .sort((a, b) => b.value - a.value)
            .slice(0, 15);

        // Build nodes
        const nodeMap = new Map();
        let nodeIndex = 0;

        // Exporters
        topExpCmd.forEach(f => {
            const key = `exp_${f.exporterCode}`;
            if (!nodeMap.has(key)) {
                nodeMap.set(key, {
                    index: nodeIndex++,
                    name: f.exporter,
                    code: f.exporterCode,
                    type: 'exporter'
                });
            }
        });

        // Commodities
        const commodities = new Set([
            ...topExpCmd.map(f => f.commodityCode),
            ...topCmdImp.map(f => f.commodityCode)
        ]);

        commodities.forEach(code => {
            const key = `cmd_${code}`;
            if (!nodeMap.has(key)) {
                const flow = topExpCmd.find(f => f.commodityCode === code) ||
                    topCmdImp.find(f => f.commodityCode === code);
                nodeMap.set(key, {
                    index: nodeIndex++,
                    name: flow.commodity,
                    code: code,
                    type: 'commodity'
                });
            }
        });

        // Importers
        topCmdImp.forEach(f => {
            const key = `imp_${f.importerCode}`;
            if (!nodeMap.has(key)) {
                nodeMap.set(key, {
                    index: nodeIndex++,
                    name: f.importer,
                    code: f.importerCode,
                    type: 'importer'
                });
            }
        });

        const nodes = Array.from(nodeMap.values());

        // Build links
        const links = [];

        topExpCmd.forEach(f => {
            const sourceNode = nodeMap.get(`exp_${f.exporterCode}`);
            const targetNode = nodeMap.get(`cmd_${f.commodityCode}`);
            if (sourceNode && targetNode) {
                links.push({
                    source: sourceNode.index,
                    target: targetNode.index,
                    value: f.value,
                    sourceName: f.exporter,
                    targetName: f.commodity
                });
            }
        });

        topCmdImp.forEach(f => {
            const sourceNode = nodeMap.get(`cmd_${f.commodityCode}`);
            const targetNode = nodeMap.get(`imp_${f.importerCode}`);
            if (sourceNode && targetNode) {
                links.push({
                    source: sourceNode.index,
                    target: targetNode.index,
                    value: f.value,
                    sourceName: f.commodity,
                    targetName: f.importer
                });
            }
        });

        return { nodes, links };
    }

    drawSankey(data) {
        const margin = { top: 20, right: 120, bottom: 20, left: 120 };
        const width = this.width - margin.left - margin.right;
        const height = this.height - margin.top - margin.bottom;

        const g = this.svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Create sankey generator
        const sankey = d3.sankey()
            .nodeId(d => d.index)
            .nodeWidth(15)
            .nodePadding(10)
            .extent([[0, 0], [width, height]]);

        // Generate sankey layout
        const { nodes, links } = sankey({
            nodes: data.nodes.map(d => ({ ...d })),
            links: data.links.map(d => ({ ...d }))
        });

        // Draw links
        const link = g.append('g')
            .attr('fill', 'none')
            .selectAll('path')
            .data(links)
            .join('path')
            .attr('class', 'link')
            .attr('d', d3.sankeyLinkHorizontal())
            .attr('stroke', d => this.getLinkColor(d))
            .attr('stroke-width', d => Math.max(1, d.width))
            .on('mouseover', (event, d) => this.showLinkTooltip(event, d))
            .on('mouseout', () => this.hideTooltip());

        // Draw nodes
        const node = g.append('g')
            .selectAll('g')
            .data(nodes)
            .join('g')
            .attr('class', 'node');

        node.append('rect')
            .attr('x', d => d.x0)
            .attr('y', d => d.y0)
            .attr('height', d => Math.max(1, d.y1 - d.y0))
            .attr('width', d => d.x1 - d.x0)
            .attr('fill', d => this.getNodeColor(d))
            .on('mouseover', (event, d) => this.showNodeTooltip(event, d))
            .on('mouseout', () => this.hideTooltip());

        // Draw labels
        node.append('text')
            .attr('x', d => d.x0 < width / 2 ? d.x0 - 6 : d.x1 + 6)
            .attr('y', d => (d.y0 + d.y1) / 2)
            .attr('dy', '0.35em')
            .attr('text-anchor', d => d.x0 < width / 2 ? 'end' : 'start')
            .attr('fill', '#e8e8ed')
            .attr('font-size', '11px')
            .text(d => this.truncateText(d.name, 15));
    }

    getNodeColor(node) {
        switch (node.type) {
            case 'exporter':
                return this.colors.exporters[0];
            case 'importer':
                return this.colors.importers[0];
            case 'commodity':
                return this.colors.commodities[0];
            default:
                return '#888';
        }
    }

    getLinkColor(link) {
        const sourceNode = link.source;
        if (sourceNode.type === 'exporter') {
            return 'rgba(255, 107, 107, 0.5)';
        } else if (sourceNode.type === 'commodity') {
            return 'rgba(168, 85, 247, 0.5)';
        }
        return 'rgba(78, 205, 196, 0.5)';
    }

    showNodeTooltip(event, node) {
        const tooltip = this.tooltip;
        if (!tooltip) return;

        const typeIcons = {
            exporter: '📤',
            importer: '📥',
            commodity: '🔬'
        };

        const value = node.value || 0;

        tooltip.innerHTML = `
            <div class="tooltip-title">${typeIcons[node.type]} ${node.name}</div>
            <div class="tooltip-row">
                <span>Total Flow:</span>
                <strong>${this.formatValue(value)}</strong>
            </div>
        `;

        this.positionTooltip(event);
        tooltip.classList.add('visible');
    }

    showLinkTooltip(event, link) {
        const tooltip = this.tooltip;
        if (!tooltip) return;

        tooltip.innerHTML = `
            <div class="tooltip-title">Trade Flow</div>
            <div class="tooltip-row">
                <span>From:</span>
                <strong>${link.sourceName || link.source.name}</strong>
            </div>
            <div class="tooltip-row">
                <span>To:</span>
                <strong>${link.targetName || link.target.name}</strong>
            </div>
            <div class="tooltip-row">
                <span>Value:</span>
                <strong>${this.formatValue(link.value)}</strong>
            </div>
        `;

        this.positionTooltip(event);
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

    truncateText(text, maxLength) {
        if (!text) return '';
        return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
    }
}
