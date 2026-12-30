"""Genera los villancicos meme con ElevenLabs Music (roast: 30 segundos; genéricos: 20).

Uso (necesita la variable de entorno ELEVENLABS_API_KEY y plan de pago):

    python tools/canciones.py jose-luis          # una canción
    python tools/canciones.py                    # todas las que falten
    python tools/canciones.py noa --rehacer      # otra versión (gasta créditos)

Cada canción se guarda en assets/audio/roast-<persona>.mp3; las genéricas,
como assets/audio/shitpost-<nombre>.mp3 (añádelas a playlist.json).
Cada sección es: (texto, segundos, estilos extra).
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

DESTINO = Path(__file__).resolve().parent.parent / "assets" / "audio"
API = "https://api.elevenlabs.io/v1/music?output_format=mp3_48000_128"
COMUNES = [
    "Christmas novelty song", "shitpost meme energy", "comedic but performed completely seriously",
    "Spanish lyrics, Castilian Spanish accent from Spain", "very clear upfront vocals with intelligible diction",
    "sleigh bells", "starts singing immediately", "great production quality",
]

# Los seis roast comparten estilo para que suenen a disco: solo cambia la letra.
VILLANCICO = [
    "cheerful modern Spanish Christmas pop carol", "mid-tempo 108 bpm", "warm friendly male lead vocal",
    "small family choir on the chorus", "acoustic guitar", "jingle bells", "tambourine and handclaps",
    "simple memorable melody", "uncluttered arrangement, voice far in front of the music",
    "every word sung slowly and clearly",
]


def roast(titulo, estrofa, estribillo):
    return {
        "titulo": titulo,
        "estilos": VILLANCICO,
        "secciones": [
            ("[Verse]\n" + estrofa, 14, []),
            ("[Chorus]\n" + estribillo, 16, ["joyful singalong chorus", "clean final ending"]),
        ],
    }


CANCIONES = {
    "jose-luis": roast(
        "El Cayenne de Navidad",
        """José Luis estrena coche esta Navidad,
un Cayenne negro que no para de enseñar.
En Miñortos un repartidor le ha rayado
la puerta, y todo el pueblo se ha enterado.""",
        """¡Feliz Navidad, José Luis!
Le gritas a Alexa y al coche también.
El Dépor en Primera, por fin eres feliz.
¿Y la jubilación? Ya veremos, José Luis.""",
    ),
    "loli": roast(
        "Porca suprema",
        """Loli corta carne como nadie en el Froiz,
tiene un Porsche en la puerta y no sabe conducir.
Dice: Porco, pídeme una cosita nada más,
y mañana hay cinco paquetes en el portal.""",
        """¡Feliz Navidad, Porca suprema!
Tres nietos peludos alrededor de la mesa.
Tú pones las servilletas, Brais hace la cena.
¡Feliz Navidad, Porca suprema!""",
    ),
    "breogan": roast(
        "El piloto sin coche",
        """Breo tiene treinta y nueve y un apéndice menos,
quiere correr rallys y se monta un coche entero.
Ha gastado el dinero, tiene piezas a montón,
pero el coche no arranca, no le suena ni el motor.""",
        """¡Feliz Navidad, piloto sin coche!
La impresora tres D trabajando toda la noche.
Comida basura y una peli en el sofá,
con tu hermano al lado, ¡feliz Navidad!""",
    ),
    "ana-karla": roast(
        "¡Ay Breooo, es Navidad!",
        """Ana Karla ya es española de verdad,
ha cumplido cuarenta y lo quiere celebrar.
Pinta, monta a caballo, adora a Frida Kahlo,
y cuando Breo la lía, se oye en todo el barrio.""",
        """¡Ay Breooo, feliz Navidad!
Con Chavela en brazos, calladita en su lugar.
España te adopta, México no te suelta.
¡Feliz Navidad y que viva México!""",
    ),
    "noa": roast(
        "Risa floja",
        """Noa este año ha dicho: sí, quiero,
con la familia cerca y un cachopo entero.
Setenta y seis libros se ha leído ya,
y dice que ha tenido un bloqueo, ¡qué barbaridad!""",
        """¡Feliz Navidad, risa floja!
Te ríes de todo, de cualquier cosa.
Lanas, frikadas y luna de miel en Madrid.
El año que viene, un rancho para ti.""",
    ),
    "brais": roast(
        "Señor de veintiocho",
        """Brais este agosto se ha casado con Noa,
