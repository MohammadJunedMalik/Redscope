document.addEventListener('DOMContentLoaded', () => {
    async function loadOverview() {
        try {
            const response = await fetch('/api/overview');

            if (!response.ok) {
                throw new Error(`HTTP error, status: ${response.status}`);
            }

            const data = await response.json();

            document.getElementById('total-projects').textContent = data.total_projects;
            document.getElementById('total-scans').textContent = data.total_scans;
            document.getElementById('total-resources').textContent = data.total_resources;

            const tbody = document.getElementById('recent-scans-body');
            tbody.innerHTML = '';

            if (!data.recent_scans || data.recent_scans.length === 0) {
                const emptyRow = document.createElement('tr');
                const emptyCell = document.createElement('td');

                emptyCell.colSpan = 4;
                emptyCell.textContent = "No scans recorded here yet";

                emptyRow.appendChild(emptyCell);
                tbody.appendChild(emptyRow);
            } else {
                data.recent_scans.forEach((scan) => {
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

                    row.style.cursor = "pointer";

                    row.addEventListener("click", () => {
                        loadScanResources(scan.id);
                        loadScanGraph(scan.id);
                    });

                    tbody.appendChild(row);
                });
            }
        } catch (error) {
            console.error('Failed to load overview data:', error);
        }
    }

    async function loadscanoptions() {
        const baselineSelect = document.getElementById('baseline-scan-select');
        const currentSelect = document.getElementById('current-scan-select');

        try {
            const res = await fetch('/api/scans');

            if (!res.ok) {
                throw new Error(`Failed to load scans from HTTP (${res.status})`);
            }

            const scans = await res.json();

            baselineSelect.innerHTML = '';
            currentSelect.innerHTML = '';

            if (scans.length < 2) {
                const baselineOption = document.createElement('option');
                baselineOption.value = '';
                baselineOption.textContent = 'Need at least 2 scans to compare';
                baselineOption.disabled = true;
                baselineOption.selected = true;

                const currentOption = document.createElement('option');
                currentOption.value = '';
                currentOption.textContent = 'Need at least 2 scans to compare';
                currentOption.disabled = true;
                currentOption.selected = true;

                baselineSelect.appendChild(baselineOption);
                currentSelect.appendChild(currentOption);

                return;
            }

            scans.forEach((scan) => {
                const baselineOption = document.createElement('option');
                baselineOption.value = scan.id;
                baselineOption.textContent = `#${scan.id} - ${scan.target_origin}`;

                const currentOption = document.createElement('option');
                currentOption.value = scan.id;
                currentOption.textContent = `#${scan.id} - ${scan.target_origin}`;

                baselineSelect.appendChild(baselineOption);
                currentSelect.appendChild(currentOption);
            });

            currentSelect.selectedIndex = 0;
            baselineSelect.selectedIndex = 1;

        } catch (error) {
            console.error('Failed to load scan options:', error);

            baselineSelect.innerHTML = '';
            currentSelect.innerHTML = '';

            const baselineOption = document.createElement('option');
            baselineOption.value = '';
            baselineOption.textContent = 'Failed to load scans';
            baselineOption.disabled = true;
            baselineOption.selected = true;

            const currentOption = document.createElement('option');
            currentOption.value = '';
            currentOption.textContent = 'Failed to load scans';
            currentOption.disabled = true;
            currentOption.selected = true;

            baselineSelect.appendChild(baselineOption);
            currentSelect.appendChild(currentOption);
        }
    }

    loadOverview();
    loadscanoptions();

    const scanForm = document.getElementById('new-scan-form');

    scanForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const btn = scanForm.querySelector("button[type='submit']");
        const status = document.getElementById('scan-status');

        btn.disabled = true;
        btn.textContent = 'Scanning.......';

        status.textContent = 'Crawling target in progress.....';
        status.style.color = "";

        const target = document.getElementById('target-url').value.trim();
        const max_pages = parseInt(document.getElementById('max-pages').value, 10);
        const max_depth = parseInt(document.getElementById('max-depth').value, 10);

        try {
            const res = await fetch("/api/crawl", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target,
                    max_pages,
                    max_depth
                }),
            });

            if (res.ok) {
                const result = await res.json();

                status.textContent = "Scan completed successfully.";
                status.style.color = 'green';

                await loadOverview();
                await loadscanoptions();

                if (result.scan_id) {
                    await loadScanResources(result.scan_id);
                    await loadScanGraph(result.scan_id);
                }
            } else {
                const err = await res.json();

                status.textContent = err.error || 'Scan failed.';
                status.style.color = 'red';
            }
        } catch (networkError) {
            status.textContent = networkError.message || 'Network error occurred.';
            status.style.color = 'red';
        } finally {
            btn.disabled = false;
            btn.textContent = 'Launch Scan';
        }
    });

    async function loadScanResources(scanId) {
        const inventoryCard = document.getElementById('inventory-card');
        const scanInfo = document.getElementById('inventory-scan-info');
        const tbody = document.getElementById('inventory-table-body');

        try {
            const res = await fetch(`/api/scans/${scanId}/resources`);

            if (!res.ok) {
                throw new Error(`Failed to load resources from HTTP (${res.status})`);
            }

            const resources = await res.json();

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

                statusCell.textContent = isUnchecked
                    ? 'Not checked yet'
                    : item.observed_status;

                const seenCell = document.createElement('td');
                seenCell.textContent = item.first_seen_at;

                row.append(urlCell, typeCell, statusCell, seenCell);
                tbody.appendChild(row);
            });
        } catch (err) {
            console.error('Error loading scan resources:', err);

            inventoryCard.style.display = 'block';
            scanInfo.textContent = `Error loading resources for Scan #${scanId}`;

            tbody.innerHTML = '';

            const row = document.createElement('tr');
            const cell = document.createElement('td');

            cell.colSpan = 4;
            cell.textContent = 'Scan resources failed to load. Please try again.';

            row.appendChild(cell);
            tbody.appendChild(row);
        }
    }

    const SVG_NS = "http://www.w3.org/2000/svg";

    const NODE_COLORS = {
        page: "#3b82f6",
        scripts: "#f59e0b",
        stylesheets: "#8b5cf6",
        form: "#10b981",
        default: "#64748b",
    };

    function SVG(tagName, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tagName);

        for (const [key, value] of Object.entries(attrs)) {
            el.setAttribute(key, value);
        }

        return el;
    }

    async function loadScanGraph(scanId) {
        const graphCard = document.getElementById("graph-card");
        const svg = document.getElementById("attack-graph-svg");
        const graphInfo = document.getElementById("graph-info");
        const nodeDetails = document.getElementById("graph-node-details");

        graphCard.style.display = "block";
        graphCard.hidden = false;

        svg.innerHTML = "";

        if (nodeDetails) {
            nodeDetails.textContent = "Click a node to inspect its details.";
        }

        try {
            const res = await fetch(`/api/scans/${scanId}/graph`);

            if (!res.ok) {
                throw new Error(`Failed to load graph from HTTP (${res.status})`);
            }

            const data = await res.json();

            const nodes = data.nodes || [];
            const edges = data.edges || [];

            graphInfo.textContent = `Scan #${scanId} - ${nodes.length} nodes, ${edges.length} edges`;

            if (nodes.length === 0) {
                const empty = SVG("text", {
                    x: "50%",
                    y: "50%",
                    "text-anchor": "middle",
                    "dominant-baseline": "middle",
                    fill: "#64748b",
                    "font-size": "14",
                });

                empty.textContent = "No graph nodes found for this scan.";
                svg.appendChild(empty);

                return;
            }

            const vb = svg.viewBox.baseVal;
            const width = vb && vb.width ? vb.width : 800;
            const height = vb && vb.height ? vb.height : 600;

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

                nodeMap.set(node.id, {
                    node,
                    x,
                    y
                });
            });

            edges.forEach((edge) => {
                const src = nodeMap.get(edge.source);
                const tgt = nodeMap.get(edge.target);

                if (src && tgt) {
                    const line = SVG("line", {
                        x1: src.x,
                        y1: src.y,
                        x2: tgt.x,
                        y2: tgt.y,
                        stroke: "#cbd5e1",
                        "stroke-width": "1.5",
                    });

                    svg.appendChild(line);
                }
            });

            nodeMap.forEach(({ node, x, y }, nodeId) => {
                const group = SVG("g", {
                    style: "cursor: pointer;",
                });

                const circle = SVG("circle", {
                    cx: x,
                    cy: y,
                    r: "14",
                    fill: NODE_COLORS[node.resource_type] || NODE_COLORS.default,
                    stroke: "#ffffff",
                    "stroke-width": "2",
                });

                const label = SVG("text", {
                    x: x,
                    y: y + 26,
                    "text-anchor": "middle",
                    fill: "#e2e8f0",
                    "font-size": "12",
                });

                label.textContent = node.label || node.url;

                group.append(circle, label);

                group.addEventListener("click", () => {
                    const connectedCount = edges.filter(
                        (e) => e.source === nodeId || e.target === nodeId
                    ).length;

                    const isUnchecked =
                        node.status === 0 ||
                        node.status === null ||
                        node.status === undefined;

                    const statusText = isUnchecked
                        ? "Not checked yet"
                        : node.status;

                    if (nodeDetails) {
                        nodeDetails.textContent =
                            `URL: ${node.url} | Type: ${node.resource_type} | Status: ${statusText} | Connected edges: ${connectedCount}`;
                    }
                });

                svg.appendChild(group);
            });
        } catch (err) {
            console.error("Error loading scan graph:", err);
            graphInfo.textContent = `Error loading graph for Scan #${scanId}`;
        }
    }

    async function compareScans() {
        const baselineSelect = document.getElementById("baseline-scan-select");
        const currentSelect = document.getElementById("current-scan-select");
        const summary = document.getElementById("compare-summary");
        const tbody = document.getElementById("compare-table-body");

        const baselineId = baselineSelect.value;
        const currentId = currentSelect.value;

        if (!baselineId || !currentId || baselineId === currentId) {
            summary.textContent = "Please select two different scans to compare.";
            return;
        }

        summary.textContent = "Comparing scans...";
        tbody.innerHTML = "";

        try {
            const res = await fetch(
                `/api/diff?baseline=${encodeURIComponent(baselineId)}&current=${encodeURIComponent(currentId)}`
            );

            if (!res.ok) {
                let errorMessage = "Failed to compare scans.";

                try {
                    const err = await res.json();
                    errorMessage = err.error || errorMessage;
                } catch (jsonError) {
                    console.error("Failed to read comparison error:", jsonError);
                }

                summary.textContent = errorMessage;
                return;
            }

            const data = await res.json();

            summary.textContent =
                `Newly Discovered: ${data.new_count} | ` +
                `Modified: ${data.modified_count} | ` +
                `Not Rediscovered: ${data.not_rediscovered_count} | ` +
                `Unchanged: ${data.unchanged_count}`;

            tbody.innerHTML = "";

            if (!data.diffs || data.diffs.length === 0) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");

                cell.colSpan = 5;
                cell.textContent = "No differences were found between these scans.";

                row.appendChild(cell);
                tbody.appendChild(row);

                return;
            }

            const categoryLabels = {
                new: "Newly Discovered",
                modified: "Modified",
                not_rediscovered: "Not Rediscovered",
                unchanged: "Unchanged"
            };

            const categoryColors = {
                new: "#16a34a",
                modified: "#d97706",
                not_rediscovered: "#ea580c",
                unchanged: "#64748b"
            };

            function formatStatus(status) {
                if (status === null || status === undefined) {
                    return "-";
                }

                if (status === 0) {
                    return "Not checked";
                }

                return String(status);
            }

            data.diffs.forEach((item) => {
                const row = document.createElement("tr");

                const urlCell = document.createElement("td");
                urlCell.textContent = item.url;

                const typeCell = document.createElement("td");
                typeCell.textContent = item.resource_type;

                const categoryCell = document.createElement("td");
                categoryCell.textContent =
                    categoryLabels[item.category] || item.category;

                categoryCell.style.color =
                    categoryColors[item.category] || "#64748b";

                const oldStatusCell = document.createElement("td");
                oldStatusCell.textContent = formatStatus(item.old_status);

                const newStatusCell = document.createElement("td");
                newStatusCell.textContent = formatStatus(item.new_status);

                row.append(
                    urlCell,
                    typeCell,
                    categoryCell,
                    oldStatusCell,
                    newStatusCell
                );

                tbody.appendChild(row);
            });

        } catch (error) {
            console.error("Error comparing scans:", error);

            summary.textContent =
                error.message || "An error occurred while comparing scans.";
        }
    }

    document.getElementById("compare-scans-btn")
        .addEventListener("click", compareScans);
});