"""Pakai: python release.py [versi]   (tanpa versi = ambil dari package.json)"""
import hashlib
import json
import os
import shutil
import sys

PUBLISH_DIR = r'\\PEB-GM15G6RN\Shared\8. Application\1. QR Reader'

here = os.path.dirname(os.path.abspath(__file__))
web_dist = os.path.join(here, '..', 'dist')  # hasil build desktop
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

manifest = os.path.join(release_dir, 'version.json')
with open(manifest, 'w', encoding='utf-8') as f:
    json.dump({'version': version, 'file': f'{name}.zip', 'sha256': digest}, f)

if not os.path.isdir(PUBLISH_DIR):
    sys.exit(f'Folder share tidak bisa diakses: {PUBLISH_DIR}\nFile ada di {release_dir}')

# Zip dulu, version.json terakhir supaya user tidak download file setengah jadi
shutil.copy(path, PUBLISH_DIR)
temp = os.path.join(PUBLISH_DIR, 'version.json.tmp')
shutil.copy(manifest, temp)
os.replace(temp, os.path.join(PUBLISH_DIR, 'version.json'))

print(f'Versi {version} sudah dipublish ke {PUBLISH_DIR}')