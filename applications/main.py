import sys
import os
import webview


def resource_path(relative_path):
    try:
        base_path = sys._MEIPASS
    except AttributeError:
        base_path = os.path.dirname(os.path.abspath(__file__))

    return os.path.join(base_path, relative_path)


if __name__ == '__main__':
    index_path = resource_path('dist/index.html')

    print("INDEX:", index_path)
    print("EXISTS:", os.path.exists(index_path))

    window = webview.create_window(
        'QR Model Verify V1',
        index_path,
        width=1200,
        height=800,
    )

    webview.start(
        http_server=True,
    )
