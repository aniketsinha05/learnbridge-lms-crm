from conftest import ADMIN, MENTOR, OTHER_MENTOR, PASSWORD, auth


def test_new_lead_to_student_feedback(client):
    admin, mentor = auth(ADMIN), auth(MENTOR)

    # CRM: add a lead, follow it up and qualify it
    response = client.post("/leads", headers=admin,
                           json={"lead_source": "Website", "city": "Nagpur"})
    assert response.status_code == 201
    lead = f"/leads/{response.json()['lead_id']}"
    assert response.json()["status"] == "new"

    response = client.post("/followups", headers=mentor, json={
        "lead_id": response.json()["lead_id"], "note": "Send the syllabus"})
    assert response.status_code == 201
    followup = f"/followups/{response.json()['followup_id']}"
    response = client.patch(followup, headers=mentor, json={"status": "done"})
    assert response.json()["status"] == "done"

    response = client.patch(lead, headers=mentor, json={"status": "qualified"})
    assert response.json()["status"] == "qualified"

    # Convert the lead into an enrolled student
    student = {"full_name": "Flow Student", "email": "flow@example.com",
               "password": PASSWORD, "course_id": 1}
    response = client.post(f"{lead}/convert", headers=admin, json=student)
    assert response.status_code == 201
    enrolment_id = response.json()["enrolment_id"]
    user_id = response.json()["user_id"]
    assert client.get(lead, headers=admin).json()["status"] == "converted"
    assert client.post(f"{lead}/convert", headers=admin,
                       json=student).status_code == 409

    # Assign a mentor, who then sees the student by name
    response = client.patch(f"/enrolments/{enrolment_id}/mentor",
                            headers=admin, json={"mentor_id": MENTOR})
    assert response.status_code == 200
    rows = client.get("/courses/1/enrolments", headers=mentor).json()
    row = next(r for r in rows if r["enrolment_id"] == enrolment_id)
    assert (row["student_name"], row["mentor_name"]) == ("Flow Student", "User 2")
    assert client.get("/courses/1/enrolments",
                      headers=auth(OTHER_MENTOR)).json() == []
    assert client.get(f"/students/{user_id}/progress",
                      headers=mentor).status_code == 200

    # LMS: the student signs in, sees the course and gives feedback
    response = client.post("/auth/login", data={
        "username": student["email"], "password": PASSWORD})
    assert response.status_code == 200
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    progress = client.get("/me/progress", headers=headers).json()
    assert [p["enrolment_id"] for p in progress] == [enrolment_id]

    response = client.post("/feedback", headers=headers, json={
        "enrolment_id": enrolment_id, "rating": 5, "comment": "Clear lessons"})
    assert response.status_code == 201
    feedback = client.get("/feedback", headers=mentor).json()
    assert "Clear lessons" in [f["comment"] for f in feedback]
