"""Reduce airports.csv de OurAirports (dominio público) a ICAO → IATA, nombre y ciudad.

Uso: python3 tools/airports.py airports.csv api/app/data/airports.json
"""
import csv
import json
import re
import sys

source, target = sys.argv[1:]
table = {}
with open(source, encoding="utf-8", newline="") as file:
    for row in csv.DictReader(file):
        code = row["icao_code"].strip()
        if row["type"] != "closed" and re.fullmatch("[A-Z]{4}", code):
            table[code] = {"iata": row["iata_code"].strip() or None, "name": row["name"].strip(),
                           "city": row["municipality"].strip() or None}
with open(target, "w", encoding="utf-8") as file:
    json.dump(dict(sorted(table.items())), file, ensure_ascii=False, separators=(",", ":"))
print(len(table), "aeropuertos")
