"""Genera WebP optimizados desde los PNG originales de portfolio-assets (requiere Pillow).
Salida en portfolio-assets/webp/<grupo>/: <nombre>.webp (hasta 1600 px) y <nombre>-full.webp (hasta 2400 px)."""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent / "portfolio-assets"
SALIDA = RAIZ / "webp"
GRUPOS = {"desktop": RAIZ / "screenshots/desktop", "tablet-con-marco": RAIZ / "screenshots/tablet/con-marco",
          "tablet-sin-marco": RAIZ / "screenshots/tablet/sin-marco", "tablet-vertical": RAIZ / "screenshots/tablet/vertical",
          "integracion": RAIZ / "screenshots/integracion", "portada": RAIZ}

def guardar(img, destino, lado):
    im = img.copy(); im.thumbnail((lado, lado), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True); im.save(destino, "WEBP", quality=80, method=6)
    return im.size

total = 0
for grupo, carpeta in GRUPOS.items():
    for png in sorted(carpeta.glob("project-cover.png" if grupo == "portada" else "*.png")):
        img = Image.open(png).convert("RGB")
        guardar(img, SALIDA / grupo / f"{png.stem}.webp", 1600)
        guardar(img, SALIDA / grupo / f"{png.stem}-full.webp", 2400); total += 1
print(f"{total} imágenes optimizadas en {SALIDA}")
