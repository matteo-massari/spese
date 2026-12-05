from datetime import date

import pytest

from app.csv_banca import data_iso, euro_in_cent, leggi_csv

CSV = """﻿Data;Descrizione;Tipo;Importo (EUR);Categoria
01/01/2027;CONAD;POS;-1.250,50;Spesa
01/01/2027;CONAD;POS;-1.250,50;Spesa
13/01/2027;ACME SRL;Stipendio;2000,00;Stipendio
14/01/2027;BAR;POS;-3,00;
"""


def test_euro_in_cent():
    assert euro_in_cent("-1.250,50") == -125050
    assert euro_in_cent("0,1") == 10


@pytest.mark.parametrize("cattivo", ["abc", "1,234", "inf", "nan", "1e999999999"])
def test_euro_in_cent_non_valido(cattivo):
    with pytest.raises(ValueError):
        euro_in_cent(cattivo)


def test_data_iso():
    assert data_iso("13/01/2027") == date(2027, 1, 13)


def test_leggi_csv_data_non_valida_cita_la_riga():
    with pytest.raises(ValueError, match="riga 2"):
        leggi_csv("Data;Descrizione;Tipo;Importo (EUR);Categoria\n32/01/2027;X;;-1,00;Spesa\n")


def test_leggi_csv_banca_con_bom():
    righe = leggi_csv(CSV)
    assert len(righe) == 4
    assert righe[0].data == date(2027, 1, 1)
    assert righe[0].importo_cent == -125050
    assert righe[-1].categoria == "Da verificare"


def test_leggi_csv_campo_enorme_e_valore_overflow_citano_la_riga():
    testa = "Data;Descrizione;Tipo;Importo (EUR);Categoria\n"
    with pytest.raises(ValueError, match="riga 2"):
        leggi_csv(testa + "01/01/2027;X;;1e999999999;Spesa\n")
    with pytest.raises(ValueError):
        leggi_csv(testa + "01/01/2027;" + "x" * 200_000 + ";;1,00;Spesa\n")
