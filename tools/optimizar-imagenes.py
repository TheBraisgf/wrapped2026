"""Crea una copia .webp ligera de cada imagen PNG/JPG de assets/images (los originales no se tocan).

Uso: python tools/optimizar-imagenes.py
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / "assets" / "images"
for source in sorted(root.glob("*/*")):
    if source.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
        continue
    target = source.with_suffix(".webp")
    if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
        continue
    with Image.open(source) as image:
        image.thumbnail((1080, 1080))
        image.save(target, "WEBP", quality=82, method=6)
    print(f"{target.relative_to(root)}: {source.stat().st_size // 1024} KB -> {target.stat().st_size // 1024} KB")
