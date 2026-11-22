import pytest
from app import app
from redscope.db import init_db, get_db, create_project, save_resource
import redscope.config


@pytest.fixture
def client(tmp_path, monkeypatch):
    db = tmp_path / "test.db"
    config = monkeypatch.setattr("redscope.config.db_path", str(db))
    init = init_db(str(db))
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client


def test_index(client):
    res = client.get('/')
    assert res.status_code == 200
    assert b"Redscope" in res.data 

def test_overview(client):
    res = client.get('/api/overview')
    Json = res.get_json()
    assert Json["total_projects"] == 0
    assert Json["total_scans"] == 0
    assert Json["total_resources"] == 0
    assert Json["recent_scans"] == []


def test_create_project(client):
    res = client.post('/api/projects', json={"name" : "Alpha Target"})
    data = res.get_json()
    assert res.status_code == 200
    assert data["name"] == "Alpha Target"
    assert data["id"] == 1

def test_validation(client):
    res1 = client.post('/api/projects', json={})
    assert res1.status_code == 400
    assert "error" in res1.get_json()

    res2 = client.post('/api/projects', json={"name" : ""})
    assert res2.status_code == 400
    assert "error" in res2.get_json()

def test_get_project(client):
    client.post('/api/projects', json={"name" : "Project Beta"})
    res = client.get('/api/projects')
    assert res.status_code == 200
    assert len(res.get_json()) == 1
    assert res.get_json()[0]["name"] == "Project Beta"


def test_scans_empty(client):
    res = client.get('/api/scans')
    assert res.status_code == 200
    assert res.get_json() == []
    not_res = client.get('/api/scans/999')
    assert not_res.status_code == 404
    assert "error" in not_res.get_json()
    res_graph = client.get('/api/scans/999/graph')
    assert res_graph.status_code == 404
    assert "error" in res_graph.get_json()

def test_res_graph(client):
    db = get_db()
    pro = create_project(db, "Test Target")
    db.execute("INSERT INTO  scans (project_id, target_origin, status) VALUES (1, 'http://test.com', 'completed')")
    res_id = save_resource(db, 'http://test.com/login', 'page')
    db.execute("INSERT INTO scan_resources(scan_id, resource_id, observed_status) VALUES (1, ?, 200)", (res_id, ))
    db.commit()
    db.close()
    res_scan_1 = client.get('/api/scans')
    assert res_scan_1.status_code == 200
    assert len(res_scan_1.get_json()) == 1
    assert res_scan_1.get_json()[0]["target_origin"] == "http://test.com"
    res_scan_2 = client.get('/api/scans/1')
    assert res_scan_2.status_code == 200
    assert res_scan_2.get_json()["id"] == 1
    res_resources = client.get('/api/scans/1/resources')
    assert len(res_resources.get_json()) == 1
    assert res_resources.get_json()[0]["normalized_url"] == "http://test.com/login"
    res_graph = client.get('/api/scans/1/graph')
    assert res_graph.status_code == 200
    graph = res_graph.get_json()
    assert "nodes" in graph
    assert "edges" in graph 


def test_diff(client):
    res =  client.get('/api/diff')
    assert res.status_code == 400
    assert "error" in res.get_json()
    res_404 = client.get('/api/diff?baseline=999¤t==998')
    assert res_404.status_code == 400
    assert "error" in res_404.get_json()



def test_crawl_scope(client):
    res_empty = client.post('/api/crawl', json={})
    assert res_empty.status_code == 400
    assert "error" in res_empty.get_json()
    res_bad = client.post('/api/crawl', json={"target" : "ftp://invalid-scheme.com"})
    assert res_bad.status_code == 400
    assert "error" in res_bad.get_json()


def test_api(client):
    res_bad = client.post('/api/import-api', json={"project": 1, "spec": {}})
    assert res_bad.status_code == 400
    pro = client.post('/api/projects', json={"name" : "API Target"})
    spec = {"openapi" : "3.0.0", "info" : {"title" : "Test API", "version" : "1.0", } , "paths" : {"/api/users" : {"get":{}}}}
    res = client.post('/api/import-api', json={"project" : 1, "spec" : spec})
    assert res.status_code == 201
    data = res.get_json()
    assert data["title"] == "Test API"
    assert data["operation_count"] == 1
    assert "spec_id" in data
    