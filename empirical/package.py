from pathlib import Path
import zipfile
root = Path(__file__).resolve().parents[1]
(root/'out').mkdir(exist_ok=True)
with zipfile.ZipFile(root/'out/worker.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in ('Preamble.lean','verified.json','v1.json','worker.py','bootstrap.sh'):
        z.write(root/'empirical'/name,name)
    for name in ('syllabus.json','sources.json'):
        z.write(root/'web'/name,name)
    for name in ('lean-toolchain','lakefile.toml','lake-manifest.json'):
        z.write(root/'lean'/name,'lean/'+name)
    for name in ('discover.py','frontier.py','observatory.py','indexer.py','registry.json','excluded.json'):
        z.write(root/'empirical'/name,name)
    for name in ('seed.gz','baseline.json'):
        z.write(root/'out/seed'/name,name)
