# Testi per il generatore di immagini

Note per Mara:

- Copia tutto il riquadro, così com'è. Chiedi un'immagine quadrata (1024x1024 va bene).
- Salva l'originale in `_materiale/lab/scatola-dei-giochi/sorgenti/<tipo>/<id>.png` (vanno bene anche `.jpg` e `.jpeg`): tipo e id sono scritti nel titolo di ogni riquadro. Un solo file per id.
- Poi, nella cartella del progetto, `npm run images:prepare` ritaglia, alleggerisce e mette le immagini in `src/assets/art/`.
- Il viola e il magenta nel soggetto si confondono con il fondo: se il generatore li usa, rigenera.
- Gatto, mucca e gomitolo sono già fatti: i loro testi descrivono gli originali, nel caso servisse rifarli.
- I disegni da colorare arrivano nella fase 5.

## Oggetti

### Dado — `item/die`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a single six-sided game die seen in three-quarter view, cream white, orange and red faces, large dark-brown round dots
```

### Gatto (già fatto) — `item/cat`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a sitting orange cat seen from the front, cream-white blaze, muzzle, chest and paws, cream inner ears, big dark eyes, small red nose, teal collar, tail raised and curled on the right
```

### Gomitolo (già fatto) — `item/yarn`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a round ball of red wool with crossing wound strands and a short loose thread coming out at the bottom, making one wavy loop
```

### Mucca (già fatta) — `item/cow`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a standing cream-white cow in three-quarter view facing right, black-brown patches, pink muzzle with a smile, two small beige horns, curly tuft on the forehead, dark hooves, thin tail with a dark tip
```

### Drago — `item/dragon`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a friendly small teal dragon sitting, orange belly, red wings, orange spikes, big dark eyes, smiling, curled tail
```

### Corona — `item/crown`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a chunky orange-gold royal crown with three rounded points, red band, one large teal gem and two cream-white gems
```

### Razzo — `item/rocket`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a chubby cream-white toy rocket standing upright, red nose cone, teal fins and round window, small orange flame
```

### Pesce — `item/fish`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a plump orange fish seen from the side, cream-white belly, red fins and tail, one big dark eye, smiling
```

### Automobile — `item/car`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a rounded red toy car seen from the side, cream-white windows, teal bumpers, two big dark wheels with cream hubs
```

### Gallina — `item/hen`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a round cream-white hen standing in side view, red comb and wattle, orange beak and legs, teal wing feathers
```

### Castello — `item/castle`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a small toy castle with two round towers and a central gate, cream-white stone walls, red pointed roofs, teal wooden door, tiny orange flags
```

### Arcobaleno (fondo bianco) — `item/rainbow`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform white #ffffff background, no ground shadow, no text, no logo, no brand characters. Subject: a thick rainbow arch with red, orange, yellow, teal and blue bands, a small rounded cream-white cloud with dark-brown outline at each end
```

## Avatar

Sono personaggi in piedi che salutano, per distinguerli dagli oggetti con lo stesso animale.

### Gatto — `avatar/cat`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a cheerful orange cat character standing upright on two legs, front view, waving one paw, cream-white muzzle and belly, teal scarf
```

### Mucca — `avatar/cow`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a cheerful cream-white cow character standing upright on two legs, front view, waving one hoof, black-brown patches, pink muzzle, small beige horns, red neckerchief
```

### Drago — `avatar/dragon`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a cheerful small teal dragon character standing upright, front view, waving one paw, orange belly, small red wings
```

### Coniglio — `avatar/rabbit`

```text
children's board game token illustration, single full-body centred subject, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, readable as a silhouette at 48 px, plain uniform magenta #ff00ff background, no ground shadow, no text, no logo, no brand characters. Subject: a cheerful cream-white rabbit character standing upright, front view, waving one paw, long ears with pink inside, orange overalls
```

## Sfondi

Sono scene intere: niente fondo magenta e niente soggetto singolo. Il centro resta calmo perché sopra ci stanno gli oggetti.

### Prato — `background/meadow`

```text
children's board game token illustration, full square scene used as a background behind the tokens, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, calm and almost empty centre, small details only near the edges, no characters, no animals, no text, no logo, no brand characters. Scene: sunny meadow: light blue sky in the upper part, soft green grass in the lower part, horizon a little below the middle, a few tiny flowers and grass tufts near the bottom corners, one small cloud near a top corner
```

### Notte — `background/night`

```text
children's board game token illustration, full square scene used as a background behind the tokens, bold rounded shapes, thick dark-brown outline #3a2018, flat colours with one soft shadow tone, orange #ef8a2b, red #d63a3a, teal #2f8f83, cream white, calm and almost empty centre, small details only near the edges, no characters, no animals, no text, no logo, no brand characters. Scene: quiet night sky in deep navy blue #26386f, a very large pale cream full moon glow filling the centre, light enough for dark-brown outlines placed on it to stay readable, a few small yellow stars only near the corners
```
