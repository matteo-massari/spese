from datetime import UTC, date, datetime

from app.tempo import giorno


def test_giorno_e_quello_di_roma_non_di_utc():
    assert giorno(datetime(2026, 12, 31, 23, 30, tzinfo=UTC)) == date(2027, 1, 1)  # 00:30 a Roma
    assert giorno(datetime(2026, 7, 31, 22, 30, tzinfo=UTC)) == date(2026, 8, 1)  # ora legale
    assert giorno(datetime(2026, 12, 15, 12, 0, tzinfo=UTC)) == date(2026, 12, 15)


def test_openapi_espone_mese_come_stringa_con_pattern():
    from app.main import crea_app

    s = crea_app().openapi()["components"]["schemas"]["ObiettivoIn"]["properties"]["dal_mese"]
    assert s["type"] == "string" and s["pattern"] == r"^\d{4}-(0[1-9]|1[0-2])$"
