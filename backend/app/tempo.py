from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

ROMA = ZoneInfo("Europe/Rome")


def giorno(istante: datetime) -> date:
    """Il giorno di calendario a Roma, non in UTC."""
    return istante.astimezone(ROMA).date()


def oggi() -> date:
    return giorno(datetime.now(UTC))  # dipendenza: i test la sovrascrivono con app.dependency_overrides
