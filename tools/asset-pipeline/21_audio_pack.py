"""Schritt 21: Die beiden aeltesten Klangpakete auf 14 Bit Umfang runden. 84 dB bleiben, das Rauschen darunter war das Teuerste an
der Datei. Abtastrate, Laenge und Zeitmarken aendern sich nicht. Mehrfach ausfuehren schadet nicht.
python3 21_audio_pack.py <public/assets/audio>"""
import sys, os, subprocess, numpy as np
OUT = sys.argv[1]
for n in ('sfx', 'sfx2'):
    f = f'{OUT}/{n}.flac'; was = os.path.getsize(f)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<i2').astype(np.int32); y = (np.clip(np.round(x / 4), -8192, 8191) * 4).astype('<i2')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-lpc_type', 'cholesky', '-lpc_passes', '4', f + '.neu.flac'], input=y.tobytes(), check=True)
    assert len(x) == len(y) and np.abs(x - y).max() <= 4
    os.replace(f + '.neu.flac', f); print(n, was // 1024, '->', os.path.getsize(f) // 1024, 'KB')
