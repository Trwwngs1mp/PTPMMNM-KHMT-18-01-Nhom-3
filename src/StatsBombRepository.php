<?php
declare(strict_types=1);

final class StatsBombRepository
{
    public function __construct(private readonly PDO $database)
    {
    }

    /** @return array<int, array<string, mixed>> */
    public function competitions(): array
    {
        $rows = $this->database->query(
            'SELECT c.competition_id, c.competition_name, s.season_id, s.season_name
             FROM competitions c
             INNER JOIN seasons s ON s.competition_id = c.competition_id
             ORDER BY c.competition_name, s.season_name DESC'
        )->fetchAll();

        $competitions = [];
        foreach ($rows as $row) {
            $id = (int) $row['competition_id'];
            if (!isset($competitions[$id])) {
                $competitions[$id] = [
                    'id' => $id,
                    'name' => $row['competition_name'],
                    'seasons' => [],
                ];
            }
            $competitions[$id]['seasons'][] = [
                'id' => (int) $row['season_id'],
                'name' => $row['season_name'],
            ];
        }

        return array_values($competitions);
    }

    /** @return array<int, array<string, mixed>> */
    public function matches(int $competitionId, int $seasonId): array
    {
        $statement = $this->database->prepare(
            'SELECT m.match_id, m.match_date, m.home_team, m.away_team,
                    m.home_score, m.away_score,
                    COUNT(s.event_id) AS shot_count,
                    COALESCE(SUM(CASE WHEN s.location_status = \'valid\' THEN 1 ELSE 0 END), 0) AS mapped_shot_count,
                    COALESCE(SUM(CASE WHEN s.location_status <> \'valid\' THEN 1 ELSE 0 END), 0) AS invalid_location_count
             FROM matches m
             LEFT JOIN shots s ON s.match_id = m.match_id
             WHERE m.competition_id = :competition_id AND m.season_id = :season_id
             GROUP BY m.match_id
             ORDER BY m.match_date, m.match_id'
        );
        $statement->execute([
            'competition_id' => $competitionId,
            'season_id' => $seasonId,
        ]);

        return array_map(static function (array $row): array {
            return [
                'id' => (int) $row['match_id'],
                'date' => $row['match_date'],
                'home_team' => $row['home_team'],
                'away_team' => $row['away_team'],
                'home_score' => $row['home_score'] === null ? null : (int) $row['home_score'],
                'away_score' => $row['away_score'] === null ? null : (int) $row['away_score'],
                'shot_count' => (int) $row['shot_count'],
                'mapped_shot_count' => (int) $row['mapped_shot_count'],
                'invalid_location_count' => (int) $row['invalid_location_count'],
            ];
        }, $statement->fetchAll());
    }

    /** @return array<string, mixed>|null */
    public function findMatch(int $matchId): ?array
    {
        $statement = $this->database->prepare(
            'SELECT m.match_id, m.competition_id, m.season_id, m.match_date,
                    m.home_team, m.away_team, m.home_score, m.away_score, c.competition_name, s.season_name
             FROM matches m
             INNER JOIN competitions c ON c.competition_id = m.competition_id
             INNER JOIN seasons s ON s.competition_id = m.competition_id AND s.season_id = m.season_id
             WHERE m.match_id = :match_id'
        );
        $statement->execute(['match_id' => $matchId]);
        $row = $statement->fetch();
        if (!$row) {
            return null;
        }

        return [
            'id' => (int) $row['match_id'],
            'competition_id' => (int) $row['competition_id'],
            'season_id' => (int) $row['season_id'],
            'date' => $row['match_date'],
            'home_team' => $row['home_team'],
            'away_team' => $row['away_team'],
            'home_score' => $row['home_score'] === null ? null : (int) $row['home_score'],
            'away_score' => $row['away_score'] === null ? null : (int) $row['away_score'],
            'competition' => $row['competition_name'],
            'season' => $row['season_name'],
        ];
    }

    /** @return array<int, array<string, mixed>> */
    public function shots(int $matchId, ?string $team, ?int $period): array
    {
        $conditions = ['match_id = :match_id'];
        $parameters = ['match_id' => $matchId];
        if ($team !== null && $team !== '') {
            $conditions[] = 'team_name = :team_name';
            $parameters['team_name'] = $team;
        }
        if ($period !== null) {
            $conditions[] = 'period = :period';
            $parameters['period'] = $period;
        }

        $statement = $this->database->prepare(
            'SELECT event_id, match_id, team_name, player_name, period, minute, second,
                    x, y, location_status, outcome, body_part, technique, shot_type
             FROM shots WHERE ' . implode(' AND ', $conditions) . '
             ORDER BY period, minute, second, event_id'
        );
        $statement->execute($parameters);

        return array_map(static function (array $row): array {
            return [
                'event_id' => $row['event_id'],
                'match_id' => (int) $row['match_id'],
                'team' => $row['team_name'],
                'player' => $row['player_name'],
                'period' => (int) $row['period'],
                'minute' => (int) $row['minute'],
                'second' => (int) $row['second'],
                'x' => $row['x'] === null ? null : (float) $row['x'],
                'y' => $row['y'] === null ? null : (float) $row['y'],
                'location_status' => $row['location_status'],
                'outcome' => $row['outcome'],
                'body_part' => $row['body_part'],
                'technique' => $row['technique'],
                'shot_type' => $row['shot_type'],
                'probability' => null,
            ];
        }, $statement->fetchAll());
    }
}
