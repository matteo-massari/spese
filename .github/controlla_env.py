"""Confronta le variabili lette da backend/app/config.py con quelle elencate in .env.example."""
import ast
import re
import sys
from pathlib import Path

radice = Path(__file__).resolve().parent.parent
albero = ast.parse((radice / "backend/app/config.py").read_text())
classe = next(n for n in ast.walk(albero) if isinstance(n, ast.ClassDef) and n.name == "Impostazioni")
lette = {f"SPESE_{n.target.id.upper()}" for n in classe.body if isinstance(n, ast.AnnAssign)}
elencate = set(re.findall(r"^([A-Z][A-Z0-9_]*)=", (radice / ".env.example").read_text(), re.M))

errori = [f"manca in .env.example: {v}" for v in sorted(lette - elencate)]
errori += [f"in .env.example ma non letta dall'API: {v}" for v in sorted(elencate - lette)]
print("\n".join(errori) or f"ok: {len(lette)} variabili allineate")
sys.exit(1 if errori else 0)
