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
            'SELECT c.competition_id, c.competition_name, s.season_id, s.season_name,
                    substr(m.match_date, 1, 4) AS match_year, COUNT(m.match_id) AS match_count,
                    MAX(m.match_date) AS latest_date
             FROM competitions c
             INNER JOIN seasons s ON s.competition_id = c.competition_id
             INNER JOIN matches m ON m.competition_id = s.competition_id AND m.season_id = s.season_id
             GROUP BY c.competition_id, s.season_id, substr(m.match_date, 1, 4)
             ORDER BY c.competition_name, latest_date DESC, s.season_name DESC'
        )->fetchAll();

        $competitions = [];
        $seasonIndexes = [];
        foreach ($rows as $row) {
            $id = (int) $row['competition_id'];
            $seasonId = (int) $row['season_id'];
            if (!isset($competitions[$id])) {
                $competitions[$id] = [
                    'id' => $id,
                    'name' => $row['competition_name'],
                    'match_count' => 0,
                    'seasons' => [],
                ];
            }
            if (!isset($seasonIndexes[$id][$seasonId])) {
                $seasonIndexes[$id][$seasonId] = count($competitions[$id]['seasons']);
                $competitions[$id]['seasons'][] = [
                    'id' => $seasonId,
                    'name' => $row['season_name'],
                    'match_count' => 0,
                    'latest_date' => $row['latest_date'],
                    'year_counts' => [],
                ];
            }
            $index = $seasonIndexes[$id][$seasonId];
            $count = (int) $row['match_count'];
            $competitions[$id]['match_count'] += $count;
            $competitions[$id]['seasons'][$index]['match_count'] += $count;
            if (preg_match('/^\d{4}$/', (string) $row['match_year'])) {
                $competitions[$id]['seasons'][$index]['year_counts'][$row['match_year']] = $count;
            }
        }

        return array_values($competitions);
    }

    /** @return array<string, string> */
    public function datasetMetadata(): array
    {
        return $this->database->query('SELECT key, value FROM dataset_metadata')->fetchAll(PDO::FETCH_KEY_PAIR);
    }

    /** @return array<string, mixed> */
    public function searchMatches(string $query, ?int $year, int $page, string $sort = 'balanced'): array
    {
        $parameters = [];
        $where = $this->yearFilter($year, $parameters);
        if ($query !== '') {
            $where .= ' AND (m.home_team LIKE :home OR m.away_team LIKE :away OR c.competition_name LIKE :competition)';
            $parameters['home'] = $parameters['away'] = $parameters['competition'] = '%' . $query . '%';
        }
        $from = ' FROM matches m INNER JOIN competitions c ON c.competition_id = m.competition_id WHERE 1 = 1' . $where;
        $count = $this->database->prepare('SELECT COUNT(*)' . $from);
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $limit = 30;
        $pages = max(1, (int) ceil($total / $limit));
        $page = min(max(1, $page), $pages);
        $offset = ($page - 1) * $limit;
        $partition = match ($sort) {
            'balanced' => 'substr(m.match_date, 1, 4), m.competition_id',
            'year' => 'substr(m.match_date, 1, 4)',
            'competition' => 'm.competition_id',
            default => null,
        };
        $columns = 'm.match_id, m.competition_id, m.season_id, m.match_date, m.home_team, m.away_team,
                    m.home_score, m.away_score, c.competition_name, s.season_name';
        $joins = ' FROM matches m INNER JOIN competitions c ON c.competition_id = m.competition_id
                   INNER JOIN seasons s ON s.competition_id = m.competition_id AND s.season_id = m.season_id
                   WHERE 1 = 1' . $where;
        if ($partition !== null) {
            $sql = "SELECT * FROM (SELECT $columns,
                    ROW_NUMBER() OVER (PARTITION BY $partition ORDER BY m.match_date DESC, m.match_id DESC) AS position"
                . $joins . ") ranked ORDER BY position, match_date DESC, match_id DESC LIMIT $limit OFFSET $offset";
        } else {
            $sql = "SELECT $columns" . $joins . " ORDER BY m.match_date DESC, m.match_id DESC LIMIT $limit OFFSET $offset";
        }
        $statement = $this->database->prepare($sql);
        $statement->execute($parameters);
        $matches = array_map(static fn (array $row): array => [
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
        ], $statement->fetchAll());
        return ['matches' => $matches, 'total' => $total, 'page' => $page, 'pages' => $pages];
    }

    /** @return array<int, array<string, mixed>> */
    public function matches(int $competitionId, int $seasonId, ?int $year = null): array
    {
        $parameters = ['competition_id' => $competitionId, 'season_id' => $seasonId];
        $yearFilter = $this->yearFilter($year, $parameters);
        $statement = $this->database->prepare(
            'SELECT m.match_id, m.match_date, m.home_team, m.away_team,
                    m.home_score, m.away_score,
                    COUNT(s.event_id) AS shot_count,
                    COALESCE(SUM(CASE WHEN s.location_status = \'valid\' THEN 1 ELSE 0 END), 0) AS mapped_shot_count,
                    COALESCE(SUM(CASE WHEN s.location_status <> \'valid\' THEN 1 ELSE 0 END), 0) AS invalid_location_count
             FROM matches m
             LEFT JOIN shots s ON s.match_id = m.match_id AND s.period <> 5
             WHERE m.competition_id = :competition_id AND m.season_id = :season_id' . $yearFilter . '
             GROUP BY m.match_id
             ORDER BY m.match_date DESC, m.match_id DESC'
        );
        $statement->execute($parameters);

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
                    x, y, location_status, outcome, body_part, technique, shot_type, source_xg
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
                'source_xg' => $row['source_xg'] === null ? null : (float) $row['source_xg'],
                'probability' => null,
            ];
        }, $statement->fetchAll());
    }

    /** @return array<string, mixed> */
    public function competitionStats(int $competitionId, int $seasonId, ?int $year = null): array
    {
        $parameters = ['competition_id' => $competitionId, 'season_id' => $seasonId];
        $yearFilter = $this->yearFilter($year, $parameters);
        $summaryStmt = $this->database->prepare(
            'SELECT COUNT(DISTINCT m.match_id) AS match_count,
                    COUNT(s.event_id) AS shot_count,
                    COALESCE(SUM(CASE WHEN LOWER(s.outcome) = \'goal\' THEN 1 ELSE 0 END), 0) AS goal_count,
                    COALESCE(SUM(CASE WHEN LOWER(s.outcome) IN (\'goal\', \'saved\', \'saved to post\') THEN 1 ELSE 0 END), 0) AS on_target_count
             FROM matches m
             LEFT JOIN shots s ON s.match_id = m.match_id AND s.period <> 5
             WHERE m.competition_id = :competition_id AND m.season_id = :season_id' . $yearFilter
        );
        $summaryStmt->execute($parameters);
        $summary = $summaryStmt->fetch() ?: [];

        $playersStmt = $this->database->prepare(
            'SELECT s.player_name, s.team_name,
                    COUNT(s.event_id) AS shots,
                    SUM(CASE WHEN LOWER(s.outcome) IN (\'goal\', \'saved\', \'saved to post\') THEN 1 ELSE 0 END) AS on_target,
                    SUM(CASE WHEN LOWER(s.outcome) = \'goal\' THEN 1 ELSE 0 END) AS goals
             FROM shots s
             INNER JOIN matches m ON m.match_id = s.match_id
             WHERE m.competition_id = :competition_id AND m.season_id = :season_id AND s.period <> 5' . $yearFilter . '
             GROUP BY s.player_name, s.team_name
             ORDER BY shots DESC, goals DESC, s.player_name
             LIMIT 10'
        );
        $playersStmt->execute($parameters);

        $teamsStmt = $this->database->prepare(
            'SELECT s.team_name,
                    COUNT(DISTINCT s.match_id) AS matches,
                    COUNT(s.event_id) AS shots,
                    SUM(CASE WHEN LOWER(s.outcome) = \'goal\' THEN 1 ELSE 0 END) AS goals
             FROM shots s
             INNER JOIN matches m ON m.match_id = s.match_id
             WHERE m.competition_id = :competition_id AND m.season_id = :season_id AND s.period <> 5' . $yearFilter . '
             GROUP BY s.team_name
             ORDER BY goals DESC, shots DESC, s.team_name
             LIMIT 8'
        );
        $teamsStmt->execute($parameters);

        return [
            'summary' => [
                'matches' => (int) ($summary['match_count'] ?? 0),
                'shots' => (int) ($summary['shot_count'] ?? 0),
                'goals' => (int) ($summary['goal_count'] ?? 0),
                'on_target' => (int) ($summary['on_target_count'] ?? 0),
            ],
            'top_players' => array_map(static fn (array $r): array => [
                'player' => $r['player_name'],
                'team' => $r['team_name'],
                'shots' => (int) $r['shots'],
                'on_target' => (int) $r['on_target'],
                'goals' => (int) $r['goals'],
            ], $playersStmt->fetchAll()),
            'top_teams' => array_map(static fn (array $r): array => [
                'team' => $r['team_name'],
                'matches' => (int) $r['matches'],
                'shots' => (int) $r['shots'],
                'goals' => (int) $r['goals'],
            ], $teamsStmt->fetchAll()),
        ];
    }

    /** @param array<string, int|string> $parameters */
    private function yearFilter(?int $year, array &$parameters): string
    {
        if ($year === null) {
            return '';
        }
        $parameters['year_start'] = sprintf('%04d-01-01', $year);
        $parameters['year_end'] = sprintf('%04d-01-01', $year + 1);
        return ' AND m.match_date >= :year_start AND m.match_date < :year_end';
    }
}
