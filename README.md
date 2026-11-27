hii everyone u already know my name as u already readed the github profile so here i have built the redscope with python, flask, sqlite, html, css ,vanilla javascript and added some comments in some files and also this is my first project that i have build an dashboard , if any problem arises in the project or is there any need of improvement contact me i will try to reach u as soon as possible,  so let's start the project explanation :- 

RedScope :-: Evidence Driven Attack Surface Intelligence :- it explains that from a web crawler where that only dumps a group urls and forgets them, this RedScope project tracks how each resource was found , maps the relationship in a graph and compares scan snapshots over time to spot changes 

Live Interactive Demo (GitHub Pages): https://mohammadjunedmalik.github.io/Redscope/
(The live link hosts a static interactive dashboard demo from `docs/` with preloaded sample scan snapshots, SVG attack surface graph inspection, and scan diffing. Run `python3 app.py` locally for live HTTP crawling and SQLite persistence.)

"What i have built till now"
-Strict same-origin scope & url normalization
-bounded BFS web crawler configured with max pages and depth
-evidence & confidence tracking 
-passive openapi / swagger importer
-SQLite historical snapshots
-scan comparison
-automated test suite

"About the files"
-app.py: implemented the flask server and rest api
-main.py: added the cli entry points here
-redscope/config.py: it's the central scanconfig limits and DB/report paths here
-redscope/urls.py & redscope/scope.py: added the normalization and same-origin validation in both files 
-redscope/fetch.py & redscope/extracter.py & redscope/crawler.py : added the http fetcher, html link/script/stylesheet/form extracter and bfs crawler in these files
-redscope/evidence.py : here is the evidence categories, confidence explanations and page evidence builder 
-redscope/db.py: here sqlite scheme initialization and persistance helper
-redscope/api.py: here is the openapi/swagger json parser
-redscope/graph.py: here is the directed graph builder
-redscope/compare.py: here is the engine of different scans
-redscope/cli.py: here is the banner and cli subcommands
-templates/index.html & static/js/app.js : these are the web dashboard, svg graph renderer and comparison UI 
-tests/ : in this folder there total 12 py tests here 
-requirement.txt - here are the python dependencies

"What u need " & "How to run it"
-Linux/ windows/ macOS & python 3.10+
1. virtual environment:- python3 -m venv venv then:- pip install -r requirement.txt

2. Start Dashboard:- python3 app.py then visit http://127.0.0.1:5000

3. CLI commands :- 
for Crawl:- python3 main.py crawl --target http://127.0.0.1:8000 --project Demo --max-pages 10 --max-depth 2
for compare scans:- python3 main.py diff --baseline 1 --current 2
for Export graph json :- python3 main.py graph --scan 1 --output reports/graph.json

and for import openapi spec:-  python3 main.py import-api --file openapi.json --project Demo 

4. Run the tests :- PYTHONPATH=. python3 -m pytest tests/ -v 