# Game audio (R14)

The game's own sounds, made for it with ffmpeg's built-in signal generators: no samples, no
third-party recordings, nothing under anyone else's licence. `src/app/sound.ts` imports them, so the
build copies them into the game's `assets/` with content-hashed names and serves them from the
site's own origin (R74, R77). Nothing here is fetched until the player turns the sound on.

| File | What it is | Made with |
|---|---|---|
| `ambient.wav` | the room tone, a 4 s loop of low brown noise | `ffmpeg -f lavfi -i "anoisesrc=color=brown:amplitude=0.25:duration=4:seed=7" -af "lowpass=f=300,volume=0.5,afade=t=in:d=0.05,afade=t=out:st=3.95:d=0.05" -ar 16000 -ac 1 -c:a pcm_s16le ambient.wav` |
| `alert.wav` | two falling tones: a chargeback, a missed deadline, an incident, the end of a run | `ffmpeg -f lavfi -i "sine=f=660:d=0.18" -f lavfi -i "sine=f=440:d=0.3" -filter_complex "[0]afade=t=out:st=0.12:d=0.06[a];[1]afade=t=out:st=0.1:d=0.2[b];[a][b]concat=n=2:v=0:a=1,volume=0.5,volume=12dB" -ar 22050 -ac 1 -c:a pcm_s16le alert.wav` |
| `till.wav` | a bright ding, 0.6 s: settlement ran | `ffmpeg -f lavfi -i "sine=f=1320:d=0.6" -f lavfi -i "sine=f=1760:d=0.6" -filter_complex "[0][1]amix=inputs=2,afade=t=out:st=0.02:d=0.58:curve=exp,volume=0.8,volume=8dB" -ar 22050 -ac 1 -c:a pcm_s16le till.wav` |

WAV (16-bit PCM, mono) plays in every browser the game targets, including WebKit on iOS, without a
codec the test browsers lack.
