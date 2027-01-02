# Testi per il generatore di immagini

Qui ci sono solo le immagini ancora da fare. Ora non ce n'è nessuna.

Note per Mara:

- Copia tutto il riquadro, così com'è: formato e requisiti sono già dentro.
- Salva l'originale in `_materiale/lab/scatola-dei-giochi/sorgenti/<tipo>/<id>.png` (vanno bene anche `.jpg` e `.jpeg`): tipo e id sono scritti nel titolo di ogni riquadro. Un solo file per id.
- Poi, nella cartella del progetto, `npm run images:prepare` ritaglia, alleggerisce e mette le immagini in `src/assets/art/`.
- Nelle immagini a colori il viola e il magenta nel soggetto si confondono con il fondo: se il generatore li usa, rigenera.
- Nei disegni da colorare non ci devono essere grigi né parti nere piene: se il generatore li usa, rigenera.
