<?php
declare(strict_types=1);

final class StatsBombImporter
{
    public function __construct(private readonly PDO $database)
    {
    }

    /** @return array<string, int> */
    public function importFrom(string $sourceRoot): array
    {
        $root = realpath($sourceRoot);
        if ($root === false || !is_file($root . '/competitions.json')) {
            throw new InvalidArgumentException(
                'Source must be a StatsBomb data folder containing competitions.json.'
            );
        }

        $summary = [
            'competitions' => 0,
            'seasons' => 0,
            'matches' => 0,
            'shots' => 0,
            'valid_shots' => 0,
            'missing_coordinates' => 0,
            'out_of_bounds' => 0,
        ];
        $competitionNames = [];
        $seasonNames = [];
        $matchIds = [];

        $competitionStatement = $this->database->prepare(
            'INSERT INTO competitions (competition_id, competition_name)
             VALUES (:id, :name)
             ON CONFLICT (competition_id) DO UPDATE SET competition_name = excluded.competition_name'
        );
        $seasonStatement = $this->database->prepare(
            'INSERT INTO seasons (competition_id, season_id, season_name)
             VALUES (:competition_id, :season_id, :name)
             ON CONFLICT (competition_id, season_id) DO UPDATE SET season_name = excluded.season_name'
        );
        $matchStatement = $this->database->prepare(
            'INSERT INTO matches (
                match_id, competition_id, season_id, match_date, kick_off,
                home_team, away_team, home_score, away_score, source_url
             ) VALUES (
                :match_id, :competition_id, :season_id, :match_date, :kick_off,
                :home_team, :away_team, :home_score, :away_score, :source_url
             )
             ON CONFLICT (match_id) DO UPDATE SET
                competition_id = excluded.competition_id,
                season_id = excluded.season_id,
                match_date = excluded.match_date,
                kick_off = excluded.kick_off,
                home_team = excluded.home_team,
                away_team = excluded.away_team,
                home_score = excluded.home_score,
                away_score = excluded.away_score,
                source_url = excluded.source_url'
        );
        $shotStatement = $this->database->prepare(
            'INSERT INTO shots (
                event_id, match_id, team_name, player_name, period, minute, second,
                x, y, location_status, outcome, body_part, technique, shot_type, source_xg
             ) VALUES (
                :event_id, :match_id, :team_name, :player_name, :period, :minute, :second,
                :x, :y, :location_status, :outcome, :body_part, :technique, :shot_type, :source_xg
             )
             ON CONFLICT (event_id) DO UPDATE SET
                match_id = excluded.match_id,
                team_name = excluded.team_name,
                player_name = excluded.player_name,
                period = excluded.period,
                minute = excluded.minute,
                second = excluded.second,
                x = excluded.x,
                y = excluded.y,
                location_status = excluded.location_status,
                outcome = excluded.outcome,
                body_part = excluded.body_part,
                technique = excluded.technique,
                shot_type = excluded.shot_type,
                source_xg = excluded.source_xg'
        );
        $clearShots = $this->database->prepare('DELETE FROM shots WHERE match_id = :match_id');
        $clearImport = $this->database->prepare('DELETE FROM match_imports WHERE match_id = :match_id');

        $this->database->beginTransaction();
        try {
            foreach ($this->readJson($root . '/competitions.json') as $competition) {
                $competitionId = (int) ($competition['competition_id'] ?? 0);
                $seasonId = (int) ($competition['season_id'] ?? 0);
                if ($competitionId <= 0 || $seasonId <= 0) {
                    continue;
                }

                $competitionName = (string) ($competition['competition_name'] ?? 'Unknown competition');
                $seasonName = (string) ($competition['season_name'] ?? 'Unknown season');
                $seasonKey = $competitionId . ':' . $seasonId;
                if (!isset($competitionNames[$competitionId])) {
                    $summary['competitions']++;
                }
                if (!isset($seasonNames[$seasonKey])) {
                    $summary['seasons']++;
                }
                $competitionNames[$competitionId] = $competitionName;
                $seasonNames[$seasonKey] = $seasonName;
                $competitionStatement->execute(['id' => $competitionId, 'name' => $competitionName]);
                $seasonStatement->execute([
                    'competition_id' => $competitionId,
                    'season_id' => $seasonId,
                    'name' => $seasonName,
                ]);
            }

            foreach (glob($root . '/matches/*/*.json') ?: [] as $matchFile) {
                $competitionId = (int) basename(dirname($matchFile));
                $seasonId = (int) pathinfo($matchFile, PATHINFO_FILENAME);
                if (!isset($competitionNames[$competitionId])) {
                    continue;
                }

                foreach ($this->readJson($matchFile) as $match) {
                    $matchId = (int) ($match['match_id'] ?? 0);
                    if ($matchId <= 0) {
                        continue;
                    }
                    $home = $match['home_team']['home_team_name'] ?? 'Unknown team';
                    $away = $match['away_team']['away_team_name'] ?? 'Unknown team';
                    $matchStatement->execute([
                        'match_id' => $matchId,
                        'competition_id' => $competitionId,
                        'season_id' => $seasonId,
                        'match_date' => $match['match_date'] ?? null,
                        'kick_off' => $match['kick_off'] ?? null,
                        'home_team' => (string) $home,
                        'away_team' => (string) $away,
                        'home_score' => $match['home_score'] ?? null,
                        'away_score' => $match['away_score'] ?? null,
                        'source_url' => 'https://github.com/hudl/open-data',
                    ]);
                    $clearImport->execute(['match_id' => $matchId]);
                    $matchIds[$matchId] = true;
                    $summary['matches']++;
                }
            }

            foreach (glob($root . '/events/*.json') ?: [] as $eventFile) {
                $matchId = (int) pathinfo($eventFile, PATHINFO_FILENAME);
                if (!isset($matchIds[$matchId])) {
                    continue;
                }

                $clearShots->execute(['match_id' => $matchId]);

                foreach ($this->readJson($eventFile) as $event) {
                    if (($event['type']['name'] ?? null) !== 'Shot') {
                        continue;
                    }
                    $eventId = (string) ($event['id'] ?? '');
                    if ($eventId === '') {
                        continue;
                    }

                    $location = $event['location'] ?? null;
                    $status = 'missing';
                    $x = null;
                    $y = null;
                    if (is_array($location) && count($location) >= 2
                        && is_numeric($location[0]) && is_numeric($location[1])) {
                        $candidateX = (float) $location[0];
                        $candidateY = (float) $location[1];
                        if ($candidateX < 0 || $candidateX > 120 || $candidateY < 0 || $candidateY > 80) {
                            $status = 'out_of_bounds';
                            $summary['out_of_bounds']++;
                        } else {
                            $status = 'valid';
                            $x = $candidateX;
                            $y = $candidateY;
                            $summary['valid_shots']++;
                        }
                    } else {
                        $summary['missing_coordinates']++;
                    }

                    $shot = $event['shot'] ?? [];
                    $sourceXg = $shot['statsbomb_xg'] ?? null;
                    $sourceXg = is_numeric($sourceXg) && (float) $sourceXg >= 0 && (float) $sourceXg <= 1
                        ? (float) $sourceXg : null;
                    $shotStatement->execute([
                        'event_id' => $eventId,
                        'match_id' => $matchId,
                        'team_name' => (string) ($event['team']['name'] ?? 'Unknown team'),
                        'player_name' => (string) ($event['player']['name'] ?? 'Unknown player'),
                        'period' => (int) ($event['period'] ?? 1),
                        'minute' => (int) ($event['minute'] ?? 0),
                        'second' => (int) ($event['second'] ?? 0),
                        'x' => $x,
                        'y' => $y,
                        'location_status' => $status,
                        'outcome' => (string) ($shot['outcome']['name'] ?? 'Unknown'),
                        'body_part' => $shot['body_part']['name'] ?? null,
                        'technique' => $shot['technique']['name'] ?? null,
                        'shot_type' => $shot['type']['name'] ?? null,
                        'source_xg' => $sourceXg,
                    ]);
                    $summary['shots']++;
                }
            }

            $this->database->exec("DELETE FROM dataset_metadata WHERE key IN ('revision', 'target_revision')");
            $metadata = $this->database->prepare(
                'INSERT INTO dataset_metadata (key, value) VALUES (:key, :value)
                 ON CONFLICT (key) DO UPDATE SET value = excluded.value'
            );
            foreach ([
                'sync_status' => 'local',
                'source_url' => 'https://github.com/hudl/open-data',
                'imported_at' => gmdate('c'),
            ] as $key => $value) {
                $metadata->execute(['key' => $key, 'value' => $value]);
            }
            $this->database->commit();
        } catch (Throwable $error) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }
            throw $error;
        }

        return $summary;
    }

    /** @return array<int, array<string, mixed>> */
    private function readJson(string $path): array
    {
        $contents = file_get_contents($path);
        if ($contents === false) {
            throw new RuntimeException('Could not read source file: ' . basename($path));
        }
        $decoded = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($decoded)) {
            throw new RuntimeException('Expected a JSON array in: ' . basename($path));
        }
        return $decoded;
    }
}
