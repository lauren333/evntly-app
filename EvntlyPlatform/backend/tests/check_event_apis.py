
import os
import requests
from dotenv import load_dotenv

load_dotenv()

TIMEOUT = 20


def check_fields(events, source):
    print(f"\n--- {source} FIELD CHECK ---")
    print(f"Total events returned: {len(events)}")

    if not events:
        print("EMPTY RESPONSE - No events returned")
        return

    fields = {
        "Title": lambda e: e.get("title") or e.get("name"),
        "Date": lambda e: e.get("datetime_local") or e.get("dtstart")
                    or e.get("startDate")
                    or e.get("dates", {}).get("start", {}).get("localDate"),
        "Venue": lambda e: e.get("venue", {}).get("name")
                    if isinstance(e.get("venue"), dict)
                    else e.get("event-location") or e.get("location"),
        "Description": lambda e: e.get("description") or e.get("desc")
                    or e.get("info") or e.get("shortDesc"),
        "Image": lambda e: e.get("image")
                    or e.get("imageUrl")
                    or (e.get("images") or [{}])[0].get("url"),
        "URL": lambda e: e.get("url") or e.get("link")
                    or e.get("permalink"),
    }

    for field, getter in fields.items():
        populated = sum(
            1 for event in events
            if isinstance(event, dict) and getter(event)
        )

        print(f"{field:15}: {populated}/{len(events)} populated")

    print("\nSample event:")
    print(events[0])


def check_ticketmaster(city="New York"):
    print(f"\n========== TICKETMASTER: {city} ==========")

    key = os.getenv("TICKETMASTER_API_KEY")

    if not key:
        print("MISSING API KEY")
        return

    try:
        response = requests.get(
            "https://app.ticketmaster.com/discovery/v2/events.json",
            params={
                "apikey": key,
                "city": city,
                "size": 15
            },
            timeout=TIMEOUT
        )

        print("HTTP status:", response.status_code)
        response.raise_for_status()

        data = response.json()
        events = data.get("_embedded", {}).get("events", [])

        print("API total:", data.get("page", {}).get("totalElements"))
        check_fields(events, "Ticketmaster")

    except Exception as e:
        print("API ERROR:", e)


def check_seatgeek(city="New York"):
    print(f"\n========== SEATGEEK: {city} ==========")

    client_id = os.getenv("SEATGEEK_CLIENT_ID")
    client_secret = os.getenv("SEATGEEK_CLIENT_SECRET")

    if not client_id or not client_secret:
        print("MISSING API CREDENTIALS")
        return

    try:
        response = requests.get(
            "https://api.seatgeek.com/2/events",
            params={
                "client_id": client_id,
                "client_secret": client_secret,
                "venue.city": city,
                "per_page": 15
            },
            timeout=TIMEOUT
        )

        print("HTTP status:", response.status_code)
        response.raise_for_status()

        data = response.json()
        events = data.get("events", [])

        print("API total:", data.get("meta", {}).get("total"))
        check_fields(events, "SeatGeek")

    except Exception as e:
        print("API ERROR:", e)


def check_nyc():
    print("\n========== NYC GOV ==========")

    key = os.getenv("NYC_GOV_API_KEY")

    if not key:
        print("MISSING API KEY")
        return

    try:
        response = requests.get(
            "https://api.nyc.gov/calendar/discover",
            headers={
                "Ocp-Apim-Subscription-Key": key,
                "Accept": "application/json"
            },
            params={"limit": 50, "offset": 0},
            timeout=TIMEOUT
        )

        print("HTTP status:", response.status_code)
        response.raise_for_status()

        data = response.json()
        events = data.get("items", [])

        print("Response keys:", list(data.keys()))
        print("API total:", data.get("total", data.get("count")))

        check_fields(events, "NYC Gov")

    except Exception as e:
        print("API ERROR:", e)


def check_madrid():
    print("\n========== MADRID ==========")

    url = (
        "https://datos.madrid.es/dataset/300107-0-agenda-actividades-eventos/"
        "resource/300107-5-agenda-actividades-eventos-json/download/"
        "300107-5-agenda-actividades-eventos-json.json"
    )

    try:
        response = requests.get(url, timeout=TIMEOUT)

        print("HTTP status:", response.status_code)
        response.raise_for_status()

        data = response.json()
        events = data.get("@graph", [])

        check_fields(events, "Madrid")

    except Exception as e:
        print("API ERROR:", e)


if __name__ == "__main__":
    print("READ-ONLY API CHECK")
    print("MongoDB will NOT be accessed or modified.")

    check_ticketmaster("New York")
    check_seatgeek("New York")
    check_nyc()
    check_madrid()

    print("\nAPI CHECK FINISHED")