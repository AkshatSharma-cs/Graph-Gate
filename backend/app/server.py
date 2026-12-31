"""Locate the local UI and run the loopback server."""
import argparse
import signal
import socket
import sys
import time
import webbrowser
from pathlib import Path
from threading import Thread


def frontend_directory():
    app = Path(__file__).resolve().parent
    for candidate in (app / "static", app.parent.parent / "frontend" / "dist",
                      app.parent / "frontend" / "dist"):
        if (candidate / "index.html").is_file():
            return candidate
    return None


def serve(argv):
    parser = argparse.ArgumentParser(prog="graphgate serve", description="Run the local GraphGate editor.")
    parser.add_argument("--port", type=int, default=8000, help="Loopback port (default 8000, 0 picks a free port)")
    parser.add_argument("--open", action="store_true", help="Open the editor in the default browser")
    args = parser.parse_args(argv)
    if not 0 <= args.port <= 65535:
        parser.error("Use a port between 0 and 65535.")
    if frontend_directory() is None:
        print("GraphGate: editor assets are missing. Install the bundled wheel or build the source frontend.", file=sys.stderr)
        return 2

    import uvicorn

    host = "127.0.0.1"
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            listener.bind((host, args.port))
        except OSError as exc:
            print(f"GraphGate: could not use port {args.port}: {exc}. Choose another port with --port.", file=sys.stderr)
            return 2
        port = listener.getsockname()[1]
        url = f"http://{host}:{port}"
        server = uvicorn.Server(uvicorn.Config("backend.app.main:app", host=host, port=port))
        print(f"GraphGate editor: {url}", flush=True)
        if args.open:
            def open_when_ready():
                for _ in range(200):
                    if server.started:
                        webbrowser.open(url)
                        return
                    if server.should_exit:
                        return
                    time.sleep(0.05)

            Thread(target=open_when_ready, daemon=True).start()
        # Uvicorn re-emits the console signal after graceful shutdown. On Windows
        # the default Ctrl+Break action otherwise exits with a failure status.
        break_signal = getattr(signal, "SIGBREAK", None)
        previous = signal.signal(break_signal, lambda *_: None) if break_signal is not None else None
        try:
            server.run(sockets=[listener])
        except KeyboardInterrupt:
            return 0
        finally:
            if break_signal is not None:
                signal.signal(break_signal, previous)
        return 0 if server.started else 2
