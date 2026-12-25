from conftest import ADMIN, auth


def upload(client, kind, text):
    return client.post(f"/uploads/{kind}", headers=auth(ADMIN),
                       files={"file": ("data.csv", text.encode(), "text/csv")})


def reasons(response):
    return {r["line"]: r["reason"] for r in response.json()["rejected"]}


def test_leads_good_rows_saved_and_bad_rows_reported(client):
    text = ("Lead Number,Lead Source,Converted\n"
            "1,google,1\n"   # line 2: good
            "1,Web,0\n"      # duplicate
            ",Web,0\n"       # missing key
            "2,Web,7\n")     # invalid value
    response = upload(client, "leads", text)
    assert response.json()["added"] == 1
    assert set(reasons(response)) == {3, 4, 5}
    lead = client.get("/leads", headers=auth(ADMIN)).json()[0]
    assert (lead["lead_source"], lead["status"]) == ("Google", "converted")


def test_uploading_the_same_leads_twice_adds_nothing(client):
    text = "Lead Number\n1\n2\n"
    assert upload(client, "leads", text).json()["added"] == 2
    assert upload(client, "leads", text).json()["added"] == 0


def test_feedback_is_cleaned_and_validated(client):
    text = ("enrolment_id,rating,comment\n"
            "1,5,<b>Great</b>   course\n"
            "1,5,Great course\n"   # duplicate after cleaning
            "9,5,x\n"              # no such enrolment
            "1,8,x\n")             # rating out of range
    response = upload(client, "feedback", text)
    assert response.json()["added"] == 1
    assert set(reasons(response)) == {3, 4, 5}
    saved = client.get("/feedback", headers=auth(ADMIN)).json()
    assert saved[0]["comment"] == "Great course"


def test_missing_column_and_empty_file_are_refused(client):
    assert upload(client, "leads", "Name\nx\n").status_code == 422
    assert upload(client, "leads", "").status_code == 422
