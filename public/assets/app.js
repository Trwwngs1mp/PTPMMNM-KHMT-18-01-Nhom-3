const state = {
    competitions: [],
    dataset: {},
    matches: [],
    match: null,
    shots: [],
    outcomeFilter: "all",
    playerQuery: "",
    leagueQuery: "",
    sortMode: "time",
    activeView: "match",
    pitchView: "full",
    visibleShots: [],
    selectedShotId: null,
    initialMatchId: new URLSearchParams(window.location.search).get("match_id"),
    initialTeam: new URLSearchParams(window.location.search).get("team") || "",
    initialPeriod: new URLSearchParams(window.location.search).get("period") || "",
};

const elements = {
    sidebar: document.querySelector("#app-sidebar"),
    appMain: document.querySelector("#app-main"),
    sidebarToggle: document.querySelector("#sidebar-toggle"),
    sidebarClose: document.querySelector("#sidebar-close"),
    sidebarBackdrop: document.querySelector("#sidebar-backdrop"),
    year: document.querySelector("#year-select"),
    catalogSummary: document.querySelector("#catalog-summary"),
    catalogSource: document.querySelector("#catalog-source"),
    catalogYears: document.querySelector("#catalog-years"),
    catalogLeagues: document.querySelector("#catalog-leagues"),
    catalogSearch: document.querySelector("#catalog-search"),
    catalogMatchQuery: document.querySelector("#catalog-match-query"),
    catalogSort: document.querySelector("#catalog-sort"),
    catalogMatchResults: document.querySelector("#catalog-match-results"),
    catalogPrev: document.querySelector("#catalog-prev"),
    catalogNext: document.querySelector("#catalog-next"),
    catalogPage: document.querySelector("#catalog-page"),
    competition: document.querySelector("#competition-select"),
    season: document.querySelector("#season-select"),
    match: document.querySelector("#match-select"),
    team: document.querySelector("#team-select"),
    period: document.querySelector("#period-select"),
    playerSearch: document.querySelector("#player-search"),
    resetFilters: document.querySelector("#reset-filters-button"),
    exportCsv: document.querySelector("#export-csv-button"),
    exportPng: document.querySelector("#export-png-button"),
    share: document.querySelector("#share-button"),
    notice: document.querySelector("#notice"),
    navTabs: document.querySelectorAll(".nav-tab"),
    viewMatch: document.querySelector("#view-match"),
    viewLeague: document.querySelector("#view-league"),
    viewCatalog: document.querySelector("#view-catalog"),
    matchCompetition: document.querySelector("#match-competition"),
    matchSubtitle: document.querySelector("#match-subtitle"),
    homeTeam: document.querySelector("#home-team"),
    awayTeam: document.querySelector("#away-team"),
    homeXgSummary: document.querySelector("#home-xg-summary"),
    awayXgSummary: document.querySelector("#away-xg-summary"),
    scoreline: document.querySelector("#scoreline"),
    homeLegend: document.querySelector("#home-legend"),
    awayLegend: document.querySelector("#away-legend"),
    shotsTotal: document.querySelector("#shots-total"),
    shotsMapped: document.querySelector("#shots-mapped"),
    goalsTotal: document.querySelector("#goals-total"),
    predictionsTotal: document.querySelector("#predictions-total"),
    pitch: document.querySelector("#pitch"),
    shotLayer: document.querySelector("#shot-layer"),
    pitchTooltip: document.querySelector("#pitch-tooltip"),
    pitchEmpty: document.querySelector("#pitch-empty"),
    pitchSummary: document.querySelector("#pitch-summary"),
    timelineSvg: document.querySelector("#xg-timeline"),
    timelineEmpty: document.querySelector("#timeline-empty"),
    predictionStatus: document.querySelector("#prediction-status"),
    retry: document.querySelector("#retry-button"),
    detailEmpty: document.querySelector("#detail-empty"),
    detailContent: document.querySelector("#detail-content"),
    detailMinute: document.querySelector("#detail-minute"),
    detailTeam: document.querySelector("#detail-team"),
    detailPlayer: document.querySelector("#detail-player"),
    detailProbability: document.querySelector("#detail-probability"),
    detailModelProbability: document.querySelector("#detail-model-probability"),
    probabilityFill: document.querySelector("#probability-fill"),
    detailOutcome: document.querySelector("#detail-outcome"),
    detailShotType: document.querySelector("#detail-shot-type"),
    detailBodyPart: document.querySelector("#detail-body-part"),
    detailTechnique: document.querySelector("#detail-technique"),
    detailPeriod: document.querySelector("#detail-period"),
    detailLocation: document.querySelector("#detail-location"),
    list: document.querySelector("#shot-list"),
    listEmpty: document.querySelector("#list-empty"),
    listCount: document.querySelector("#list-count"),
    sortShots: document.querySelector("#sort-shots-button"),
    compHomeName: document.querySelector("#comp-home-name"),
    compAwayName: document.querySelector("#comp-away-name"),
    comparisonRows: document.querySelector("#comparison-rows"),
    filterPills: document.querySelectorAll(".filter-pill"),
    zoomPills: document.querySelectorAll(".zoom-pill"),
    breakdownBodyPart: document.querySelector("#breakdown-bodypart"),
    breakdownOutcome: document.querySelector("#breakdown-outcome"),
    prevShot: document.querySelector("#prev-shot-button"),
    nextShot: document.querySelector("#next-shot-button"),
    matchTimelineTrack: document.querySelector("#match-timeline-track"),
    timelineHt: document.querySelector("#timeline-ht"),
    timelineEnd: document.querySelector("#timeline-end"),
    leagueMatchesCount: document.querySelector("#league-matches-count"),
    leagueShotsCount: document.querySelector("#league-shots-count"),
    leagueOnTargetCount: document.querySelector("#league-ontarget-count"),
    leagueGoalsCount: document.querySelector("#league-goals-count"),
    leagueMatchesTitle: document.querySelector("#league-matches-title"),
    leagueMatchSearch: document.querySelector("#league-match-search"),
    leagueMatchCards: document.querySelector("#league-match-cards"),
    leagueTopPlayers: document.querySelector("#league-top-players"),
    leagueTopTeams: document.querySelector("#league-top-teams"),
};

const ON_TARGET_OUTCOMES = new Set(["goal", "saved", "saved to post"]);
const countFormat = new Intl.NumberFormat("vi-VN");
let matchListRequest = 0;
let shotRequest = 0;
let leagueRequest = 0;
let catalogRequest = 0;
let catalogPage = 1;
let catalogSearchTimer = 0;

function isGoal(shot) {
    return (shot.outcome || "").toLowerCase() === "goal";
}

function isOnTarget(shot) {
    return ON_TARGET_OUTCOMES.has((shot.outcome || "").toLowerCase());
}

function showNotice(message, kind = "info") {
    elements.notice.textContent = message;
    elements.notice.dataset.kind = kind;
    elements.notice.hidden = !message;
}

async function requestJson(url) {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(payload.error || "Không thể tải dữ liệu.");
    }
    return payload;
}

function setOptions(select, options, placeholder) {
    select.replaceChildren();
    if (placeholder) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = placeholder;
        select.append(option);
    }
    options.forEach(({ value, label }) => {
        const option = document.createElement("option");
        option.value = String(value);
        option.textContent = label;
        select.append(option);
    });
}