y organizó mejor el fin de año que la boda.
Tiene veintiocho y ya habla como un señor,
no encuentra las cosas ni mirando alrededor.""",
        """¡Feliz Navidad, señor mayor!
¡Se fora un can, sha achantaba!
Deja los vídeos y vuelve otra vez,
pero va al gimnasio, ¡quién lo iba a creer!""",
    ),
    "shitpost-polvoron": {
        "titulo": "Me ahogo con el polvorón",
        "estilos": ["Christmas eurodance", "150 bpm", "cheesy synths", "panicked male vocal"],
        "secciones": [
            ("""[Verse]
Me metí un polvorón entero
Y ya no puedo ni cantar""", 8, []),
            ("""[Chorus]
¡Agua, agua, que me ahogo!
¡Polvorón, polvorón!
¡Di Pamplona, di Pamplona!""", 12, ["huge absurd singalong chorus", "definitive final hit"]),
        ],
    },
    "shitpost-cunado": {
        "titulo": "El cuñado de Belén",
        "estilos": ["1950s crooner Christmas jazz", "brushed drums", "smug smooth male vocal", "swinging big band"],
        "secciones": [
            ("""[Verse]
Llegó un cuarto rey al portal
Sin regalo y con opinión""", 8, []),
            ("""[Chorus]
Eso lo hago yo más barato
Ese pesebre está mal montado
¡Soy el cuñado de Belén!""", 12, ["huge absurd singalong chorus", "definitive final hit"]),
        ],
    },
    "shitpost-langostino": {
        "titulo": "Langostino a las tres",
        "estilos": ["Christmas makina hardcore", "170 bpm", "children choir", "distorted kick", "hyped MC vocal"],
        "secciones": [
            ("""[Verse]
Son las tres de la mañana
Y queda un langostino más""", 8, []),
            ("""[Chorus]
¡Lan-gos-ti-no! ¡Navideño!
¡Nadie lo quiere, nadie lo tira!
¡Mañana se come otra vez!""", 12, ["huge absurd singalong chorus", "definitive final hit"]),
        ],
    },
}


def archivo(slug):
    """Los shitpost genéricos van al montón general; el resto, al final de su roast."""
    return f"{slug}.mp3" if slug.startswith("shitpost-") else f"roast-{slug}.mp3"


def generar(slug):
    cancion = CANCIONES[slug]
    chunks = [
        {
            "text": texto,
            "duration_ms": segundos * 1000,
            "positive_styles": cancion["estilos"] + extra + COMUNES,
            "negative_styles": ["gibberish", "scat singing", "improvised ad-libs", "extra words"],
        }
        for texto, segundos, extra in cancion["secciones"]
    ]
    peticion = urllib.request.Request(
        API,
        data=json.dumps({"model_id": "music_v2_5", "composition_plan": {"chunks": chunks}}).encode(),
        headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(peticion, timeout=300) as respuesta:
        audio = respuesta.read()
    salida = DESTINO / archivo(slug)
    salida.write_bytes(audio)
    print(f"OK  {salida.name}  «{cancion['titulo']}»  {len(audio) // 1024} KB")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if not os.environ.get("ELEVENLABS_API_KEY"):
        sys.exit("Falta la variable de entorno ELEVENLABS_API_KEY")
    rehacer = "--rehacer" in sys.argv
    pedidas = [a for a in sys.argv[1:] if not a.startswith("--")]
    desconocidas = [s for s in pedidas if s not in CANCIONES]
    if desconocidas:
        sys.exit(f"No conozco a: {', '.join(desconocidas)}. Opciones: {', '.join(CANCIONES)}")
    if rehacer and not pedidas:
        sys.exit("Con --rehacer indica a quién, para no gastar créditos en todas.")
    fallos = 0
    for slug in pedidas or CANCIONES:
        if (DESTINO / archivo(slug)).exists() and not rehacer:
            print(f"--  {slug}: ya existe (usa --rehacer para otra versión)")
            continue
        try:
            generar(slug)
        except urllib.error.HTTPError as error:
            fallos += 1
            print(f"ERROR {slug}: HTTP {error.code} {error.read().decode(errors='replace')[:500]}")
    sys.exit(1 if fallos else 0)


if __name__ == "__main__":
    main()
