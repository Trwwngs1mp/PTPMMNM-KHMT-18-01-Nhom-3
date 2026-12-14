const state = {
    competitions: [],
    matches: [],
    match: null,
    shots: [],
    selectedShotId: null,
    initialMatchId: new URLSearchParams(window.location.search).get("match_id"),
    initialTeam: new URLSearchParams(window.location.search).get("team") || "",
    initialPeriod: new URLSearchParams(window.location.search).get("period") || "",
};

const elements = {
    competition: document.querySelector("#competition-select"),
    season: document.querySelector("#season-select"),
    match: document.querySelector("#match-select"),
    team: document.querySelector("#team-select"),
    period: document.querySelector("#period-select"),
    share: document.querySelector("#share-button"),
    notice: document.querySelector("#notice"),
    matchCompetition: document.querySelector("#match-competition"),
    matchTitle: document.querySelector("#match-title"),
    matchSubtitle: document.querySelector("#match-subtitle"),
    homeTeam: document.querySelector("#home-team"),
    awayTeam: document.querySelector("#away-team"),
    scoreline: document.querySelector("#scoreline"),
    homeLegend: document.querySelector("#home-legend"),
    awayLegend: document.querySelector("#away-legend"),
    shotsTotal: document.querySelector("#shots-total"),
    shotsMapped: document.querySelector("#shots-mapped"),
    goalsTotal: document.querySelector("#goals-total"),
    predictionsTotal: document.querySelector("#predictions-total"),
    pitch: document.querySelector("#pitch"),
    shotLayer: document.querySelector("#shot-layer"),
    pitchEmpty: document.querySelector("#pitch-empty"),
    pitchSummary: document.querySelector("#pitch-summary"),
    predictionStatus: document.querySelector("#prediction-status"),
    retry: document.querySelector("#retry-button"),
    detailEmpty: document.querySelector("#detail-empty"),
    detailContent: document.querySelector("#detail-content"),
    detailMinute: document.querySelector("#detail-minute"),
    detailTeam: document.querySelector("#detail-team"),
    detailPlayer: document.querySelector("#detail-player"),
    detailProbability: document.querySelector("#detail-probability"),
    probabilityFill: document.querySelector("#probability-fill"),
    detailOutcome: document.querySelector("#detail-outcome"),
    detailBodyPart: document.querySelector("#detail-body-part"),
    detailTechnique: document.querySelector("#detail-technique"),
    detailLocation: document.querySelector("#detail-location"),
    list: document.querySelector("#shot-list"),
    listEmpty: document.querySelector("#list-empty"),
    listCount: document.querySelector("#list-count"),
};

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