function selectedCompetition() {
    return state.competitions.find((item) => String(item.id) === elements.competition.value) || null;
}

function selectedSeason() {
    const competition = selectedCompetition();
    return competition?.seasons.find((item) => String(item.id) === elements.season.value) || null;
}

function formatDate(value) {
    if (!value) return "Ngày chưa xác định";
    const date = new Date(`${value}T00:00:00`);
    return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function switchView(view) {
    state.activeView = view;
    elements.viewMatch.hidden = view !== "match";
    elements.viewLeague.hidden = view !== "league";
    elements.viewCatalog.hidden = view !== "catalog";
    elements.navTabs.forEach((tab) => {
        const active = tab.dataset.view === view;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
    });
    if (view === "catalog") loadCatalogMatches(catalogPage);
}

function updateMatchHeader(match) {
    state.match = match;
    if (!match) {
        elements.share.disabled = true;
        elements.exportCsv.disabled = true;
        elements.exportPng.disabled = true;
        elements.matchCompetition.textContent = "CHỌN TRẬN ĐẤU";
        elements.matchSubtitle.textContent = "Hãy nhập dữ liệu StatsBomb để bắt đầu.";
        elements.homeTeam.textContent = "—";
        elements.awayTeam.textContent = "—";
        elements.homeXgSummary.textContent = "xG: —";
        elements.awayXgSummary.textContent = "xG: —";
        elements.scoreline.textContent = "— : —";
        elements.homeLegend.textContent = "Đội nhà";
        elements.awayLegend.textContent = "Đội khách";
        return;
    }

    const competitionName = match.competition || selectedCompetition()?.name || "Giải đấu";
    const seasonName = match.season || selectedSeason()?.name || "Mùa giải";
    elements.matchCompetition.textContent = `${competitionName} · ${seasonName}`.toLocaleUpperCase("vi");
    elements.matchSubtitle.textContent = `${formatDate(match.date)} · Match ID ${match.id}`;
    elements.homeTeam.textContent = match.home_team;
    elements.awayTeam.textContent = match.away_team;
    elements.scoreline.textContent = match.home_score === null || match.away_score === null
        ? "— : —"
        : `${match.home_score} : ${match.away_score}`;
    elements.homeLegend.textContent = match.home_team;
    elements.awayLegend.textContent = match.away_team;
}

function populateTeamFilter(match) {
    const current = elements.team.value || state.initialTeam;
    setOptions(elements.team, [
        { value: match.home_team, label: match.home_team },
        { value: match.away_team, label: match.away_team },
    ], "Cả hai đội");
    if ([match.home_team, match.away_team].includes(current)) {
        elements.team.value = current;
    }
    elements.team.disabled = false;
    state.initialTeam = "";
}

function seasonCount(season) {
    const year = elements.year.value;
    return year ? Number(season.year_counts?.[year] || 0) : season.match_count;
}

function availableCompetitions() {
    return state.competitions.filter((competition) => competition.seasons.some((season) => seasonCount(season) > 0));
}

function updateCatalogSummary(dataset = state.dataset) {
    const competitions = availableCompetitions();
    const seasons = competitions.flatMap((competition) => competition.seasons.filter((season) => seasonCount(season) > 0));
    const total = seasons.reduce((sum, season) => sum + seasonCount(season), 0);
    const years = [...new Set(seasons.flatMap((season) => Object.keys(season.year_counts || {})))].sort();
    const period = elements.year.value || (years.length ? `${years[0]}–${years[years.length - 1]}` : "Chưa rõ năm");
    const syncing = dataset.sync_status === "running" ? " · Đang đồng bộ" : "";
    elements.catalogSummary.textContent = `${countFormat.format(total)} trận · ${competitions.length} giải đấu · ${seasons.length} mùa · ${period}${syncing}`;
    const revision = dataset.revision;
    elements.catalogSource.href = /^[a-f0-9]{40}$/.test(revision || "")
        ? `https://github.com/hudl/open-data/tree/${revision}/data`
        : "https://github.com/hudl/open-data";
    renderCatalog();
}

function renderCatalog() {
    const counts = new Map();
    state.competitions.forEach((competition) => competition.seasons.forEach((season) => {
        Object.entries(season.year_counts || {}).forEach(([year, count]) => {
            counts.set(year, (counts.get(year) || 0) + Number(count));
        });
    }));
    const max = Math.max(1, ...counts.values());
    elements.catalogYears.replaceChildren();
    const yearButton = (year, count) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `catalog-year${elements.year.value === year ? " is-active" : ""}`;
        button.dataset.year = year;
        button.setAttribute("aria-pressed", elements.year.value === year ? "true" : "false");
        const label = document.createElement("strong");
        label.textContent = year || "Tất cả";
        const value = document.createElement("span");
        value.textContent = `${countFormat.format(count)} trận`;
        button.append(label, value);
        if (year) {
            const bar = document.createElement("i");
            bar.className = "catalog-year-bar";
            bar.style.width = `${count / max * 100}%`;
            bar.setAttribute("aria-hidden", "true");
            button.append(bar);
        }
        button.addEventListener("click", () => changeYear(year, true));
        return button;
    };
    const total = state.competitions.reduce((sum, item) => sum + item.match_count, 0);
    elements.catalogYears.append(yearButton("", total));
    [...counts.entries()].sort(([a], [b]) => b.localeCompare(a)).forEach(([year, count]) => {
        elements.catalogYears.append(yearButton(year, count));
    });

    elements.catalogLeagues.replaceChildren();
    const query = elements.catalogSearch.value.trim().toLocaleLowerCase("vi");
    const leagues = availableCompetitions().map((competition) => ({
        competition,
        count: competition.seasons.reduce((sum, season) => sum + seasonCount(season), 0),
        seasons: competition.seasons.filter((season) => seasonCount(season) > 0).length,
    })).filter(({ competition }) => competition.name.toLocaleLowerCase("vi").includes(query))
        .sort((a, b) => b.count - a.count || a.competition.name.localeCompare(b.competition.name));
    if (!leagues.length) {
        const empty = document.createElement("p");
        empty.className = "panel-caption";
        empty.textContent = "Không tìm thấy giải đấu phù hợp.";
        elements.catalogLeagues.append(empty);
    }
    leagues.forEach(({ competition, count, seasons }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "catalog-league";
        const label = document.createElement("strong");
        label.textContent = competition.name;
        const detail = document.createElement("span");
        detail.textContent = `${countFormat.format(count)} trận · ${seasons} mùa`;
        button.append(label, detail);
        button.addEventListener("click", async () => {
            updateCompetitionPicker(competition.id);
            try {
                await loadMatches();
                switchView("league");
            } catch (error) {
                showNotice(error.message, "error");
            }
        });
        elements.catalogLeagues.append(button);
    });
}

