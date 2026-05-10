"""
Descarga del dataset iFood Marketing Analytics desde Kaggle.

Dataset: https://www.kaggle.com/datasets/jackdaoud/marketing-data
Output : DATA_PARK/DATA/RAW/

Setup previo (una sola vez):
    1. pip install kaggle
    2. Generar API token en kaggle.com -> Settings -> API -> "Create New Token"
       Esto descarga kaggle.json
    3. Mover kaggle.json a:  C:\\Users\\<TU_USUARIO>\\.kaggle\\kaggle.json
       (crear la carpeta .kaggle si no existe)

Uso:
    cd C:\\Portafolio\\DATA_PARK
    python SERVICE\\download_data.py
"""

from __future__ import annotations

import sys
from pathlib import Path

from kaggle.api.kaggle_api_extended import KaggleApi


DATASET_SLUG = "jackdaoud/marketing-data"


def download_dataset(dataset_slug: str, output_path: Path) -> list[Path]:
    """
    Descarga y descomprime un dataset de Kaggle en la carpeta indicada.

    Args:
        dataset_slug: Identificador en formato 'usuario/nombre-dataset'.
        output_path : Carpeta destino para los archivos descomprimidos.

    Returns:
        Lista de archivos descargados (Path absolutos).
    """
    output_path.mkdir(parents=True, exist_ok=True)

    print("[1/3] Autenticando con la API de Kaggle...")
    api = KaggleApi()
    api.authenticate()

    print(f"[2/3] Descargando dataset '{dataset_slug}'...")
    api.dataset_download_files(
        dataset=dataset_slug,
        path=str(output_path),
        unzip=True,
        quiet=False,
    )

    files = sorted(p for p in output_path.iterdir() if p.is_file())
    print(f"[3/3] OK -> {output_path}")
    print()
    print("Archivos descargados:")
    for f in files:
        size_kb = f.stat().st_size / 1024
        print(f"  - {f.name:40s}  {size_kb:>10,.1f} KB")

    return files


def main() -> int:
    # Resolver rutas relativas al proyecto (sube un nivel desde SERVICE/)
    project_root = Path(__file__).resolve().parent.parent
    raw_path = project_root / "DATA" / "RAW"

    print("=" * 60)
    print(" iFood Marketing Analytics - Kaggle Downloader")
    print("=" * 60)
    print(f" Project root : {project_root}")
    print(f" Output folder: {raw_path}")
    print("=" * 60)
    print()

    try:
        download_dataset(DATASET_SLUG, raw_path)
        return 0
    except Exception as exc:
        print(f"\nERROR: {exc}", file=sys.stderr)
        print(
            "\nVerifica que:\n"
            "  - Tienes 'kaggle' instalado (pip install kaggle)\n"
            "  - kaggle.json existe en C:\\Users\\<TU_USUARIO>\\.kaggle\\\n"
            "  - El token NO esta vencido (regeneralo si es viejo)",
            file=sys.stderr,
        )
        return 1


if __name__ == "__main__":
    sys.exit(main())
