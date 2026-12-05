def test_senza_credenziali(client):
    r = client.get("/api/auth/me")
    assert r.status_code == 401
    assert r.headers["content-type"].startswith("application/json")


def test_login(client):
    assert client.post("/api/auth/login", json={"password": "no"}).status_code == 401
    assert client.post("/api/auth/login", json={"password": "pw"}).status_code == 204
    assert client.get("/api/auth/me").json() == {"chi": "utente"}


def test_bearer(client):
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer tok"})
    assert r.json() == {"chi": "claude"}
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer sbagliato"})
    assert r.status_code == 401


def test_logout(client):
    client.post("/api/auth/login", json={"password": "pw"})
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401
