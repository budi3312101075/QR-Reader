"""Pakai: python release.py [versi]   (tanpa versi = ambil dari package.json)"""
import hashlib
import json
import os
import shutil
import sys

here = os.path.dirname(os.path.abspath(__file__))
web_dist = os.path.join(here, '..', 'dist')  
release_dir = os.path.join(here, 'release')

if len(sys.argv) > 1:
    version = sys.argv[1]
else:
    with open(os.path.join(here, '..', 'package.json'), encoding='utf-8') as f:
        version = json.load(f)['version']

if not os.path.exists(os.path.join(web_dist, 'index.html')):
    sys.exit('frontend/dist/index.html tidak ada. Jalankan npm run build dulu.')

os.makedirs(release_dir, exist_ok=True)
name = f'dist-{version}'
path = shutil.make_archive(os.path.join(release_dir, name), 'zip', web_dist)

with open(path, 'rb') as f:
    digest = hashlib.sha256(f.read()).hexdigest()

with open(os.path.join(release_dir, 'version.json'), 'w', encoding='utf-8') as f:
    json.dump({'version': version, 'file': f'{name}.zip', 'sha256': digest}, f)

print(f'Versi {version} siap. Upload release/ ke server, version.json paling terakhir.')