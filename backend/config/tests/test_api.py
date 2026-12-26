import contracts


def test_health_answers_without_a_database(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "themes": len(contracts.themes())}
    assert contracts.themes()
