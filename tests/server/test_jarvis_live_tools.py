from unittest.mock import AsyncMock, patch

import pytest

from openjarvis.server.jarvis_live_tools import dispatch


@pytest.mark.asyncio
async def test_weather_tool_dispatch():
    with patch("openjarvis.server.jarvis_live_tools.weather", new_callable=AsyncMock) as fetch:
        fetch.return_value = {"source": "Open-Meteo"}
        result = await dispatch("weather", {"city": "Chicago"})
        assert result["source"] == "Open-Meteo"
        fetch.assert_awaited_once_with({"city": "Chicago"})


@pytest.mark.asyncio
async def test_unknown_tool_rejected():
    assert "error" in await dispatch("publish", {})
    assert "error" in await dispatch("weather", "invalid")


@pytest.mark.asyncio
async def test_empty_memory_rejected():
    assert "error" in await dispatch("personal_notes", {"action": "remember", "note": ""})
