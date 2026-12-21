from openjarvis.server import jarvis_personal as personal


def test_notes_are_explicit_and_clearable(monkeypatch, tmp_path):
    monkeypatch.setattr(personal, "get_data_dir", lambda: tmp_path)
    assert personal.explicit_memory("My favorite sport is golf") is None
    assert personal.notes() == ""
    assert "saved" in personal.explicit_memory("Remember that my favorite sport is golf")
    assert personal.notes() == "my favorite sport is golf"
    assert "golf" in personal.explicit_memory("Show my memory")
    personal.save_notes("")
    assert personal.notes() == ""


def test_analytics_routing():
    assert personal.analytics_requests("How many YouTube views in the last 30 days?") == [
        {"platform": "youtube", "report": "overview", "period": "last_30d"}
    ]
    assert personal.analytics_requests("Which Instagram reel was most viewed?")[0]["report"] == "content"
    assert personal.analytics_requests("Write a golf joke") == []


def test_credentials_not_saved(monkeypatch, tmp_path):
    monkeypatch.setattr(personal, "get_data_dir", lambda: tmp_path)
    reply = personal.explicit_memory("Remember that api key: example")
    assert "couldn't save" in reply
    assert personal.notes() == ""