async function loadCatalogMatches(page = 1) {
    const request = ++catalogRequest;
    elements.catalogPrev.disabled = true;
    elements.catalogNext.disabled = true;
    elements.catalogPage.textContent = "Đang tải...";
    const query = new URLSearchParams({
        action: "search_matches", q: elements.catalogMatchQuery.value.trim(), page: String(page),
        sort: elements.catalogSort.value,
    });
    if (elements.year.value) query.set("year", elements.year.value);
    try {
        const data = await requestJson(`/api.php?${query}`);
        if (request !== catalogRequest) return;
        catalogPage = data.page;
        elements.catalogMatchResults.replaceChildren();
        if (!data.matches.length) {
            const empty = document.createElement("p");
            empty.className = "panel-caption";
            empty.textContent = "Không tìm thấy trận đấu phù hợp.";
            elements.catalogMatchResults.append(empty);
        }
        data.matches.forEach((match) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "catalog-match";
            const teams = document.createElement("strong");
            teams.textContent = `${match.home_team} ${match.home_score ?? "—"} : ${match.away_score ?? "—"} ${match.away_team}`;
            const meta = document.createElement("span");
            meta.textContent = `${match.competition} · ${match.season} · ${formatDate(match.date)}`;
            button.append(teams, meta);
            button.addEventListener("click", async () => {
                updateCompetitionPicker(match.competition_id, match.season_id);
                state.initialMatchId = String(match.id);
                try {
                    await loadMatches();
                    switchView("match");
                } catch (error) {
                    showNotice(error.message, "error");
                }
            });
            elements.catalogMatchResults.append(button);
        });
        elements.catalogPage.textContent = `${countFormat.format(data.total)} trận · Trang ${data.page}/${data.pages}`;
        elements.catalogPrev.disabled = data.page <= 1;
        elements.catalogNext.disabled = data.page >= data.pages;
    } catch (error) {
        if (request !== catalogRequest) return;
        elements.catalogMatchResults.replaceChildren();
        elements.catalogPage.textContent = error.message;
    }
}

function updateSeasons(competition, preferredId = "") {
    const seasons = competition ? competition.seasons.filter((season) => seasonCount(season) > 0) : [];
    setOptions(elements.season, seasons.map((season) => ({
        value: season.id, label: `${season.name} · ${countFormat.format(seasonCount(season))} trận`,
    })), seasons.length ? "" : "Không có mùa giải");
    elements.season.disabled = seasons.length === 0;
    if (seasons.some((season) => String(season.id) === String(preferredId))) {
        elements.season.value = String(preferredId);
    }
}

function updateCompetitionPicker(preferredCompetition = "", preferredSeason = "") {
    const competitions = availableCompetitions();
    setOptions(elements.competition, competitions.map((competition) => {
        const count = competition.seasons.reduce((sum, season) => sum + seasonCount(season), 0);
        return { value: competition.id, label: `${competition.name} · ${countFormat.format(count)} trận` };
    }), competitions.length ? "" : "Không có giải đấu");
    elements.competition.disabled = competitions.length === 0;
    if (competitions.some((item) => String(item.id) === String(preferredCompetition))) {
        elements.competition.value = String(preferredCompetition);
    }
    updateSeasons(selectedCompetition(), preferredSeason);
}

async function loadCompetitions() {
    const payload = await requestJson("/api.php?action=competitions");
    state.competitions = payload.competitions || [];
    state.dataset = payload.dataset || {};
    if (state.competitions.length === 0) {
        throw new Error("Chưa có dữ liệu. Hãy chạy python scripts/sync_statsbomb.py theo README.");
    }

    const years = [...new Set(state.competitions.flatMap((competition) =>
        competition.seasons.flatMap((season) => Object.keys(season.year_counts || {}))))].sort().reverse();
    setOptions(elements.year, years.map((year) => ({ value: year, label: year })), "Tất cả năm");
    elements.year.disabled = false;
    const requestedYear = new URLSearchParams(window.location.search).get("year") || "";
    if (years.includes(requestedYear)) elements.year.value = requestedYear;

    let chosenCompetition = "";
    let chosenSeason = "";
    if (state.initialMatchId) {
        try {
            const query = new URLSearchParams({ action: "match", match_id: state.initialMatchId });
            const { match } = await requestJson(`/api.php?${query}`);
            if (elements.year.value && !match.date?.startsWith(elements.year.value)) elements.year.value = "";
            chosenCompetition = match.competition_id;
            chosenSeason = match.season_id;
        } catch {
            showNotice("Không tìm thấy trận trong đường dẫn; đang mở dữ liệu mặc định.", "warning");
        }
    }
    if (!chosenCompetition) {
        const recent = availableCompetitions().flatMap((competition) => competition.seasons
            .filter((season) => seasonCount(season) > 0)
            .map((season) => ({ competition, season })))
            .sort((a, b) => (b.season.latest_date || "").localeCompare(a.season.latest_date || "")
                || seasonCount(b.season) - seasonCount(a.season))[0];
        chosenCompetition = recent?.competition.id || "";
        chosenSeason = recent?.season.id || "";
    }
    updateCompetitionPicker(chosenCompetition, chosenSeason);
    updateCatalogSummary(payload.dataset);
    await loadMatches();
}

async function loadMatches() {
    const request = ++matchListRequest;
    ++shotRequest;
    ++leagueRequest;
    const competition = selectedCompetition();
    const season = selectedSeason();
    state.matches = [];
    state.shots = [];
    state.selectedShotId = null;
    updateMatchHeader(null);
    renderShots(null);
    renderLeagueMatchCards();
    if (!competition || !season) {
        state.matches = [];
        setOptions(elements.match, [], "Không có mùa giải");
        elements.match.disabled = true;
        updateMatchHeader(null);
        renderShots(null);
        return;
    }

    elements.match.disabled = true;
    setOptions(elements.match, [], "Đang tải trận...");
    const query = new URLSearchParams({
        action: "matches",
        competition_id: String(competition.id),
        season_id: String(season.id),
    });
    if (elements.year.value) query.set("year", elements.year.value);
    const payload = await requestJson(`/api.php?${query}`);
    if (request !== matchListRequest) return;
    state.matches = payload.matches || [];
    loadLeagueStats(competition, season);

    if (state.matches.length === 0) {
        setOptions(elements.match, [], "Không có trận đấu");
        elements.match.disabled = true;
        updateMatchHeader(null);
        renderShots(null);
        showNotice("Không tìm thấy trận cho giải đấu và mùa giải đã chọn.");
        return;
    }

    setOptions(elements.match, state.matches.map((match) => ({
        value: match.id,
        label: `${match.home_team} ${match.home_score ?? "—"}–${match.away_score ?? "—"} ${match.away_team} · ${formatDate(match.date)}`,
    })));
    const desired = state.initialMatchId && state.matches.some((match) => String(match.id) === state.initialMatchId)
        ? state.initialMatchId
        : String(state.matches[0].id);
    elements.match.value = desired;
    elements.match.disabled = false;
    state.initialMatchId = null;
    await loadSelectedMatch();
}

async function loadLeagueStats(competition, season) {
    const request = ++leagueRequest;
    elements.leagueMatchesTitle.textContent = `${competition.name} · ${season.name}${elements.year.value ? ` · ${elements.year.value}` : ""}`;
    [elements.leagueMatchesCount, elements.leagueShotsCount, elements.leagueOnTargetCount, elements.leagueGoalsCount]
        .forEach((element) => { element.textContent = "—"; });
    renderRankingRows(elements.leagueTopPlayers, [], () => []);
    renderRankingRows(elements.leagueTopTeams, [], () => []);
    renderLeagueMatchCards();
    try {
        const query = new URLSearchParams({
            action: "competition_stats",
            competition_id: String(competition.id),
            season_id: String(season.id),
        });
        if (elements.year.value) query.set("year", elements.year.value);
        const data = await requestJson(`/api.php?${query}`);
        if (request !== leagueRequest) return;
        elements.leagueMatchesCount.textContent = String(data.summary?.matches ?? 0);
        elements.leagueShotsCount.textContent = String(data.summary?.shots ?? 0);
        elements.leagueOnTargetCount.textContent = String(data.summary?.on_target ?? 0);
        elements.leagueGoalsCount.textContent = String(data.summary?.goals ?? 0);
        renderRankingRows(elements.leagueTopPlayers, data.top_players || [], (r) => [r.player, r.team, r.shots, r.goals]);
        renderRankingRows(elements.leagueTopTeams, data.top_teams || [], (r) => [r.team, r.matches, r.shots, r.goals]);
    } catch {
        // Không làm gián đoạn giao diện chính nếu thống kê giải chưa tải được.
    }
}

