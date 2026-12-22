"""Tests for the opt-in read-only social connector."""
import json
from unittest.mock import MagicMock, patch

from openjarvis.tools.social_analytics import SocialAnalyticsTool


def test_missing_key(monkeypatch):
    monkeypatch.delenv("WINDSOR_API_KEY", raising=False)
    result = SocialAnalyticsTool().execute(platform="youtube", report="overview", period="last_7d")
    assert not result.success


def test_invalid_platform_never_calls_network(monkeypatch):
    monkeypatch.setenv("WINDSOR_API_KEY", "test-key")
    with patch("openjarvis.tools.social_analytics._query") as query:
        result = SocialAnalyticsTool().execute(platform="https://example.com", report="overview", period="last_7d")
    assert not result.success
    query.assert_not_called()


def test_read_only_query_and_redaction(monkeypatch):
    monkeypatch.setenv("WINDSOR_API_KEY", "test-key")
    response = MagicMock()
    response.status = 200
    response.read.return_value = json.dumps({"data": [{"video_title": "test-key", "views": 42, "api_key": "test-key"}]}).encode()
    with patch("openjarvis.tools.social_analytics.http.client.HTTPSConnection") as factory:
        connection = factory.return_value
        connection.getresponse.return_value = response
        result = SocialAnalyticsTool().execute(platform="youtube", report="content", period="last_7d")
    assert result.success
    assert "test-key" not in result.content
    assert json.loads(result.content)["rows"] == [{"video_title": "[redacted]", "views": 42}]
    assert connection.request.call_args.args[0] == "GET"
    factory.assert_called_once_with("connectors.windsor.ai", timeout=12)
    connection.close.assert_called_once()


def test_numeric_strings_and_zero():
    from openjarvis.tools.social_analytics import normalize_rows

    result = normalize_rows("instagram", "overview", "last_7d", [
        {"date": "2026-12-14", "views": "4,531"},
        {"date": "2026-12-15", "views": 0},
    ])
    assert result["total_reported_views"] == 4531
    assert result["returned_days"] == 2


def test_empty_and_partial_are_not_zero():
    from openjarvis.tools.social_analytics import normalize_rows

    assert normalize_rows("instagram", "overview", "last_7d", [])["status"] == "no_data"
    result = normalize_rows("instagram", "overview", "last_7d", [
        {"date": "2026-12-14", "views": 5},
        {"date": "2026-12-15", "views": None},
    ])
    assert result["total_reported_views"] is None


def test_content_rank():
    from openjarvis.tools.social_analytics import normalize_rows

    result = normalize_rows("instagram", "content", "last_30d", [
        {"media_id": "a", "media_views": 1},
        {"media_id": "b", "media_views": "50,000"},
    ])
    assert result["top_content"][0]["media_id"] == "b"
    assert result["total_reported_views"] is None


def test_youtube_quota_error_not_retried(monkeypatch):
    monkeypatch.setenv("WINDSOR_API_KEY", "test-key")
    response = MagicMock()
    response.status = 400
    response.read.return_value = b'{"error":"Daily YouTube API quota used up; private-account@example.test test-key"}'
    with patch("openjarvis.tools.social_analytics.http.client.HTTPSConnection") as factory:
        factory.return_value.getresponse.return_value = response
        result = SocialAnalyticsTool().execute(platform="youtube", report="overview", period="last_7d")
    payload = json.loads(result.content)
    assert not result.success
    assert payload["error_code"] == "quota_exhausted"
    assert payload["retry_automatically"] is False
    assert "private-account" not in result.content
    assert "test-key" not in result.content
    factory.assert_called_once()


def test_youtube_authorization_and_invalid_request():
    from openjarvis.tools.social_analytics import _youtube_error

    assert _youtube_error(401, b"Unauthorized", "overview", "last_7d")["error_code"] == "authorization"
    assert _youtube_error(400, b"Invalid date", "overview", "last_7d")["error_code"] == "invalid_request"


def test_instagram_http_error_unchanged(monkeypatch):
    monkeypatch.setenv("WINDSOR_API_KEY", "test-key")
    response = MagicMock()
    response.status = 400
    with patch("openjarvis.tools.social_analytics.http.client.HTTPSConnection") as factory:
        factory.return_value.getresponse.return_value = response
        result = SocialAnalyticsTool().execute(platform="instagram", report="overview", period="last_7d")
    assert json.loads(result.content) == {"error": "Analytics provider returned HTTP 400"}
    response.read.assert_not_called()
