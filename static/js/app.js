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
    });


