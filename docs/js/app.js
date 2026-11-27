document.addEventListener('DOMContentLoaded', () => {
    /**
     * In-memory dataset powering the static GitHub Pages demo without a live Flask server.
     */
    const demoStore = {
        projects: [
            { id: 1, name: 'Demo Target App', created_at: '2026-11-26 10:00:00' },
        ],
        scans: [
            {
                id: 2,
                project_id: 1,
                target_origin: 'https://demo-target.redscope.local',
                started_at: '2026-11-27 09:15:00',
                status: 'completed',
            },
            {
                id: 1,
                project_id: 1,
                target_origin: 'https://demo-target.redscope.local',
                started_at: '2026-11-26 10:05:00',
                status: 'completed',
            },
        ],
        resourcesByScan: {
            1: [
                {
                    id: 1,
                    normalized_url: 'https://demo-target.redscope.local/',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-26 10:05:01',
                },
                {
                    id: 2,
                    normalized_url: 'https://demo-target.redscope.local/login',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-26 10:05:02',
                },
                {
                    id: 3,
                    normalized_url: 'https://demo-target.redscope.local/docs',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-26 10:05:03',
                },
                {
                    id: 4,
                    normalized_url: 'https://demo-target.redscope.local/legacy-admin',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-26 10:05:04',
                },
                {
                    id: 5,
                    normalized_url: 'https://demo-target.redscope.local/static/app.js',
                    resource_type: 'scripts',
                    observed_status: 0,
                    first_seen_at: '2026-11-26 10:05:05',
                },
                {
                    id: 6,
                    normalized_url: 'https://demo-target.redscope.local/static/main.css',
                    resource_type: 'stylesheets',
                    observed_status: 0,
                    first_seen_at: '2026-11-26 10:05:06',
                },
                {
                    id: 7,
                    normalized_url: 'https://demo-target.redscope.local/auth/session',
                    resource_type: 'form',
                    observed_status: 0,
                    first_seen_at: '2026-11-26 10:05:07',
                },
            ],
            2: [
                {
                    id: 1,
                    normalized_url: 'https://demo-target.redscope.local/',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-27 09:15:01',
                },
                {
                    id: 2,
                    normalized_url: 'https://demo-target.redscope.local/login',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-27 09:15:02',
                },
                {
                    id: 3,
                    normalized_url: 'https://demo-target.redscope.local/docs',
                    resource_type: 'page',
                    observed_status: 302,
                    first_seen_at: '2026-11-27 09:15:03',
                },
                {
                    id: 8,
                    normalized_url: 'https://demo-target.redscope.local/api/v2/users',
                    resource_type: 'page',
                    observed_status: 200,
                    first_seen_at: '2026-11-27 09:15:04',
                },
                {
                    id: 9,
                    normalized_url: 'https://demo-target.redscope.local/api/v2/tokens',
                    resource_type: 'form',
                    observed_status: 0,
                    first_seen_at: '2026-11-27 09:15:05',
                },
                {
                    id: 5,
                    normalized_url: 'https://demo-target.redscope.local/static/app.js',
                    resource_type: 'scripts',
                    observed_status: 0,
                    first_seen_at: '2026-11-27 09:15:06',
                },
                {
                    id: 6,
                    normalized_url: 'https://demo-target.redscope.local/static/main.css',
                    resource_type: 'stylesheets',
                    observed_status: 0,
                    first_seen_at: '2026-11-27 09:15:07',
                },
                {
                    id: 7,
                    normalized_url: 'https://demo-target.redscope.local/auth/session',
                    resource_type: 'form',
                    observed_status: 0,
                    first_seen_at: '2026-11-27 09:15:08',
                },
            ],
        },
        nextScanId: 3,
        nextResourceId: 10,
    };

    function formatLabel(url) {
        try {
            const parsed = new URL(url);
            if (parsed.pathname && parsed.pathname !== '/') {
                return parsed.pathname;
            }
            return parsed.host || '/';
        } catch {
            return url;
        }
    }

    function buildGraphForScan(scanId) {
        const resources = demoStore.resourcesByScan[scanId] || [];
        if (resources.length === 0) {
            return { nodes: [], edges: [] };
        }

        const rootId = resources[0].id;
        const nodes = resources.map((item) => ({
            id: item.id,
            url: item.normalized_url,
            label: formatLabel(item.normalized_url),
            resource_type: item.resource_type,
            status: item.observed_status,
        }));

        const edges = resources.slice(1).map((item) => ({
            source: rootId,
            target: item.id,
            relation_type: item.resource_type === 'page' ? 'href' : item.resource_type,
        }));

        return { nodes, edges };
    }

    function countUniqueResources() {
        const seen = new Set();
        Object.values(demoStore.resourcesByScan).forEach((items) => {
            items.forEach((item) => seen.add(item.normalized_url));
        });
        return seen.size;
    }

    function formatTimestamp(date = new Date()) {
        return date.toISOString().replace('T', ' ').slice(0, 19);
    }

    function loadOverview() {
        document.getElementById('total-projects').textContent = demoStore.projects.length;
        document.getElementById('total-scans').textContent = demoStore.scans.length;
        document.getElementById('total-resources').textContent = countUniqueResources();

        const tbody = document.getElementById('recent-scans-body');
        tbody.innerHTML = '';

        if (demoStore.scans.length === 0) {
            const emptyRow = document.createElement('tr');
            const emptyCell = document.createElement('td');

            emptyCell.colSpan = 4;
            emptyCell.textContent = 'No scans recorded here yet';

            emptyRow.appendChild(emptyCell);
            tbody.appendChild(emptyRow);
            return;
        }

        demoStore.scans.slice(0, 5).forEach((scan) => {
            const row = document.createElement('tr');

            const idCell = document.createElement('td');
            idCell.textContent = scan.id;

            const originCell = document.createElement('td');
            originCell.textContent = scan.target_origin;

            const startedCell = document.createElement('td');
            startedCell.textContent = scan.started_at;

            const statusCell = document.createElement('td');
            statusCell.textContent = scan.status;

            row.append(idCell, originCell, startedCell, statusCell);
            row.style.cursor = 'pointer';

            row.addEventListener('click', () => {
                loadScanResources(scan.id);
                loadScanGraph(scan.id);
            });

            tbody.appendChild(row);
        });
    }

    function loadScanOptions() {
        const baselineSelect = document.getElementById('baseline-scan-select');
        const currentSelect = document.getElementById('current-scan-select');

        baselineSelect.innerHTML = '';
        currentSelect.innerHTML = '';

        if (demoStore.scans.length < 2) {
            ['Need at least 2 scans to compare'].forEach((message) => {
                const baselineOption = document.createElement('option');
                baselineOption.value = '';
                baselineOption.textContent = message;
                baselineOption.disabled = true;
                baselineOption.selected = true;

                const currentOption = document.createElement('option');
                currentOption.value = '';
                currentOption.textContent = message;
                currentOption.disabled = true;
                currentOption.selected = true;

                baselineSelect.appendChild(baselineOption);
                currentSelect.appendChild(currentOption);
            });
            return;
        }

        demoStore.scans.forEach((scan) => {
            const baselineOption = document.createElement('option');
            baselineOption.value = String(scan.id);
            baselineOption.textContent = `#${scan.id} - ${scan.target_origin}`;

            const currentOption = document.createElement('option');
            currentOption.value = String(scan.id);
            currentOption.textContent = `#${scan.id} - ${scan.target_origin}`;

            baselineSelect.appendChild(baselineOption);
            currentSelect.appendChild(currentOption);
        });

        currentSelect.selectedIndex = 0;
        baselineSelect.selectedIndex = 1;
    }

    const scanForm = document.getElementById('new-scan-form');

    scanForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const btn = scanForm.querySelector("button[type='submit']");
        const status = document.getElementById('scan-status');
        const rawTarget = document.getElementById('target-url').value.trim();
        const maxPages = parseInt(document.getElementById('max-pages').value, 10) || 10;

        let parsedUrl;
        try {
            parsedUrl = new URL(rawTarget);
        } catch {
            status.textContent = 'Please enter a valid http:// or https:// URL.';
            status.style.color = '#ef4444';
            return;
        }

        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
            status.textContent = 'Only http:// and https:// targets are supported.';
            status.style.color = '#ef4444';
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Simulating Scan...';

        const now = formatTimestamp();
        const scanId = demoStore.nextScanId++;
        const origin = parsedUrl.origin;

        const templateResources = [
            { path: '/', type: 'page', status: 200 },
            { path: '/login', type: 'page', status: 200 },
            { path: '/dashboard', type: 'page', status: 200 },
            { path: '/api/health', type: 'page', status: 200 },
            { path: '/static/bundle.js', type: 'scripts', status: 0 },
            { path: '/static/theme.css', type: 'stylesheets', status: 0 },
            { path: '/auth/token', type: 'form', status: 0 },
        ];

        const count = Math.max(2, Math.min(maxPages, templateResources.length));
        const newResources = templateResources.slice(0, count).map((entry) => ({
            id: demoStore.nextResourceId++,
            normalized_url: `${origin}${entry.path}`,
            resource_type: entry.type,
            observed_status: entry.status,
            first_seen_at: now,
        }));

        demoStore.scans.unshift({
            id: scanId,
            project_id: 1,
            target_origin: origin,
            started_at: now,
            status: 'completed',
        });
        demoStore.resourcesByScan[scanId] = newResources;

        loadOverview();
        loadScanOptions();
        loadScanResources(scanId);
        loadScanGraph(scanId);

        status.textContent = `Simulated scan #${scanId} completed (${newResources.length} resources mapped).`;
        status.style.color = '#22c55e';

        btn.disabled = false;
        btn.textContent = 'Launch Scan';
    });

    function loadScanResources(scanId) {
        const inventoryCard = document.getElementById('inventory-card');
        const scanInfo = document.getElementById('inventory-scan-info');
        const tbody = document.getElementById('inventory-table-body');

        const resources = demoStore.resourcesByScan[scanId] || [];

        inventoryCard.style.display = 'block';
        scanInfo.textContent = `Scan #${scanId} | ${resources.length} resource(s) found`;
        tbody.innerHTML = '';

        if (resources.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');

            cell.colSpan = 4;
            cell.textContent = 'No resources were found for this scan.';

            row.appendChild(cell);
            tbody.appendChild(row);
            return;
        }

        resources.forEach((item) => {
            const row = document.createElement('tr');

            const urlCell = document.createElement('td');
            urlCell.textContent = item.normalized_url;

            const typeCell = document.createElement('td');
            typeCell.textContent = item.resource_type;

            const statusCell = document.createElement('td');
            const isUnchecked =
                item.observed_status === 0 ||
                item.observed_status === null ||
                item.observed_status === undefined;
            statusCell.textContent = isUnchecked ? 'Not checked yet' : item.observed_status;

            const seenCell = document.createElement('td');
            seenCell.textContent = item.first_seen_at;

            row.append(urlCell, typeCell, statusCell, seenCell);
            tbody.appendChild(row);
        });
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';

    const NODE_COLORS = {
        page: '#3b82f6',
        scripts: '#f59e0b',
        stylesheets: '#8b5cf6',
        form: '#10b981',
        default: '#64748b',
    };

    function SVG(tagName, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tagName);
        for (const [key, value] of Object.entries(attrs)) {
            el.setAttribute(key, value);
        }
        return el;
    }

    function loadScanGraph(scanId) {
        const graphCard = document.getElementById('graph-card');
        const svg = document.getElementById('attack-graph-svg');
        const graphInfo = document.getElementById('graph-info');
        const nodeDetails = document.getElementById('graph-node-details');

        graphCard.style.display = 'block';
        graphCard.hidden = false;
        svg.innerHTML = '';

        if (nodeDetails) {
            nodeDetails.textContent = 'Click a node to inspect its details.';
        }

        const data = buildGraphForScan(scanId);
        const nodes = data.nodes || [];
        const edges = data.edges || [];

        graphInfo.textContent = `Scan #${scanId} - ${nodes.length} nodes, ${edges.length} edges`;

        if (nodes.length === 0) {
            const empty = SVG('text', {
                x: '50%',
                y: '50%',
                'text-anchor': 'middle',
                'dominant-baseline': 'middle',
                fill: '#64748b',
                'font-size': '14',
            });

            empty.textContent = 'No graph nodes found for this scan.';
            svg.appendChild(empty);
            return;
        }

        const vb = svg.viewBox.baseVal;
        const width = vb && vb.width ? vb.width : 800;
        const height = vb && vb.height ? vb.height : 420;

        const cx = width / 2;
        const cy = height / 2;
        const radius = Math.min(width, height) * 0.36;

        const nodeMap = new Map();

        nodes.forEach((node, index) => {
            let x = cx;
            let y = cy;

            if (nodes.length > 1 && index > 0) {
                const orbitCount = nodes.length - 1;
                const angleStep = (2 * Math.PI) / orbitCount;
                const angle = (index - 1) * angleStep - Math.PI / 2;

                x = cx + radius * Math.cos(angle);
                y = cy + radius * Math.sin(angle);
            }

            nodeMap.set(node.id, { node, x, y });
        });

        edges.forEach((edge) => {
            const src = nodeMap.get(edge.source);
            const tgt = nodeMap.get(edge.target);

            if (src && tgt) {
                const line = SVG('line', {
                    x1: src.x,
                    y1: src.y,
                    x2: tgt.x,
                    y2: tgt.y,
                    stroke: '#cbd5e1',
                    'stroke-width': '1.5',
                });

                svg.appendChild(line);
            }
        });

        nodeMap.forEach(({ node, x, y }, nodeId) => {
            const group = SVG('g', { style: 'cursor: pointer;' });

            const circle = SVG('circle', {
                cx: x,
                cy: y,
                r: '14',
                fill: NODE_COLORS[node.resource_type] || NODE_COLORS.default,
                stroke: '#ffffff',
                'stroke-width': '2',
            });

            const label = SVG('text', {
                x: x,
                y: y + 26,
                'text-anchor': 'middle',
                fill: '#e2e8f0',
                'font-size': '12',
            });

            label.textContent = node.label || node.url;
            group.append(circle, label);

            group.addEventListener('click', () => {
                const connectedCount = edges.filter(
                    (edge) => edge.source === nodeId || edge.target === nodeId
                ).length;

                const isUnchecked =
                    node.status === 0 ||
                    node.status === null ||
                    node.status === undefined;

                const statusText = isUnchecked ? 'Not checked yet' : node.status;

                if (nodeDetails) {
                    nodeDetails.textContent =
                        `URL: ${node.url} | Type: ${node.resource_type} | Status: ${statusText} | Connected edges: ${connectedCount}`;
                }
            });

            svg.appendChild(group);
        });
    }

    function computeScanDiff(baselineId, currentId) {
        const baselineItems = demoStore.resourcesByScan[baselineId] || [];
        const currentItems = demoStore.resourcesByScan[currentId] || [];

        const baselineMap = new Map(baselineItems.map((item) => [item.normalized_url, item]));
        const currentMap = new Map(currentItems.map((item) => [item.normalized_url, item]));
        const allUrls = new Set([...baselineMap.keys(), ...currentMap.keys()]);

        let newCount = 0;
        let modifiedCount = 0;
        let notRediscoveredCount = 0;
        let unchangedCount = 0;
        const diffs = [];

        allUrls.forEach((url) => {
            const oldItem = baselineMap.get(url);
            const newItem = currentMap.get(url);

            let category;
            let oldStatus = null;
            let newStatus = null;

            if (newItem && !oldItem) {
                category = 'new';
                newStatus = newItem.observed_status;
                newCount += 1;
            } else if (!newItem && oldItem) {
                category = 'not_rediscovered';
                oldStatus = oldItem.observed_status;
                notRediscoveredCount += 1;
            } else {
                oldStatus = oldItem.observed_status;
                newStatus = newItem.observed_status;
                if (oldStatus !== newStatus) {
                    category = 'modified';
                    modifiedCount += 1;
                } else {
                    category = 'unchanged';
                    unchangedCount += 1;
                }
            }

            diffs.push({
                url,
                resource_type: (newItem || oldItem).resource_type,
                category,
                old_status: oldStatus,
                new_status: newStatus,
            });
        });

        return {
            new_count: newCount,
            modified_count: modifiedCount,
            not_rediscovered_count: notRediscoveredCount,
            unchanged_count: unchangedCount,
            diffs,
        };
    }

    function compareScans() {
        const baselineSelect = document.getElementById('baseline-scan-select');
        const currentSelect = document.getElementById('current-scan-select');
        const summary = document.getElementById('compare-summary');
        const tbody = document.getElementById('compare-table-body');

        const baselineId = parseInt(baselineSelect.value, 10);
        const currentId = parseInt(currentSelect.value, 10);

        if (!baselineId || !currentId || baselineId === currentId) {
            summary.textContent = 'Please select two different scans to compare.';
            return;
        }

        const data = computeScanDiff(baselineId, currentId);

        summary.textContent =
            `Newly Discovered: ${data.new_count} | ` +
            `Modified: ${data.modified_count} | ` +
            `Not Rediscovered: ${data.not_rediscovered_count} | ` +
            `Unchanged: ${data.unchanged_count}`;

        tbody.innerHTML = '';

        if (!data.diffs || data.diffs.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');

            cell.colSpan = 5;
            cell.textContent = 'No differences were found between these scans.';

            row.appendChild(cell);
            tbody.appendChild(row);
            return;
        }

        const categoryLabels = {
            new: 'Newly Discovered',
            modified: 'Modified',
            not_rediscovered: 'Not Rediscovered',
            unchanged: 'Unchanged',
        };

        const categoryColors = {
            new: '#16a34a',
            modified: '#d97706',
            not_rediscovered: '#ea580c',
            unchanged: '#64748b',
        };

        function formatStatus(status) {
            if (status === null || status === undefined) {
                return '-';
            }
            if (status === 0) {
                return 'Not checked';
            }
            return String(status);
        }

        data.diffs.forEach((item) => {
            const row = document.createElement('tr');

            const urlCell = document.createElement('td');
            urlCell.textContent = item.url;

            const typeCell = document.createElement('td');
            typeCell.textContent = item.resource_type;

            const categoryCell = document.createElement('td');
            categoryCell.textContent = categoryLabels[item.category] || item.category;
            categoryCell.style.color = categoryColors[item.category] || '#64748b';

            const oldStatusCell = document.createElement('td');
            oldStatusCell.textContent = formatStatus(item.old_status);

            const newStatusCell = document.createElement('td');
            newStatusCell.textContent = formatStatus(item.new_status);

            row.append(urlCell, typeCell, categoryCell, oldStatusCell, newStatusCell);
            tbody.appendChild(row);
        });
    }

    document
        .getElementById('compare-scans-btn')
        .addEventListener('click', compareScans);

    loadOverview();
    loadScanOptions();
    loadScanResources(2);
    loadScanGraph(2);
    compareScans();
});