function renderLeagueMatchCards() {
    elements.leagueMatchCards.replaceChildren();
    const q = state.leagueQuery.trim().toLowerCase();
    const filtered = q
        ? state.matches.filter((m) => `${m.home_team} ${m.away_team}`.toLowerCase().includes(q))
        : state.matches;
    if (filtered.length === 0) {
        elements.leagueMatchCards.innerHTML = `<span style="color:var(--muted);font-size:12px;">Không tìm thấy trận đấu phù hợp.</span>`;
        return;
    }
    filtered.forEach((m) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `match-card${state.match?.id === m.id ? " is-current" : ""}`;
        card.innerHTML = `
            <div class="match-card-top">
                <span>${formatDate(m.date)}</span>
                <span>${m.shot_count} cú sút</span>
            </div>
            <div class="match-card-teams">
                <span></span>
                <span class="match-card-score"></span>
                <span></span>
            </div>`;
        const spans = card.querySelectorAll(".match-card-teams span");
        spans[0].textContent = m.home_team;
        spans[1].textContent = `${m.home_score ?? "—"} : ${m.away_score ?? "—"}`;
        spans[2].textContent = m.away_team;
        card.addEventListener("click", async () => {
            elements.match.value = String(m.id);
            switchView("match");
            await loadSelectedMatch();
        });
        elements.leagueMatchCards.append(card);
    });
}

function renderRankingRows(tbody, rows, mapCells) {
    tbody.replaceChildren();
    if (rows.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 4;
        td.textContent = "Chưa có dữ liệu.";
        tr.append(td);
        tbody.append(tr);
        return;
    }
    rows.forEach((row) => {
        const tr = document.createElement("tr");
        mapCells(row).forEach((val) => {
            const td = document.createElement("td");
            td.textContent = String(val);
            tr.append(td);
        });
        tbody.append(tr);
    });
}

async function loadSelectedMatch() {
    const match = state.matches.find((item) => String(item.id) === elements.match.value);
    updateMatchHeader(match || null);
    renderLeagueMatchCards();
    if (!match) {
        renderShots(null);
        return;
    }
    elements.playerSearch.value = "";
    state.playerQuery = "";
    state.outcomeFilter = "all";
    elements.filterPills.forEach((item) => item.classList.toggle("is-active", item.dataset.outcomeFilter === "all"));
    populateTeamFilter(match);
    if (state.initialPeriod) {
        elements.period.value = state.initialPeriod;
        state.initialPeriod = "";
    }
    elements.period.disabled = false;
    elements.share.disabled = false;
    elements.exportCsv.disabled = false;
    elements.exportPng.disabled = false;
    await loadShots();
}

function updateUrl(selectedShotId = state.selectedShotId) {
    if (!state.match) return;
    const url = new URL(window.location.href);
    url.searchParams.set("match_id", String(state.match.id));
    if (elements.year.value) url.searchParams.set("year", elements.year.value);
    else url.searchParams.delete("year");
    if (elements.team.value) url.searchParams.set("team", elements.team.value);
    else url.searchParams.delete("team");
    if (elements.period.value) url.searchParams.set("period", elements.period.value);
    else url.searchParams.delete("period");
    if (selectedShotId) url.searchParams.set("shot_id", selectedShotId);
    else url.searchParams.delete("shot_id");
    window.history.replaceState({}, "", url);
}

async function loadShots() {
    if (!state.match) return;
    const request = ++shotRequest;
    showNotice("");
    elements.pitchSummary.textContent = "Đang tải cú sút...";
    const query = new URLSearchParams({ action: "shots", match_id: String(state.match.id) });
    if (elements.team.value) query.set("team", elements.team.value);
    if (elements.period.value) query.set("period", elements.period.value);
    try {
        const payload = await requestJson(`/api.php?${query}`);
        if (request !== shotRequest) return;
        state.shots = payload.shots || [];
        updateMatchHeader(payload.match || state.match);
        applyFilters();
        elements.predictionStatus.dataset.state = payload.prediction_status;
        elements.retry.hidden = payload.prediction_status !== "unavailable";
        if (payload.prediction_status === "unavailable") {
            elements.predictionStatus.textContent = "xG StatsBomb · Match Lens chưa kết nối";
        } else if (payload.prediction_status === "no_valid_shots") {
            elements.predictionStatus.textContent = elements.period.value === "5"
                ? "xG StatsBomb · Match Lens không ước tính luân lưu"
                : "xG StatsBomb · Không có cú sút phù hợp cho Match Lens";
        } else {
            elements.predictionStatus.textContent = payload.model === "statsbomb-logistic-v1"
                ? "xG StatsBomb · Match Lens đã huấn luyện"
                : "xG StatsBomb · Match Lens cơ sở";
        }

        const requestedShot = new URLSearchParams(window.location.search).get("shot_id");
        const selected = state.visibleShots.find((shot) => shot.event_id === requestedShot)
            || state.visibleShots.find((shot) => isGoal(shot))
            || state.visibleShots[0]
            || null;
        selectShot(selected, false);
        updateUrl(selected?.event_id || null);
    } catch (error) {
        if (request !== shotRequest) return;
        state.shots = [];
        updateStatistics({ totals: { shots: 0, mapped: 0, goals: 0 }, shots: [] });
        renderTeamComparison([]);
        renderBreakdown([]);
        renderXgTimeline([]);
        renderPitch([]);
        renderShotList([]);
        selectShot(null, false);
        elements.predictionStatus.dataset.state = "unavailable";
        elements.predictionStatus.textContent = "Dữ liệu chưa sẵn sàng";
        elements.retry.hidden = true;
        elements.pitchSummary.textContent = "Không thể tải dữ liệu";
        showNotice(error.message, "error");
    }
}

function filterShots(shots) {
    const q = state.playerQuery.trim().toLowerCase();
    return shots.filter((shot) => {
        if (!elements.period.value && shot.period === 5) return false;
        if (state.outcomeFilter === "goal" && !isGoal(shot)) return false;
        if (state.outcomeFilter === "on_target" && !isOnTarget(shot)) return false;
        if (q && !(shot.player || "").toLowerCase().includes(q)) return false;
        return true;
    });
}

function updateResetButton() {
    const dirty = Boolean(elements.team.value || elements.period.value || state.outcomeFilter !== "all" || state.playerQuery.trim());
    elements.resetFilters.hidden = !dirty;
}

