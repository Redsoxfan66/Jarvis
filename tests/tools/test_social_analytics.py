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
