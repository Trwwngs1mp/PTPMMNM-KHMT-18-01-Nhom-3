# StatsBomb sample data

This folder contains the smallest StatsBomb Open Data slice used by the demo:

- Competition 43, FIFA World Cup, season 3 (2018).
- Match 7546, France vs Peru, played 2018-06-21.
- The match's original event JSON, including the shot at minute 32.

The source files follow the upstream `competitions.json`, `matches/<competition>/<season>.json`, and `events/<match_id>.json` layout. The importer reads only shot events and does not copy the source `statsbomb_xg` value into the SQL model table or send it to the Python predictor.

Data source: [StatsBomb Open Data](https://github.com/hudl/open-data). StatsBomb's README asks people who publish or share analysis based on the data to identify StatsBomb as the source and use its logo. The demo includes the source logo in `public/assets/statsbomb-logo.png`; see the [upstream data terms](https://github.com/hudl/open-data/blob/master/LICENSE.pdf).