function applyFilters() {
    const visible = filterShots(state.shots);
    state.visibleShots = visible;
    updateStatistics({ shots: visible });
    renderTeamComparison(visible);
    renderBreakdown(visible);
    renderXgTimeline(visible);
    renderPitch(visible);
    renderShotList(visible);
    renderMatchTimeline(visible);
    if (state.selectedShotId && !visible.some((s) => s.event_id === state.selectedShotId)) {
        selectShot(visible[0] || null, false);
    } else if (state.selectedShotId) {
        const current = visible.find((s) => s.event_id === state.selectedShotId);
        if (current) selectShot(current, false);
    }
    updateStepButtons();
    updateResetButton();
}

function renderMatchTimeline(shots) {
    elements.matchTimelineTrack.querySelectorAll(".timeline-pin").forEach((el) => el.remove());
    const maxMin = Math.max(90, ...shots.map((s) => s.minute || 0));
    elements.timelineHt.style.left = `${(45 / maxMin) * 100}%`;
    elements.timelineEnd.textContent = `${maxMin}′`;

    shots.forEach((shot) => {
        const pin = document.createElement("button");
        pin.type = "button";
        const side = shot.team === state.match?.away_team ? "away" : "home";
        pin.className = `timeline-pin ${side}${isGoal(shot) ? " is-goal" : ""}`;
        pin.dataset.eventId = shot.event_id;
        pin.style.left = `${Math.max(0, Math.min(100, (shot.minute / maxMin) * 100))}%`;
        pin.title = markerLabel(shot);
        pin.setAttribute("aria-label", markerLabel(shot));
        pin.addEventListener("click", () => selectShot(shot));
        elements.matchTimelineTrack.append(pin);
    });
}

function renderBreakdownGroup(container, counts, total) {
    container.replaceChildren();
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (entries.length === 0 || total === 0) {
        container.innerHTML = `<span style="color:var(--muted);font-size:12px;">Chưa có dữ liệu.</span>`;
        return;
    }
    entries.forEach(([label, count]) => {
        const pct = Math.round((count / total) * 100);
        const item = document.createElement("div");
        item.className = "breakdown-item";
        item.innerHTML = `
            <div class="breakdown-item-top"><span></span><strong></strong></div>
            <div class="breakdown-track"><i style="width:${pct}%"></i></div>`;
        item.querySelector("span").textContent = label;
        item.querySelector("strong").textContent = `${count} (${pct}%)`;
        container.append(item);
    });
}

function renderBreakdown(shots) {
    const bodyCounts = {};
    const outcomeCounts = {};
    shots.forEach((s) => {
        const bp = s.body_part || "Khác";
        const oc = s.outcome || "Khác";
        bodyCounts[bp] = (bodyCounts[bp] || 0) + 1;
        outcomeCounts[oc] = (outcomeCounts[oc] || 0) + 1;
    });
    renderBreakdownGroup(elements.breakdownBodyPart, bodyCounts, shots.length);
    renderBreakdownGroup(elements.breakdownOutcome, outcomeCounts, shots.length);
}

function setPitchView(mode) {
    state.pitchView = mode;
    const boxes = {
        full: { vb: "0 0 120 80", ratio: "3 / 2" },
        home: { vb: "56 0 64 80", ratio: "4 / 5" },
        away: { vb: "0 0 64 80", ratio: "4 / 5" },
    };
    const cfg = boxes[mode] || boxes.full;
    elements.pitch.setAttribute("viewBox", cfg.vb);
    elements.pitch.style.aspectRatio = cfg.ratio;
    elements.zoomPills.forEach((p) => p.classList.toggle("is-active", p.dataset.pitchView === mode));
}

function updateStepButtons() {
    const list = state.visibleShots;
    const idx = list.findIndex((s) => s.event_id === state.selectedShotId);
    elements.prevShot.disabled = list.length === 0 || idx <= 0;
    elements.nextShot.disabled = list.length === 0 || idx === -1 || idx >= list.length - 1;
}

function stepShot(delta) {
    const list = state.visibleShots;
    if (list.length === 0) return;
    const idx = list.findIndex((s) => s.event_id === state.selectedShotId);
    const nextIdx = Math.max(0, Math.min(list.length - 1, (idx === -1 ? 0 : idx) + delta));
    selectShot(list[nextIdx]);
}

function summarizeTeam(shots, teamName) {
    const list = teamName ? shots.filter((shot) => shot.team === teamName) : [];
    const total = list.length;
    const onTarget = list.filter(isOnTarget).length;
    const goals = list.filter(isGoal).length;
    const predicted = list.filter((shot) => typeof shot.source_xg === "number");
    const xg = predicted.length > 0 ? predicted.reduce((sum, shot) => sum + shot.source_xg, 0) : null;
    return {
        total,
        onTarget,
        goals,
        xg,
        conversion: total > 0 ? (goals / total) * 100 : 0,
        xgPerShot: xg !== null && predicted.length > 0 ? xg / predicted.length : null,
    };
}

function renderTeamComparison(shots) {
    const homeName = state.match?.home_team || "Đội nhà";
    const awayName = state.match?.away_team || "Đội khách";
    elements.compHomeName.textContent = homeName;
    elements.compAwayName.textContent = awayName;

    const home = summarizeTeam(shots, state.match?.home_team);
    const away = summarizeTeam(shots, state.match?.away_team);
    elements.homeXgSummary.textContent = home.xg === null ? `Sút: ${home.total}` : `xG: ${home.xg.toFixed(2)} · Sút: ${home.total}`;
    elements.awayXgSummary.textContent = away.xg === null ? `Sút: ${away.total}` : `xG: ${away.xg.toFixed(2)} · Sút: ${away.total}`;

    const metrics = [
        { label: "Tổng cú sút", h: home.total, a: away.total, fmt: (v) => String(v) },
        { label: "Sút trúng đích", h: home.onTarget, a: away.onTarget, fmt: (v) => String(v) },
        { label: "Bàn thắng", h: home.goals, a: away.goals, fmt: (v) => String(v) },
        { label: "Tổng xG StatsBomb", h: home.xg, a: away.xg, fmt: (v) => (v === null ? "—" : v.toFixed(2)) },
        { label: "Tỷ lệ ghi bàn", h: home.conversion, a: away.conversion, fmt: (v) => `${Math.round(v)}%` },
        { label: "xG / cú sút", h: home.xgPerShot, a: away.xgPerShot, fmt: (v) => (v === null ? "—" : v.toFixed(2)) },
    ];

    elements.comparisonRows.replaceChildren();
    metrics.forEach(({ label, h, a, fmt }) => {
        const hv = h ?? 0;
        const av = a ?? 0;
        const max = Math.max(hv, av, 0.0001);
        const hPct = h === null ? 0 : Math.min(100, (hv / max) * 100);
        const aPct = a === null ? 0 : Math.min(100, (av / max) * 100);

        const row = document.createElement("div");
        row.className = "comparison-row";
        row.innerHTML = `
            <div class="comparison-meta">
                <span class="comparison-val home"></span>
                <span class="comparison-label"></span>
                <span class="comparison-val away"></span>
            </div>
            <div class="comparison-track" aria-hidden="true">
                <span class="comparison-half home"><i class="comparison-fill home" style="width:${hPct}%"></i></span>
                <span class="comparison-half away"><i class="comparison-fill away" style="width:${aPct}%"></i></span>
            </div>`;
        row.querySelector(".comparison-val.home").textContent = fmt(h);
        row.querySelector(".comparison-label").textContent = label;
        row.querySelector(".comparison-val.away").textContent = fmt(a);
        elements.comparisonRows.append(row);
    });
}

