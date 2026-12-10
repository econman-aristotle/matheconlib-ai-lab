"""Check the published cells and trim a locally collected 2024 Atlas release."""
import argparse
import csv
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
TABLES = ("B01003", "B19013")
COLUMNS = ["GEOID", *(f"{table}_001{suffix}" for table in TABLES for suffix in "EM")]


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("acs_cache", type=Path, help="Cache from collect-census.py")
    parser.add_argument("archive", type=Path, help="Output of both Census collectors")
    parser.add_argument("--check", action="store_true", help="Check instead of updating release.json")
    args = parser.parse_args()
    cases = read_json(HERE / "published.json")
    expected = {f"1400000US{t['geoid']}": t for case in cases for t in case["tracts"]}
    for table in TABLES:
        with (args.acs_cache / f"{table}.dat").open(encoding="utf-8-sig", newline="") as source:
            observed = {
                row["GEO_ID"]: [int(row[f"{table}_{suffix}001"]) for suffix in "EM"]
                for row in csv.DictReader(source, delimiter="|") if row["GEO_ID"] in expected
            }
        if observed != {geoid: tract[table] for geoid, tract in expected.items()}:
            parser.error(f"Published cells differ from the official {table} table")

    manifest = read_json(args.archive / "manifest.json")
    gis = read_json(args.archive / "gis.json")
    if manifest["year"] != 2024 or gis["year"] != 2024:
        parser.error("Expected a matching 2024 ACS and GIS release")
    fips = {case["fips"] for case in cases}
    files = {
        "manifest.json": {"year": manifest["year"], "variables": [
            v for v in manifest["variables"] if v["id"] in COLUMNS
        ]},
        "counties.json": [c for c in read_json(args.archive / "counties.json") if c["geoid"] in fips],
    }
    for case in cases:
        county = case["fips"]
        tracts = {t["geoid"] for t in case["tracts"]}
        mapped = {t["geoid"] for t in case["tracts"] if t["mapped"]}
        table_path, map_path = f"county/{county}.json", f"geometry/{county}.geojson"
        raw = read_json(args.archive / table_path)
        select = [raw["columns"].index(c) for c in COLUMNS]
        rows = [[row[i] for i in select] for row in raw["rows"] if row[select[0]] in tracts]
        shapes = [f for f in read_json(args.archive / map_path)["features"] if f["id"] in tracts]
        if {row[0] for row in rows} != tracts or {f["id"] for f in shapes} != mapped:
            parser.error(f"Published row or polygon membership differs for county {county}")
        files[table_path] = {"columns": COLUMNS, "rows": rows}
        files[map_path] = {"type": "FeatureCollection", "features": shapes}

    rendered = "{\n" + ",\n".join(
        f"  {json.dumps(path)}: {json.dumps(payload, ensure_ascii=False, separators=(',', ':'), allow_nan=False)}"
        for path, payload in files.items()
    ) + "\n}\n"
    output = HERE / "release.json"
    if args.check:
        if output.read_text(encoding="utf-8") != rendered:
            parser.error("release.json differs from the collected release excerpt")
    else:
        output.write_text(rendered, encoding="utf-8", newline="\n")
    print(f"Verified {len(expected)} published tracts against both ACS tables; checked 2024 polygon membership.")


if __name__ == "__main__":
    main()
