import pytest

from conftest import (ADMIN, INACTIVE, MENTOR, OTHER_MENTOR, PASSWORD, STUDENT,
                      auth)


def login(client, user_id, password=PASSWORD):
    return client.post("/auth/login", data={
        "username": f"user{user_id}@example.com", "password": password})


def test_login_gives_a_working_token(client):
    response = login(client, ADMIN)
    assert response.status_code == 200
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/auth/me", headers=headers).json()["role"] == "admin"


@pytest.mark.parametrize("user_id,password", [
    (ADMIN, "wrong-password"), (99, PASSWORD), (INACTIVE, PASSWORD)])
def test_login_is_refused(client, user_id, password):
    assert login(client, user_id, password).status_code == 401


def test_missing_bad_or_deactivated_token_is_refused(client):
    assert client.get("/leads").status_code == 401
    assert client.get("/leads", headers={"Authorization": "Bearer x"}).status_code == 401
    assert client.get("/auth/me", headers=auth(INACTIVE)).status_code == 401


@pytest.mark.parametrize("user_id,method,path", [
    (STUDENT, "get", "/leads"),
    (STUDENT, "get", "/users"),
    (STUDENT, "get", "/stats"),
    (STUDENT, "get", "/exports/report"),
    (MENTOR, "post", "/uploads/leads"),
    (MENTOR, "patch", "/users/4"),
    (MENTOR, "get", "/me/progress"),
    (ADMIN, "get", "/me/scores"),
])
def test_wrong_role_is_forbidden(client, user_id, method, path):
    response = client.request(method, path, headers=auth(user_id))
    assert response.status_code == 403


def test_mentor_sees_only_own_students(client):
    path = f"/students/{STUDENT}/progress"
    assert client.get(path, headers=auth(MENTOR)).status_code == 200
    assert client.get(path, headers=auth(OTHER_MENTOR)).status_code == 404
    assert client.get("/users", headers=auth(OTHER_MENTOR)).json() == []