function renderXgTimeline(shots) {
    const svg = elements.timelineSvg;
    svg.replaceChildren();
    const predicted = shots.filter((s) => typeof s.source_xg === "number");
    elements.timelineEmpty.hidden = predicted.length > 0;
    svg.style.display = predicted.length > 0 ? "block" : "none";
    if (predicted.length === 0) return;

    const W = 640, H = 190, padL = 34, padR = 14, padT = 16, padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxMin = Math.max(90, ...predicted.map((s) => s.minute));

    const buildSeries = (teamName) => {
        let sum = 0;
        const pts = [{ m: 0, xg: 0, goal: false }];
        predicted.filter((s) => s.team === teamName).forEach((s) => {
            pts.push({ m: s.minute, xg: sum, goal: false });
            sum += s.source_xg;
            pts.push({ m: s.minute, xg: sum, goal: isGoal(s), player: s.player });
        });
        pts.push({ m: maxMin, xg: sum, goal: false });
        return { pts, total: sum };
    };

    const homeSeries = buildSeries(state.match?.home_team);
    const awaySeries = buildSeries(state.match?.away_team);
    const maxXg = Math.max(0.5, homeSeries.total, awaySeries.total) * 1.12;
    const sx = (m) => padL + (m / maxMin) * plotW;
    const sy = (xg) => padT + plotH - (xg / maxXg) * plotH;

    const ns = "http://www.w3.org/2000/svg";
    const add = (tag, attrs) => {
        const el = document.createElementNS(ns, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        svg.append(el);
        return el;
    };

    // Lưới ngang và trục phút
    [0, 0.5, 1].forEach((ratio) => {
        const y = padT + plotH * (1 - ratio);
        add("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#e5ece7", "stroke-width": 1 });
        const txt = add("text", { x: padL - 6, y: y + 3, "text-anchor": "end", fill: "#7a8c83", "font-size": 9, "font-family": "Inter, sans-serif" });
        txt.textContent = (maxXg * ratio).toFixed(1);
    });
    [0, 45, 90].forEach((m) => {
        const x = sx(m);
        add("line", { x1: x, y1: padT, x2: x, y2: padT + plotH, stroke: "#edf2ef", "stroke-dasharray": "3 3" });
        const txt = add("text", { x, y: H - 8, "text-anchor": "middle", fill: "#7a8c83", "font-size": 9, "font-family": "Inter, sans-serif" });
        txt.textContent = `${m}′`;
    });

    const drawTeam = (series, color) => {
        const d = series.pts.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.m).toFixed(1)},${sy(p.xg).toFixed(1)}`).join(" ");
        add("path", { d, fill: "none", stroke: color, "stroke-width": 2.4, "stroke-linejoin": "round" });
        series.pts.filter((p) => p.goal).forEach((p) => {
            const c = add("circle", { cx: sx(p.m), cy: sy(p.xg), r: 4.5, fill: color, stroke: "#f5b727", "stroke-width": 2 });
            const title = document.createElementNS(ns, "title");
            title.textContent = `${p.m}′ ${p.player} (Bàn thắng)`;
            c.append(title);
        });
    };

    drawTeam(homeSeries, "#f26b3a");
    drawTeam(awaySeries, "#0ea5a0");
}

function updateStatistics(payload) {
    const shots = payload.shots || [];
    const mapped = shots.filter((shot) => shot.location_status === "valid").length;
    const goals = shots.filter(isGoal).length;
    const predicted = shots.filter((shot) => typeof shot.source_xg === "number").length;
    elements.shotsTotal.textContent = String(payload.totals?.shots ?? shots.length);
    elements.shotsMapped.textContent = String(payload.totals?.mapped ?? mapped);
    elements.goalsTotal.textContent = String(payload.totals?.goals ?? goals);
    elements.predictionsTotal.textContent = String(predicted);
}

function teamClass(team) {
    if (team === state.match?.home_team) return "team-home";
    if (team === state.match?.away_team) return "team-away";
    return "team-other";
}

function teamColor(team) {
    if (team === state.match?.home_team) return "var(--home)";
    if (team === state.match?.away_team) return "var(--away)";
    return "#a78bfa";
}

function markerLabel(shot) {
    const chance = typeof shot.source_xg === "number" ? ` · ${Math.round(shot.source_xg * 100)}% xG` : "";
    return `${shot.minute}′ ${shot.player} (${shot.outcome}${chance})`;
}

function pitchCoords(shot) {
    // Đội nhà giữ nguyên hướng tấn công sang phải; đội khách lật sang khung thành trái để tránh chồng chéo.
    if (shot.team === state.match?.away_team) {
        return { x: 120 - shot.x, y: 80 - shot.y };
    }
    return { x: shot.x, y: shot.y };
}

function showPitchTooltip(shot) {
    const pos = pitchCoords(shot);
    elements.pitchTooltip.textContent = markerLabel(shot);
    elements.pitchTooltip.style.left = `${(pos.x / 120) * 100}%`;
    elements.pitchTooltip.style.top = `${(pos.y / 80) * 100}%`;
    elements.pitchTooltip.hidden = false;
}

function renderPitch(shots) {
    elements.shotLayer.replaceChildren();
    elements.pitchTooltip.hidden = true;
    const mapped = shots
        .filter((shot) => shot.location_status === "valid" && Number.isFinite(shot.x) && Number.isFinite(shot.y))
        // Vẽ bàn thắng và cú sút trúng đích sau cùng để không bị các điểm khác che khuất.
        .sort((a, b) => (isGoal(a) - isGoal(b)) || (isOnTarget(a) - isOnTarget(b)));
    elements.pitchEmpty.hidden = mapped.length > 0;
    elements.pitch.setAttribute("aria-label", `Sân bóng với ${mapped.length} cú sút có tọa độ hợp lệ`);

    const ns = "http://www.w3.org/2000/svg";
    mapped.forEach((shot) => {
        const pos = pitchCoords(shot);
        const radius = typeof shot.source_xg === "number"
            ? 1.05 + Math.sqrt(shot.source_xg) * 1.05
            : 1.25;
        const goal = isGoal(shot);
        const onTarget = isOnTarget(shot);

        const node = document.createElementNS(ns, "g");
        node.setAttribute("class", `shot-node ${teamClass(shot.team)}${onTarget ? " is-on-target" : ""}${goal ? " is-goal" : ""}`);
        node.setAttribute("data-event-id", shot.event_id);
        node.setAttribute("role", "button");
        node.setAttribute("tabindex", "0");
        node.setAttribute("aria-label", markerLabel(shot));

        const halo = document.createElementNS(ns, "circle");
        halo.setAttribute("cx", String(pos.x));
        halo.setAttribute("cy", String(pos.y));
        halo.setAttribute("r", (radius + 0.85).toFixed(2));
        halo.setAttribute("class", "shot-halo");

        const marker = document.createElementNS(ns, "circle");
        marker.setAttribute("cx", String(pos.x));
        marker.setAttribute("cy", String(pos.y));
        marker.setAttribute("r", radius.toFixed(2));
        marker.setAttribute("class", "shot-marker");

        node.append(halo, marker);
        if (goal) {
            const core = document.createElementNS(ns, "circle");
            core.setAttribute("cx", String(pos.x));
            core.setAttribute("cy", String(pos.y));
            core.setAttribute("r", "0.45");
            core.setAttribute("class", "shot-core");
            node.append(core);
        }

        node.addEventListener("mouseenter", () => showPitchTooltip(shot));
        node.addEventListener("mouseleave", () => { elements.pitchTooltip.hidden = true; });
        node.addEventListener("click", () => selectShot(shot));
        node.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectShot(shot);
            }
        });
        elements.shotLayer.append(node);
    });

    elements.pitchSummary.textContent = `${mapped.length} điểm trên sân · rê chuột hoặc bấm để xem`;
}

function renderShotList(shots) {
    elements.list.replaceChildren();
    elements.listEmpty.hidden = shots.length > 0;
    elements.listCount.textContent = String(shots.length);

    const ordered = state.sortMode === "xg"
        ? [...shots].sort((a, b) => (b.source_xg ?? -1) - (a.source_xg ?? -1))
        : shots;

    ordered.forEach((shot) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "shot-row";
        button.dataset.eventId = shot.event_id;
        button.setAttribute("aria-label", markerLabel(shot));
        button.addEventListener("click", () => selectShot(shot));

        const item = document.createElement("li");
        const minute = document.createElement("span");
        minute.className = "row-minute";
        minute.textContent = `${shot.minute}′`;

        const summary = document.createElement("span");
        const player = document.createElement("span");
        player.className = "row-player";
        player.textContent = shot.player;
        const meta = document.createElement("span");
        meta.className = "row-meta";
        const dot = document.createElement("i");
        dot.className = "row-team-dot";
        dot.style.backgroundColor = teamColor(shot.team);
        dot.setAttribute("aria-hidden", "true");
        const team = document.createElement("span");
        team.textContent = shot.team;
        meta.append(dot, team);
        summary.append(player, meta);

        const resultGroup = document.createElement("span");
        resultGroup.className = "row-result-group";
        const result = document.createElement("span");
        result.className = `row-result${isGoal(shot) ? " goal" : ""}${shot.location_status !== "valid" ? " missing" : ""}`;
        result.textContent = shot.location_status === "valid" ? shot.outcome : "Thiếu tọa độ";
        resultGroup.append(result);
        if (typeof shot.source_xg === "number") {
            const xgBadge = document.createElement("span");
            xgBadge.className = "row-xg";
            xgBadge.textContent = `${Math.round(shot.source_xg * 100)}% xG`;
            resultGroup.append(xgBadge);
        }

        button.append(minute, summary, resultGroup);
        item.append(button);
        elements.list.append(item);
    });
}

function selectShot(shot, writeUrl = true) {
    state.selectedShotId = shot?.event_id || null;
    elements.detailEmpty.hidden = Boolean(shot);
    elements.detailContent.hidden = !shot;
    elements.detailMinute.textContent = shot ? `${shot.minute}′` : "—";

    if (!shot) {
        elements.detailMinute.hidden = true;
        return;
    }
    elements.detailMinute.hidden = false;
    elements.detailTeam.textContent = shot.team;
    elements.detailTeam.dataset.team = shot.team === state.match?.away_team ? "away" : "home";
    elements.detailPlayer.textContent = shot.player;
    elements.detailOutcome.textContent = shot.outcome;
    elements.detailShotType.textContent = shot.shot_type || "Không rõ";
    elements.detailBodyPart.textContent = shot.body_part || "Không rõ";
    elements.detailTechnique.textContent = shot.technique || "Không rõ";
    const periodNames = { 1: "Hiệp 1", 2: "Hiệp 2", 3: "Hiệp phụ 1", 4: "Hiệp phụ 2", 5: "Luân lưu" };
    elements.detailPeriod.textContent = periodNames[shot.period] || `Hiệp ${shot.period}`;
    elements.detailLocation.textContent = shot.location_status === "valid" ? `${shot.x.toFixed(1)}, ${shot.y.toFixed(1)}` : "Không có tọa độ";

    if (typeof shot.source_xg === "number") {
        const percent = shot.source_xg * 100;
        elements.detailProbability.textContent = `${percent.toFixed(1)}%`;
        elements.probabilityFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    } else {
        elements.detailProbability.textContent = "Không có xG";
        elements.probabilityFill.style.width = "0%";
    }
    elements.detailModelProbability.textContent = typeof shot.probability === "number"
        ? `${(shot.probability * 100).toFixed(1)}%` : "Chưa có";

    elements.list.querySelectorAll(".shot-row").forEach((row) => {
        const active = row.dataset.eventId === shot.event_id;
        row.classList.toggle("is-selected", active);
        row.setAttribute("aria-pressed", active ? "true" : "false");
    });
    elements.shotLayer.querySelectorAll(".shot-node").forEach((node) => {
        node.classList.toggle("is-selected", node.dataset.eventId === shot.event_id);
    });
    elements.matchTimelineTrack.querySelectorAll(".timeline-pin").forEach((pin) => {
        pin.classList.toggle("is-selected", pin.dataset.eventId === shot.event_id);
    });
    updateStepButtons();
    if (writeUrl) updateUrl(shot.event_id);
}

function exportShotsCsv() {
    if (!state.match || state.visibleShots.length === 0) return;
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Phut", "Doi", "Cau thu", "Ket qua", "Bo phan", "Ky thuat", "X", "Y", "xG StatsBomb", "Uoc tinh Match Lens"];
    const rows = state.visibleShots.map((s) => [
        s.minute,
        s.team,
        s.player,
        s.outcome,
        s.body_part || "",
        s.technique || "",
        s.x ?? "",
        s.y ?? "",
        typeof s.source_xg === "number" ? s.source_xg.toFixed(4) : "",
        typeof s.probability === "number" ? s.probability.toFixed(4) : "",
    ].map(esc).join(","));
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `match-${state.match.id}-shots.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
}

