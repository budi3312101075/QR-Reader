import hashlib
import io
import json
import logging
import os
import sys
import tkinter as tk
import urllib.request
import zipfile
from tkinter import ttk

import webview

APP_NAME = 'QR Model Verify'
UPDATE_URL = 'http://172.16.111.234:5017/updates/qr-verify'
DATA_DIR = os.path.join(os.environ.get('LOCALAPPDATA', os.path.expanduser('~')), 'QRModelVerify')
CURRENT_FILE = os.path.join(DATA_DIR, 'current.txt')

os.makedirs(DATA_DIR, exist_ok=True)
logging.basicConfig(
    filename=os.path.join(DATA_DIR, 'update.log'),
    level=logging.INFO,
    format='%(asctime)s %(message)s',
)

# IP internal jangan lewat proxy kantor
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def resource_path(relative_path):
    base_path = getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_path, relative_path)


def current_version():
    try:
        with open(CURRENT_FILE, encoding='utf-8') as f:
            return f.read().strip()
    except OSError:
        return ''


def index_of(version):
    return os.path.join(DATA_DIR, 'versions', version, 'index.html')


def download(url, version):
    root = tk.Tk()
    root.title(f'Downloading {APP_NAME}')
    root.geometry('420x110')
    root.resizable(False, False)
    tk.Label(root, text=f'Downloading update {version}...').pack(pady=(20, 10))
    bar = ttk.Progressbar(root, length=380)
    bar.pack()
    root.update()
    try:
        with opener.open(url, timeout=15) as response:
            total = int(response.headers.get('Content-Length') or 0)
            data = io.BytesIO()
            while chunk := response.read(64 * 1024):
                data.write(chunk)
                if total:
                    bar['value'] = data.tell() * 100 / total
                root.update()
        return data.getvalue()
    finally:
        root.destroy()


def check_update():
    try:
        with opener.open(f'{UPDATE_URL}/version.json', timeout=5) as response:
            info = json.load(response)
        version = info['version']
        logging.info('lokal=%r server=%r', current_version(), version)
        if version == current_version() and os.path.exists(index_of(version)):
            return
        data = download(f'{UPDATE_URL}/{info["file"]}', version)
        if hashlib.sha256(data).hexdigest() != info['sha256']:
            raise ValueError('File update rusak (checksum beda)')
        zipfile.ZipFile(io.BytesIO(data)).extractall(os.path.dirname(index_of(version)))
        if not os.path.exists(index_of(version)):
            raise ValueError('index.html tidak ada di root zip')
        # Ditulis terakhir: kalau gagal di tengah, versi lama tetap dipakai
        with open(CURRENT_FILE, 'w', encoding='utf-8') as f:
            f.write(version)
        logging.info('update %s berhasil', version)
    except Exception:
        logging.exception('Update dilewati')


if __name__ == '__main__':
    check_update()

    index_path = index_of(current_version())
    if not current_version() or not os.path.exists(index_path):
        index_path = resource_path('dist/index.html')  # bawaan exe

    webview.create_window(APP_NAME, index_path, width=1200, height=800)
    webview.start(http_server=True)