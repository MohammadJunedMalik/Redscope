document.addEventListener('DOMContentLoaded', () => { 
    async function loadOverview() {
        try {
            const response = await fetch('/api/overview')
            if (!response.ok) {
                throw new Error(`http error , status : ${response.status}`)
            }
            const data = await response.json()
            document.getElementById('total-projects').textContent = data.total_projects
            document.getElementById('total-scans').textContent = data.total_scans
            document.getElementById('total-resources').textContent = data.total_resources
            const tbody = document.getElementById('recent-scans-body')
            tbody.innerHTML = ''
            if (!data.recent_scans || data.recent_scans.length === 0) {
                const emptyRow  = document.createElement('tr');
                const emptyCell = document.createElement('td');
                emptyCell.colSpan = 4;
                emptyCell.textContent = "no scans recorded here yet";
                emptyRow.appendChild(emptyCell);
                tbody.appendChild(emptyRow);}
            else {
                data.recent_scans.forEach((scan) => {
                    const row = document.createElement('tr');
                    const idCell = document.createElement('td');
                    idCell.textContent = scan.id; 
                    const originCell = document.createElement('td')
                    originCell.textContent = scan.target_origin;
                    const startedCell = document.createElement('td')
                    startedCell.textContent = scan.started_at;
                    const statusCell = document.createElement('td')
                    statusCell.textContent = scan.status;
                    row.append(idCell, originCell, startedCell, statusCell);
                    tbody.appendChild(row);

                });

            }}
        catch (error) {
            console.error('failed to load overview data:', error);

        } 
        }

    loadOverview();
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
        const max_pages = parseInt(document.getElementById('max-pages').value , 10);
        const max_depth = parseInt(document.getElementById('max-depth').value, 10);
        try {
            const res = await fetch("/api/crawl", { method : 'POST', headers : {'Content-Type' : 'application/json', }, body: JSON.stringify({ target, max_pages, max_depth, }), });
            if (res.ok) {
                status.textContent = "Scan completed Successfully ....";
                status.style.color = 'green';
                await loadOverview();

            }
            else {
                const err = await res.json();
                status.textContent = err.error || 'Scan Failed....';
                status.style.color = 'red';


            }
        } catch (networkError) {
                status.textContent = networkError.message || 'Network error occured here';
                status.style.color = 'red';
            } 
        finally {
                btn.disabled = false;
                btn.textContent = 'Launch Scan';
            }
        }); 
    });