function exportPitchPng() {
    if (!state.match) return;
    // Clone SVG và gắn màu trực tiếp vì ảnh SVG vẽ lên Canvas không đọc file CSS ngoài.
    const clone = elements.pitch.cloneNode(true);
    clone.querySelectorAll(".pitch-lines").forEach((el) => {
        el.setAttribute("fill", "none");
        el.setAttribute("stroke", "rgba(255,255,255,0.45)");
        el.setAttribute("stroke-width", "0.35");
    });
    clone.querySelectorAll(".pitch-spot").forEach((el) => el.setAttribute("fill", "rgba(255,255,255,0.75)"));
    clone.querySelectorAll(".pitch-direction").forEach((el) => {
        el.setAttribute("fill", "rgba(255,255,255,0.55)");
        el.setAttribute("font-size", "2.15");
        el.setAttribute("font-family", "sans-serif");
    });
    clone.querySelectorAll(".shot-node").forEach((node) => {
        const marker = node.querySelector(".shot-marker");
        if (!marker) return;
        const fill = node.classList.contains("team-home") ? "#f26b3a" : node.classList.contains("team-away") ? "#0ea5a0" : "#a78bfa";
        marker.setAttribute("fill", fill);
        marker.setAttribute("stroke", node.classList.contains("is-goal") ? "#f5b727" : "#ffffff");
        marker.setAttribute("stroke-width", node.classList.contains("is-goal") ? "0.65" : "0.35");
        const core = node.querySelector(".shot-core");
        if (core) core.setAttribute("fill", "#f5b727");
    });

    const vb = (clone.getAttribute("viewBox") || "0 0 120 80").split(" ").map(Number);
    const w = 1440;
    const h = Math.round((w * vb[3]) / vb[2]);
    clone.setAttribute("width", String(w));
    clone.setAttribute("height", String(h));

    const xml = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `match-${state.match.id}-shotmap.png`;
        a.click();
    };
    img.src = url;
}

