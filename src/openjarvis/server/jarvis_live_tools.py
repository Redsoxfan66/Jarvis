"""Bounded public weather and explicit memory tools for the voice client."""
import asyncio
import json
import logging

import httpx

logger = logging.getLogger(__name__)

TOOLS = [
    {"type": "function", "name": "weather", "description": "Get current weather and three-day forecast for a city named by the user. Ask for city if not known. Do not infer precise location.", "parameters": {"type": "object", "properties": {"city": {"type": "string"}, "region": {"type": "string"}}, "required": ["city"], "additionalProperties": False}},
    {"type": "function", "name": "personal_notes", "description": "Read saved personal notes, or save one short preference/project note ONLY when the user explicitly asks to remember it. Never save credentials or sensitive personal information. User can review or clear notes on the page.", "parameters": {"type": "object", "properties": {"action": {"type": "string", "enum": ["read", "remember"]}, "note": {"type": "string"}}, "required": ["action"], "additionalProperties": False}},
]


async def weather(args):
    city, region = args.get("city"), args.get("region", "")
    if not isinstance(city, str) or not 1 <= len(city.strip()) <= 80 or not isinstance(region, str) or len(region) > 80:
        return {"error": "Provide a city name and optional state or country."}
    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=False) as client:
            res = await client.get("https://geocoding-api.open-meteo.com/v1/search", params={"name": city.strip(), "count": 10, "language": "en", "format": "json"})
            res.raise_for_status()
            places = res.json().get("results", [])
            if region:
                places = [p for p in places if region.lower() in " ".join(str(p.get(k, "")) for k in ("admin1", "country", "country_code")).lower()]
            if not places:
                return {"error": "No matching city. Ask for city and full state or country name."}
            if len(places) > 1 and not region:
                return {"clarify": "Which city/state/country?", "options": [{k: p.get(k) for k in ("name", "admin1", "country")} for p in places[:5]]}
            p = places[0]
            res = await client.get("https://api.open-meteo.com/v1/forecast", params={"latitude": p["latitude"], "longitude": p["longitude"], "current": "temperature_2m,apparent_temperature,weather_code,wind_speed_10m", "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code", "temperature_unit": "fahrenheit", "wind_speed_unit": "mph", "timezone": "auto", "forecast_days": 3})
            res.raise_for_status()
            data = res.json()
            return {"source": "Open-Meteo", "place": {k: p.get(k) for k in ("name", "admin1", "country")}, "current": data.get("current"), "units": data.get("current_units"), "daily": data.get("daily"), "daily_units": data.get("daily_units"), "note": "Model forecast, not a live observation. WMO weather codes: 0 clear; 1-3 mainly clear to overcast; 45-48 fog; 51-67 drizzle/rain; 71-77 snow; 80-86 showers; 95-99 thunderstorm."}
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return {"error": "Weather provider unavailable. Do not invent weather."}


async def dispatch(name, args):
    if not isinstance(args, dict):
        return {"error": "Invalid tool arguments"}
    if name == "weather":
        return await weather(args)
    if name == "personal_notes":
        from openjarvis.server.jarvis_personal import explicit_memory, notes
        if args.get("action") == "read":
            return {"notes": await asyncio.to_thread(notes)}
        if args.get("action") == "remember":
            note = args.get("note")
            if not isinstance(note, str) or not 1 <= len(note) <= 300:
                return {"error": "Only short, explicitly requested preference or project notes."}
            result = await asyncio.to_thread(explicit_memory, "Remember that " + note)
            return {"result": result}
    return {"error": "Unsupported tool"}
