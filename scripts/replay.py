"""__TITLE__ · ASCII LAND
python __SLUG__.py --check         모든 문자 프레임의 SHA-256 검증
python __SLUG__.py --frame 45      45번 프레임을 원래 크기로 출력
python __SLUG__.py --color __SLUG__.mp4   FFmpeg로 배포 영상의 색을 함께 재생
python __SLUG__.py --render        저장소 루트에서 같은 렌더러로 음향 포함 MP4 생성
"""
import argparse
import base64
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import time
import zlib

WIDTH, HEIGHT = __WIDTH__, __HEIGHT__
FPS, COUNT = __FPS__, __COUNT__
DIGEST = "__DIGEST__"
NAME = "__SLUG__"


def frames():
    """첫 프레임과 이후 프레임의 차이를 한 번에 한 장씩 복원한다."""
    previous = 0
    size = WIDTH * HEIGHT
    for packet in DATA.split():
        delta = zlib.decompress(base64.b64decode(packet))
        if len(delta) != size + 96 * 36 * 3:
            raise ValueError("Invalid grid size")
        previous ^= int.from_bytes(delta[:size], "little")
        yield previous.to_bytes(size, "little"), delta[size:]


def verify():
    digest = hashlib.sha256()
    total = 0
    for grid, _ in frames():
        digest.update(grid)
        total += 1
    if total != COUNT or digest.hexdigest() != DIGEST:
        raise ValueError("Grid mismatch")
    print(f"{total} frames · {WIDTH} × {HEIGHT} · SHA-256 OK")


def play(options):
    columns, lines = shutil.get_terminal_size()
    step = 1 if options.frame is not None else max(
        1, (WIDTH + columns - 1) // columns, (HEIGHT + lines - 2) // max(1, lines - 1))
    movie = None
    if options.color:
        movie = subprocess.Popen([
            "ffmpeg", "-v", "error", "-i", options.color, "-an",
            "-vf", f"scale={WIDTH}:{HEIGHT}:flags=area",
            "-pix_fmt", "rgb24", "-f", "rawvideo", "-"
        ], stdout=subprocess.PIPE)
    start = time.monotonic()
    try:
        for index, (grid, preview) in enumerate(frames()):
            rgb = movie.stdout.read(3 * len(grid)) if movie else None
            if movie and len(rgb) != 3 * len(grid):
                raise ValueError("Incomplete colour stream")
            if options.frame is not None and index != options.frame:
                continue
            colour = rgb or (preview if options.frame is None and sys.stdout.isatty() else None)
            rows = []
            for y in range(0, HEIGHT, step):
                row = []
                for x in range(0, WIDTH, step):
                    pos = y * WIDTH + x
                    if colour:
                        sample = pos if rgb else (y * 36 // HEIGHT) * 96 + x * 96 // WIDTH
                        r, g, b = colour[3 * sample:3 * sample + 3]
                        row.append(f"\033[38;2;{r};{g};{b}m")
                    row.append(chr(grid[pos]))
                rows.append("".join(row))
            if options.frame is None:
                time.sleep(max(0, start + index / FPS - time.monotonic()))
                print("\033[H", end="")
            print("\n".join(rows), end="\033[0m" if colour else "", flush=True)
            if options.frame is not None:
                break
    finally:
        if movie:
            movie.stdout.close()
            movie.terminate()
            movie.wait()
        print()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--frame", type=int)
    parser.add_argument("--color", metavar="MP4")
    parser.add_argument("--render", action="store_true")
    options = parser.parse_args()
    if options.frame is not None and not 0 <= options.frame < COUNT:
        parser.error("Invalid frame")
    if options.check:
        verify()
    elif options.render:
        script = Path("scripts/reproduce.mjs")
        if not script.exists():
            parser.error("Run from the asciil-land checkout after npm ci")
        subprocess.run(["node", str(script), NAME, DIGEST], check=True)
    else:
        play(options)


# One compressed ASCII instruction packet per frame.
DATA = b"""
__DATA__
"""

if __name__ == "__main__":
    main()