async function shareCurrentView() {
    updateUrl(state.selectedShotId);
    try {
        await navigator.clipboard.writeText(window.location.href);
        const previous = elements.share.innerHTML;
        elements.share.textContent = "Đã sao chép";
        window.setTimeout(() => { elements.share.innerHTML = previous; }, 1500);
    } catch {
        showNotice("Hãy sao chép đường dẫn trên thanh địa chỉ để chia sẻ trận đấu này.");
    }
}

const sidebarMedia = window.matchMedia("(max-width: 760px)");

function setSidebarOpen(open, restoreFocus = true) {
    if (open && !sidebarMedia.matches) return;
    const wasOpen = document.body.classList.contains("sidebar-open");
    document.body.classList.toggle("sidebar-open", open);
    elements.sidebarToggle.setAttribute("aria-expanded", open ? "true" : "false");
    elements.sidebarBackdrop.hidden = !open;
    elements.appMain.inert = open;
    if (open) {
        elements.sidebar.setAttribute("role", "dialog");
        elements.sidebar.setAttribute("aria-modal", "true");
        elements.sidebarClose.focus();
    } else {
        elements.sidebar.removeAttribute("role");
        elements.sidebar.removeAttribute("aria-modal");
        if (wasOpen && restoreFocus && sidebarMedia.matches) elements.sidebarToggle.focus();
    }
}

elements.sidebarToggle.addEventListener("click", () => setSidebarOpen(true));
elements.sidebarClose.addEventListener("click", () => setSidebarOpen(false));
elements.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
sidebarMedia.addEventListener("change", () => {
    if (!sidebarMedia.matches) setSidebarOpen(false, false);
});

const navTabs = [...elements.navTabs];
navTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
        const view = tab.dataset.view || "match";
        switchView(view);
        if (document.body.classList.contains("sidebar-open")) {
            setSidebarOpen(false, false);
            document.getElementById(`view-${view}`)?.focus();
        }
    });
    tab.addEventListener("keydown", (event) => {
        let nextIndex;
        if (event.key === "ArrowDown") nextIndex = (index + 1) % navTabs.length;
        else if (event.key === "ArrowUp") nextIndex = (index - 1 + navTabs.length) % navTabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = navTabs.length - 1;
        else return;
        event.preventDefault();
        const nextTab = navTabs[nextIndex];
        switchView(nextTab.dataset.view || "match");
        nextTab.focus();
    });
});

document.addEventListener("keydown", (event) => {
    if (!document.body.classList.contains("sidebar-open")) return;
    if (event.key === "Escape") {
        event.preventDefault();
        setSidebarOpen(false);
        return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...elements.sidebar.querySelectorAll('a[href], button:not([disabled]):not([tabindex="-1"])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
    }
});
async function changeYear(year, focusCatalog = false) {
    const competition = elements.competition.value;
    const season = elements.season.value;
    elements.year.value = year;
    updateCompetitionPicker(competition, season);
    updateCatalogSummary();
    catalogPage = 1;
    if (state.activeView === "catalog") loadCatalogMatches();
    if (focusCatalog) {
        [...elements.catalogYears.querySelectorAll("button")]
            .find((button) => button.dataset.year === year)?.focus({ preventScroll: true });
    }
    try {
        await loadMatches();
    } catch (error) {
        showNotice(error.message, "error");
    }
}
elements.year.addEventListener("change", () => changeYear(elements.year.value));
elements.catalogSearch.addEventListener("input", renderCatalog);
elements.catalogMatchQuery.addEventListener("input", () => {
    ++catalogRequest;
    catalogPage = 1;
    window.clearTimeout(catalogSearchTimer);
    catalogSearchTimer = window.setTimeout(() => loadCatalogMatches(), 250);
});
elements.catalogSort.addEventListener("change", () => {
    window.clearTimeout(catalogSearchTimer);
    catalogPage = 1;
    loadCatalogMatches();
});
elements.catalogPrev.addEventListener("click", () => loadCatalogMatches(catalogPage - 1));
elements.catalogNext.addEventListener("click", () => loadCatalogMatches(catalogPage + 1));
elements.competition.addEventListener("change", async () => {
    const competition = selectedCompetition();
    if (!competition) return;
    updateSeasons(competition);
    try {
        await loadMatches();
    } catch (error) {
        showNotice(error.message, "error");
    }
});
elements.season.addEventListener("change", () => loadMatches().catch((error) => showNotice(error.message, "error")));
elements.match.addEventListener("change", () => loadSelectedMatch().catch((error) => showNotice(error.message, "error")));
elements.team.addEventListener("change", () => loadShots());
elements.period.addEventListener("change", () => loadShots());
elements.playerSearch.addEventListener("input", () => {
    state.playerQuery = elements.playerSearch.value;
    applyFilters();
});
elements.resetFilters.addEventListener("click", async () => {
    const needReload = Boolean(elements.team.value || elements.period.value);
    elements.team.value = "";
    elements.period.value = "";
    elements.playerSearch.value = "";
    state.playerQuery = "";
    state.outcomeFilter = "all";
    elements.filterPills.forEach((item) => item.classList.toggle("is-active", item.dataset.outcomeFilter === "all"));
    if (needReload) await loadShots();
    else applyFilters();
});
elements.sortShots.addEventListener("click", () => {
    state.sortMode = state.sortMode === "time" ? "xg" : "time";
    elements.sortShots.textContent = state.sortMode === "xg" ? "xG cao nhất" : "Theo phút";
    renderShotList(state.visibleShots);
    if (state.selectedShotId) {
        const selected = state.visibleShots.find((s) => s.event_id === state.selectedShotId);
        if (selected) selectShot(selected, false);
    }
});
elements.leagueMatchSearch.addEventListener("input", () => {
    state.leagueQuery = elements.leagueMatchSearch.value;
    renderLeagueMatchCards();
});
elements.share.addEventListener("click", shareCurrentView);
elements.exportCsv.addEventListener("click", exportShotsCsv);
elements.exportPng.addEventListener("click", exportPitchPng);
elements.prevShot.addEventListener("click", () => stepShot(-1));
elements.nextShot.addEventListener("click", () => stepShot(1));
elements.retry.addEventListener("click", () => loadShots());
elements.filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
        state.outcomeFilter = pill.dataset.outcomeFilter || "all";
        elements.filterPills.forEach((item) => item.classList.toggle("is-active", item === pill));
        applyFilters();
    });
});
elements.zoomPills.forEach((pill) => {
    pill.addEventListener("click", () => setPitchView(pill.dataset.pitchView || "full"));
});
document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || state.activeView !== "match"
        || event.target.closest?.("input, select, textarea, .sidebar, .sidebar-toggle, .sidebar-backdrop, [contenteditable]")) return;
    if (event.key === "ArrowLeft") stepShot(-1);
    if (event.key === "ArrowRight") stepShot(1);
});

loadCompetitions().catch((error) => {
    updateMatchHeader(null);
    renderShots(null);
    showNotice(error.message, "error");
});

function renderShots(shots) {
    state.shots = shots || [];
    applyFilters();
    selectShot(null, false);
}