function updateMatchHeader(match) {
    state.match = match;
    if (!match) {
        elements.matchCompetition.textContent = "CHỌN TRẬN ĐẤU";
        elements.matchTitle.textContent = "Chưa có trận đấu";
        elements.matchSubtitle.textContent = "Hãy nhập dữ liệu StatsBomb để bắt đầu.";
        elements.homeTeam.textContent = "—";
        elements.awayTeam.textContent = "—";
        elements.scoreline.textContent = "— : —";
        elements.homeLegend.textContent = "Đội nhà";
        elements.awayLegend.textContent = "Đội khách";
        return;
    }

    const competitionName = match.competition || selectedCompetition()?.name || "Giải đấu";
    const seasonName = match.season || selectedSeason()?.name || "Mùa giải";
    elements.matchCompetition.textContent = `${competitionName} · ${seasonName}`.toLocaleUpperCase("vi");
    elements.matchTitle.textContent = `${match.home_team} — ${match.away_team}`;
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

async function loadCompetitions() {
    const payload = await requestJson("/api.php?action=competitions");
    state.competitions = payload.competitions || [];
    if (state.competitions.length === 0) {
        throw new Error("Chưa có dữ liệu trong CSDL. Hãy chạy lệnh nhập dữ liệu mẫu trong README.");
    }

    setOptions(elements.competition, state.competitions.map((item) => ({ value: item.id, label: item.name })));
    elements.competition.disabled = false;
    let chosenCompetition = state.competitions[0];
    let chosenSeasonId = String(chosenCompetition.seasons[0]?.id ?? "");
    if (state.initialMatchId) {
        try {
            const query = new URLSearchParams({ action: "match", match_id: state.initialMatchId });
            const initial = await requestJson(`/api.php?${query}`);
            const match = initial.match;
            const matchCompetition = state.competitions.find((item) => item.id === match.competition_id);
            const matchSeason = matchCompetition?.seasons.find((item) => item.id === match.season_id);
            if (matchCompetition && matchSeason) {
                chosenCompetition = matchCompetition;
                chosenSeasonId = String(matchSeason.id);
            }
        } catch {
            showNotice("Không tìm thấy trận trong đường dẫn; đang mở dữ liệu mẫu.", "warning");
        }
    }

    elements.competition.value = String(chosenCompetition.id);
    updateSeasons(chosenCompetition);
    if (chosenSeasonId) elements.season.value = chosenSeasonId;
    await loadMatches();
}

function updateSeasons(competition) {
    setOptions(elements.season, competition.seasons.map((item) => ({ value: item.id, label: item.name })));
    elements.season.disabled = competition.seasons.length === 0;
    if (competition.seasons.length > 0) {
        elements.season.value = String(competition.seasons[0].id);
    }
}

async function loadMatches() {
    const competition = selectedCompetition();
    const season = selectedSeason();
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
    const payload = await requestJson(`/api.php?${query}`);
    state.matches = payload.matches || [];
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

async function loadSelectedMatch() {
    const match = state.matches.find((item) => String(item.id) === elements.match.value);
    updateMatchHeader(match || null);
    if (!match) {
        renderShots(null);
        return;
    }
    populateTeamFilter(match);
    if (state.initialPeriod) {
        elements.period.value = state.initialPeriod;
        state.initialPeriod = "";
    }
    elements.period.disabled = false;
    elements.share.disabled = false;
    await loadShots();
}

function updateUrl(selectedShotId = state.selectedShotId) {
    if (!state.match) return;
    const url = new URL(window.location.href);
    url.searchParams.set("match_id", String(state.match.id));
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
    showNotice("");
    elements.pitchSummary.textContent = "Đang tải cú sút...";
    const query = new URLSearchParams({ action: "shots", match_id: String(state.match.id) });
    if (elements.team.value) query.set("team", elements.team.value);
    if (elements.period.value) query.set("period", elements.period.value);
    try {
        const payload = await requestJson(`/api.php?${query}`);
        state.shots = payload.shots || [];
        updateMatchHeader(payload.match || state.match);
        updateStatistics(payload);
        renderPitch(state.shots);
        renderShotList(state.shots);
        elements.predictionStatus.dataset.state = payload.prediction_status;
        elements.retry.hidden = payload.prediction_status !== "unavailable";
        if (payload.prediction_status === "unavailable") {
            elements.predictionStatus.textContent = "Python chưa phản hồi · vẫn hiển thị cú sút";
        } else if (payload.prediction_status === "no_valid_shots") {
            elements.predictionStatus.textContent = "Không có tọa độ hợp lệ để dự đoán";
        } else {
            elements.predictionStatus.textContent = payload.model === "statsbomb-logistic-v1"
                ? "Python logistic đã huấn luyện"
                : "Python baseline đang chạy";
        }
        if (payload.prediction_status === "unavailable") {
            showNotice("Không kết nối được dịch vụ Python. Bản đồ và kết quả thật vẫn dùng được; hãy chạy python-service/server.py để hiện xác suất.", "warning");
        }

        const requestedShot = new URLSearchParams(window.location.search).get("shot_id");
        const selected = state.shots.find((shot) => shot.event_id === requestedShot)
            || state.shots.find((shot) => shot.minute === 32)
            || state.shots[0]
            || null;
        selectShot(selected, false);
        updateUrl(selected?.event_id || null);
    } catch (error) {
        state.shots = [];
        updateStatistics({ totals: { shots: 0, mapped: 0, goals: 0 }, shots: [] });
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

function updateStatistics(payload) {
    const shots = payload.shots || [];
    const predicted = shots.filter((shot) => typeof shot.probability === "number").length;
    elements.shotsTotal.textContent = String(payload.totals?.shots ?? shots.length);
    elements.shotsMapped.textContent = String(payload.totals?.mapped ?? 0);
    elements.goalsTotal.textContent = String(payload.totals?.goals ?? 0);
    elements.predictionsTotal.textContent = String(predicted);
}

function teamClass(team) {
    if (team === state.match?.home_team) return "team-home";
    if (team === state.match?.away_team) return "team-away";
    return "team-other";
}

function teamColor(team) {
    if (team === state.match?.home_team) return "var(--orange)";
    if (team === state.match?.away_team) return "var(--teal)";
    return "#8874bd";
}

function markerLabel(shot) {
    const chance = typeof shot.probability === "number" ? `, xác suất ${Math.round(shot.probability * 100)} phần trăm` : "";
    return `Phút ${shot.minute}, ${shot.player}, ${shot.outcome}${chance}`;
}

function renderPitch(shots) {
    elements.shotLayer.replaceChildren();
    const mapped = shots.filter((shot) => shot.location_status === "valid" && Number.isFinite(shot.x) && Number.isFinite(shot.y));
    elements.pitchEmpty.hidden = mapped.length > 0;
    elements.pitch.setAttribute("aria-label", `Sân bóng với ${mapped.length} cú sút có tọa độ hợp lệ`);

    mapped.forEach((shot) => {
        const marker = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        marker.setAttribute("cx", String(shot.x));
        marker.setAttribute("cy", String(shot.y));
        marker.setAttribute("r", "1.65");
        marker.setAttribute("class", `shot-marker ${teamClass(shot.team)}${shot.outcome.toLowerCase() === "goal" ? " is-goal" : ""}`);
        marker.setAttribute("data-event-id", shot.event_id);
        marker.setAttribute("role", "button");
        marker.setAttribute("tabindex", "0");
        marker.setAttribute("aria-label", markerLabel(shot));
        const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
        title.textContent = markerLabel(shot);
        marker.append(title);
        marker.addEventListener("click", () => selectShot(shot));
        marker.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectShot(shot);
            }
        });
        elements.shotLayer.append(marker);
    });

    elements.pitchSummary.textContent = `${mapped.length} điểm trên sân · chọn một điểm để xem chi tiết`;
}

function renderShotList(shots) {
    elements.list.replaceChildren();
    elements.listEmpty.hidden = shots.length > 0;
    elements.listCount.textContent = String(shots.length);

    shots.forEach((shot) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "shot-row";
        button.dataset.eventId = shot.event_id;
        button.setAttribute("aria-label", markerLabel(shot));
        button.addEventListener("click", () => selectShot(shot));

        const item = document.createElement("li");
        item.className = "shot-list-item";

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

        const result = document.createElement("span");
        result.className = `row-result${shot.outcome.toLowerCase() === "goal" ? " goal" : ""}${shot.location_status !== "valid" ? " missing" : ""}`;
        result.textContent = shot.location_status === "valid" ? shot.outcome : "Thiếu tọa độ";
        button.append(minute, summary, result);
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
    elements.detailBodyPart.textContent = shot.body_part || "Không rõ";
    elements.detailTechnique.textContent = shot.technique || "Không rõ";
    elements.detailLocation.textContent = shot.location_status === "valid" ? `${shot.x.toFixed(1)}, ${shot.y.toFixed(1)}` : "Không có tọa độ hợp lệ";

    if (typeof shot.probability === "number") {
        const percent = Math.round(shot.probability * 100);
        elements.detailProbability.textContent = `${percent}%`;
        elements.probabilityFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    } else {
        elements.detailProbability.textContent = "Chưa có dự báo";
        elements.probabilityFill.style.width = "0%";
    }

    elements.list.querySelectorAll(".shot-row").forEach((row) => {
        const active = row.dataset.eventId === shot.event_id;
        row.classList.toggle("is-selected", active);
        row.setAttribute("aria-pressed", active ? "true" : "false");
    });
    elements.shotLayer.querySelectorAll(".shot-marker").forEach((marker) => {
        marker.classList.toggle("is-selected", marker.dataset.eventId === shot.event_id);
    });
    if (writeUrl) updateUrl(shot.event_id);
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

elements.season.addEventListener("change", async () => {
    try {
        await loadMatches();
    } catch (error) {
        showNotice(error.message, "error");
    }
});

elements.match.addEventListener("change", () => loadSelectedMatch().catch((error) => showNotice(error.message, "error")));
elements.team.addEventListener("change", () => loadShots());
elements.period.addEventListener("change", () => loadShots());
elements.share.addEventListener("click", shareCurrentView);
elements.retry.addEventListener("click", () => loadShots());

loadCompetitions().catch((error) => {
    updateMatchHeader(null);
    renderShots(null);
    showNotice(error.message, "error");
});

function renderShots(shots) {
    state.shots = shots || [];
    updateStatistics({ shots: state.shots, totals: { shots: 0, mapped: 0, goals: 0 } });
    renderPitch(state.shots);
    renderShotList(state.shots);
    selectShot(null, false);
}
