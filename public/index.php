<?php
declare(strict_types=1);
?>
<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0b251f">
    <meta name="description" content="Match Lens — Nền tảng phân tích cú sút, xG Timeline và thống kê giải đấu từ StatsBomb Open Data.">
    <title>Match Lens · Football Analytics Studio</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/assets/app.css">
</head>
<body>
<div class="app-shell">
    <aside class="sidebar" id="app-sidebar" aria-label="Thanh điều hướng">
        <div class="sidebar-head">
            <a class="brand" href="/" aria-label="Match Lens — trang chủ">
                <span class="brand-mark" aria-hidden="true">ML</span>
                <span class="brand-copy">
                    <strong>Match Lens</strong>
                    <small>FOOTBALL ANALYTICS</small>
                </span>
            </a>
            <button class="sidebar-close" id="sidebar-close" type="button" aria-label="Đóng thanh điều hướng">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
        </div>
        <nav class="sidebar-nav" aria-label="Điều hướng chính">
            <p class="sidebar-label">KHÔNG GIAN LÀM VIỆC</p>
            <div class="nav-tabs" role="tablist" aria-label="Chế độ xem" aria-orientation="vertical">
                <button type="button" class="nav-tab is-active" id="tab-match" role="tab" aria-selected="true" aria-controls="view-match" data-view="match">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/></svg>
                    <span>Phân tích trận đấu</span>
                </button>
                <button type="button" class="nav-tab" id="tab-league" role="tab" aria-selected="false" aria-controls="view-league" tabindex="-1" data-view="league">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20h16M7 16v-5m5 5V5m5 11V8"/></svg>
                    <span>Tổng quan giải đấu</span>
                </button>
                <button type="button" class="nav-tab" id="tab-catalog" role="tab" aria-selected="false" aria-controls="view-catalog" tabindex="-1" data-view="catalog">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
                    <span>Danh mục</span>
                </button>
            </div>
        </nav>
    </aside>
    <button class="sidebar-backdrop" id="sidebar-backdrop" type="button" aria-label="Đóng thanh điều hướng" tabindex="-1" hidden></button>
    <div class="app-main" id="app-main">
    <header class="topbar">
        <div class="topbar-inner">
            <button class="sidebar-toggle" id="sidebar-toggle" type="button" aria-controls="app-sidebar" aria-expanded="false">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
                <span>Điều hướng</span>
            </button>

            <div class="match-picker" aria-label="Chọn giải đấu và trận đấu">
                <label class="picker-item">
                    <span>Năm</span>
                    <select id="year-select" aria-label="Chọn năm thi đấu" disabled>
                        <option value="">Tất cả năm</option>
                    </select>
                </label>
                <label class="picker-item">
                    <span>Giải đấu</span>
                    <select id="competition-select" aria-label="Chọn giải đấu" disabled>
                        <option>Đang tải...</option>
                    </select>
                </label>
                <label class="picker-item">
                    <span>Mùa giải</span>
                    <select id="season-select" aria-label="Chọn mùa giải" disabled>
                        <option>—</option>
                    </select>
                </label>
                <label class="picker-item picker-match">
                    <span>Trận đấu</span>
                    <select id="match-select" aria-label="Chọn trận đấu" disabled>
                        <option>—</option>
                    </select>
                </label>
            </div>
        </div>
    </header>

    <main class="page-content">
        <div class="notice" id="notice" role="status" aria-live="polite" hidden></div>

        <section class="catalog-overview" aria-label="Phạm vi dữ liệu">
            <div>
                <p class="eyebrow">DANH MỤC STATS BOMB OPEN DATA</p>
                <strong id="catalog-summary" aria-live="polite">Đang tải danh mục trận đấu...</strong>
            </div>
            <a id="catalog-source" href="https://github.com/hudl/open-data" target="_blank" rel="noreferrer">Xem nguồn dữ liệu ↗</a>
        </section>

        <!-- TAB 1: PHÂN TÍCH TRẬN ĐẤU -->
        <div id="view-match" class="view-section" role="tabpanel" aria-labelledby="tab-match" tabindex="-1">
            <section class="scoreboard panel" aria-label="Thông tin trận đấu">
                <div class="scoreboard-meta">
                    <span class="match-badge" id="match-competition">ĐANG TẢI TRẬN ĐẤU</span>
                    <span class="match-date" id="match-subtitle">Giải đấu · Mùa giải · Ngày thi đấu</span>
                </div>
                <div class="scoreboard-main">
                    <div class="team-side home">
                        <span class="team-dot home" aria-hidden="true"></span>
                        <div class="team-info">
                            <strong id="home-team">—</strong>
                            <small id="home-xg-summary">xG: —</small>
                        </div>
                    </div>
                    <div class="score-center" aria-label="Tỷ số trận đấu">
                        <strong class="scoreline" id="scoreline">— : —</strong>
                        <span class="score-caption">TỶ SỐ CHÍNH THỨC</span>
                    </div>
                    <div class="team-side away">
                        <div class="team-info">
                            <strong id="away-team">—</strong>
                            <small id="away-xg-summary">xG: —</small>
                        </div>
                        <span class="team-dot away" aria-hidden="true"></span>
                    </div>
                </div>
            </section>

            <section class="panel timeline-bar-panel" aria-label="Dòng thời gian các cú sút trong trận">
                <div class="timeline-bar-head">
                    <span class="eyebrow">DÒNG THỜI GIAN TRẬN ĐẤU</span>
                    <div class="timeline-legend">
                        <span><i class="legend-dot home" aria-hidden="true"></i>Trên trục: Đội nhà</span>
                        <span><i class="legend-dot away" aria-hidden="true"></i>Dưới trục: Đội khách</span>
                        <span><i class="legend-goal" aria-hidden="true"></i>Bàn thắng</span>
                        <span class="timeline-bar-note">· Bấm mốc tròn để xem chi tiết</span>
                    </div>
                </div>
                <div class="timeline-track" id="match-timeline-track">
                    <div class="timeline-axis" aria-hidden="true"></div>
                    <span class="timeline-tick" style="left:0%">0′</span>
                    <span class="timeline-tick timeline-ht" id="timeline-ht" style="left:50%">HT</span>
                    <span class="timeline-tick" id="timeline-end" style="left:100%">90′</span>
                </div>
            </section>

            <section class="toolbar panel" aria-label="Bộ lọc dữ liệu cú sút">
                <div class="toolbar-filters">
                    <label class="toolbar-field">
                        <span>Đội</span>
                        <select id="team-select" aria-label="Lọc theo đội" disabled>
                            <option value="">Cả hai đội</option>
                        </select>
                    </label>
                    <label class="toolbar-field">
                        <span>Hiệp</span>
                        <select id="period-select" aria-label="Lọc theo hiệp" disabled>
                            <option value="">Trận đấu, trừ luân lưu</option>
                            <option value="1">Hiệp 1</option>
                            <option value="2">Hiệp 2</option>
                            <option value="3">Hiệp phụ 1</option>
                            <option value="4">Hiệp phụ 2</option>
                            <option value="5">Loạt luân lưu</option>
                        </select>
                    </label>
                    <div class="toolbar-field">
                        <span>Kết quả</span>
                        <div class="pill-group" role="group" aria-label="Lọc nhanh theo kết quả">
                            <button type="button" class="filter-pill is-active" data-outcome-filter="all">Tất cả</button>
                            <button type="button" class="filter-pill" data-outcome-filter="on_target">Trúng đích</button>
                            <button type="button" class="filter-pill" data-outcome-filter="goal">Bàn thắng</button>
                        </div>
                    </div>
                    <label class="toolbar-field search-field">
                        <span>Cầu thủ</span>
                        <input id="player-search" type="search" placeholder="Tìm tên cầu thủ..." aria-label="Tìm theo tên cầu thủ">
                    </label>
                    <button class="utility-button" id="reset-filters-button" type="button" hidden>Đặt lại</button>
                </div>
                <div class="toolbar-actions">
                    <div class="service-controls">
                        <span id="prediction-status" class="service-status">Đang kết nối mô hình</span>
                        <button class="retry-button" id="retry-button" type="button" hidden>Thử lại</button>
                    </div>
                    <button class="utility-button" id="export-csv-button" type="button" disabled title="Tải danh sách cú sút dạng CSV">
                        CSV
                    </button>
                    <button class="utility-button" id="export-png-button" type="button" disabled title="Tải ảnh bản đồ cú sút">
                        PNG
                    </button>
                    <button class="share-button" id="share-button" type="button" disabled>
                        <span aria-hidden="true">↗</span> Chia sẻ
                    </button>
                </div>
            </section>

            <section class="workspace-grid" aria-label="Không gian phân tích cú sút">
                <div class="main-column">
                    <article class="panel pitch-panel" aria-labelledby="pitch-heading">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">BẢN ĐỒ DỨT ĐIỂM</p>
                                <h1 id="pitch-heading">Vị trí cú sút trên sân</h1>
                            </div>
                            <div class="pitch-controls">
                                <div class="pill-group" role="group" aria-label="Chế độ xem sân">
                                    <button type="button" class="zoom-pill is-active" data-pitch-view="full">Toàn sân</button>
                                    <button type="button" class="zoom-pill" data-pitch-view="home">Nửa phải</button>
                                    <button type="button" class="zoom-pill" data-pitch-view="away">Nửa trái</button>
                                </div>
                                <div class="legend" aria-label="Chú giải bản đồ">
                                    <span><i class="legend-dot home" aria-hidden="true"></i><span id="home-legend">Đội nhà</span></span>
                                    <span><i class="legend-dot away" aria-hidden="true"></i><span id="away-legend">Đội khách</span></span>
                                    <span><i class="legend-goal" aria-hidden="true"></i>Bàn thắng</span>
                                    <span class="legend-size">Kích thước = xG</span>
                                </div>
                            </div>
                        </div>

                        <div class="pitch-wrap">
                            <svg id="pitch" viewBox="0 0 120 80" role="group" aria-labelledby="pitch-heading pitch-description">
                                <desc id="pitch-description">Sơ đồ sân bóng 120x80 hiển thị các cú sút có thể chọn bằng chuột hoặc bàn phím.</desc>
                                <defs>
                                    <pattern id="grass-stripes" width="10" height="80" patternUnits="userSpaceOnUse">
                                        <rect width="5" height="80" fill="#144936"></rect>
                                        <rect x="5" width="5" height="80" fill="#18533e"></rect>
                                    </pattern>
                                    <pattern id="goal-net" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
                                        <path d="M 1.2 0 L 0 0 0 1.2" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.18"></path>
                                    </pattern>
                                    <radialGradient id="pitch-vignette" cx="50%" cy="50%" r="65%">
                                        <stop offset="65%" stop-color="#0b2c20" stop-opacity="0"></stop>
                                        <stop offset="100%" stop-color="#082017" stop-opacity="0.34"></stop>
                                    </radialGradient>
                                </defs>
                                <rect x="0" y="0" width="120" height="80" rx="2.2" fill="#0f392a"></rect>
                                <rect x="2" y="2" width="116" height="76" rx="1" fill="url(#grass-stripes)"></rect>
                                <rect x="0" y="0" width="120" height="80" rx="2.2" fill="url(#pitch-vignette)" pointer-events="none"></rect>
                                <!-- Vùng cấm địa tô nhấn nhẹ -->
                                <rect x="2" y="18" width="16.5" height="44" fill="rgba(255,255,255,0.025)"></rect>
                                <rect x="101.5" y="18" width="16.5" height="44" fill="rgba(255,255,255,0.025)"></rect>
                                <g class="pitch-lines" aria-hidden="true">
                                    <rect x="2" y="2" width="116" height="76" rx="0.6"></rect>
                                    <line x1="60" y1="2" x2="60" y2="78"></line>
                                    <circle cx="60" cy="40" r="9.15"></circle>
                                    <circle class="pitch-spot" cx="60" cy="40" r="0.65"></circle>
                                    <!-- Vòng cấm 16m50 & 5m50 -->
                                    <rect x="2" y="18" width="16.5" height="44"></rect>
                                    <rect x="101.5" y="18" width="16.5" height="44"></rect>
                                    <rect x="2" y="30" width="5.5" height="20"></rect>
                                    <rect x="112.5" y="30" width="5.5" height="20"></rect>
                                    <!-- Khung thành kèm lưới -->
                                    <rect class="pitch-goal" x="0.5" y="36" width="1.5" height="8" fill="url(#goal-net)"></rect>
                                    <rect class="pitch-goal" x="118" y="36" width="1.5" height="8" fill="url(#goal-net)"></rect>
                                    <circle class="pitch-spot" cx="13" cy="40" r="0.55"></circle>
                                    <circle class="pitch-spot" cx="107" cy="40" r="0.55"></circle>
                                    <!-- Cung 16m50 -->
                                    <path d="M18.5 32.7 A9.15 9.15 0 0 1 18.5 47.3"></path>
                                    <path d="M101.5 32.7 A9.15 9.15 0 0 0 101.5 47.3"></path>
                                    <!-- Cung phạt góc 4 góc -->
                                    <path d="M2 3.2 A1.2 1.2 0 0 0 3.2 2"></path>
                                    <path d="M116.8 2 A1.2 1.2 0 0 0 118 3.2"></path>
                                    <path d="M2 76.8 A1.2 1.2 0 0 1 3.2 78"></path>
                                    <path d="M116.8 78 A1.2 1.2 0 0 1 118 76.8"></path>
                                </g>
                                <g id="shot-layer" aria-label="Các điểm cú sút"></g>
                                <text class="pitch-direction" x="4" y="75.5" text-anchor="start">← Đội khách tấn công</text>
                                <text class="pitch-direction" x="116" y="75.5" text-anchor="end">Đội nhà tấn công →</text>
                            </svg>
                            <div class="pitch-tooltip" id="pitch-tooltip" hidden></div>
                            <div class="pitch-empty" id="pitch-empty" hidden>
                                <span class="empty-icon" aria-hidden="true">⌖</span>
                                <strong>Không có điểm sút trên sân</strong>
                                <span>Thử đổi bộ lọc hoặc kiểm tra danh sách cú sút bên cạnh.</span>
                            </div>
                        </div>

                        <div class="pitch-footer">
                            <span id="pitch-summary">Đang tải bản đồ...</span>
                            <div class="kpi-inline" aria-label="Tóm tắt nhanh">
                                <span>Tổng: <strong id="shots-total">—</strong></span>
                                <span>Trên sân: <strong id="shots-mapped">—</strong></span>
                                <span>Bàn thắng: <strong id="goals-total">—</strong></span>
                                <span>Có xG: <strong id="predictions-total">—</strong></span>
                            </div>
                        </div>
                    </article>

                    <article class="panel timeline-panel" aria-labelledby="timeline-heading">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">DIỄN BIẾN KỲ VỌNG</p>
                                <h2 id="timeline-heading">Biểu đồ tích lũy xG theo phút</h2>
                            </div>
                            <div class="legend">
                                <span><i class="legend-dot home" aria-hidden="true"></i>Đội nhà</span>
                                <span><i class="legend-dot away" aria-hidden="true"></i>Đội khách</span>
                                <span><i class="legend-goal" aria-hidden="true"></i>Bàn thắng</span>
                            </div>
                        </div>
                        <div class="timeline-wrap">
                            <svg id="xg-timeline" viewBox="0 0 640 190" role="img" aria-label="Biểu đồ diễn biến xG tích lũy theo phút"></svg>
                            <div class="timeline-empty" id="timeline-empty" hidden>Chưa có dữ liệu xác suất xG để vẽ biểu đồ.</div>
                        </div>
                    </article>

                    <article class="panel comparison-panel" aria-labelledby="comparison-heading">
                        <div class="comparison-header">
                            <span class="comparison-team home" id="comp-home-name">Đội nhà</span>
                            <div class="comparison-title-group">
                                <p class="eyebrow">SO SÁNH TRẬN ĐẤU</p>
                                <h2 id="comparison-heading">Thống kê hai đội</h2>
                            </div>
                            <span class="comparison-team away" id="comp-away-name">Đội khách</span>
                        </div>
                        <div class="comparison-rows" id="comparison-rows"></div>
                        <p class="panel-caption">xG (bàn thắng kỳ vọng) trong biểu đồ và so sánh lấy từ StatsBomb cho các cú sút có giá trị xG.</p>
                    </article>

                    <article class="panel breakdown-panel" aria-labelledby="breakdown-heading">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">PHÂN TÍCH CHI TIẾT</p>
                                <h2 id="breakdown-heading">Phân bố bộ phận &amp; kết quả sút</h2>
                            </div>
                            <span class="timeline-note">Theo bộ lọc Đội &amp; Hiệp</span>
                        </div>
                        <div class="breakdown-grid">
                            <div>
                                <h3 class="breakdown-subtitle">Theo bộ phận dứt điểm</h3>
                                <div class="breakdown-bars" id="breakdown-bodypart"></div>
                            </div>
                            <div>
                                <h3 class="breakdown-subtitle">Theo kết quả cú sút</h3>
                                <div class="breakdown-bars" id="breakdown-outcome"></div>
                            </div>
                        </div>
                    </article>
                </div>

                <aside class="side-column">
                    <article class="panel detail-panel" aria-labelledby="detail-heading">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">CHI TIẾT CÚ SÚT</p>
                                <h2 id="detail-heading">Thông số dứt điểm</h2>
                            </div>
                            <div class="detail-nav">
                                <button type="button" class="step-button" id="prev-shot-button" aria-label="Cú sút trước" disabled>‹</button>
                                <span class="detail-minute" id="detail-minute" hidden>—</span>
                                <button type="button" class="step-button" id="next-shot-button" aria-label="Cú sút tiếp theo" disabled>›</button>
                            </div>
                        </div>

                        <div class="detail-empty" id="detail-empty">
                            <span class="detail-empty-icon" aria-hidden="true">◎</span>
                            <p>Chọn một điểm trên sân hoặc một dòng trong danh sách để xem phân tích chi tiết.</p>
                        </div>

                        <div class="detail-content" id="detail-content" hidden>
                            <div class="detail-player-head">
                                <span class="team-pill" id="detail-team">—</span>
                                <h3 id="detail-player">—</h3>
                            </div>
                            <div class="probability-block">
                                <div class="probability-top">
                                    <span class="probability-label">xG CỦA STATSBOMB</span>
                                    <strong id="detail-probability">—</strong>
                                </div>
                                <span class="probability-track"><i id="probability-fill"></i></span>
                            </div>
                            <div class="detail-grid">
                                <div class="detail-cell"><span>Kết quả</span><strong id="detail-outcome">—</strong></div>
                                <div class="detail-cell"><span>Tình huống</span><strong id="detail-shot-type">—</strong></div>
                                <div class="detail-cell"><span>Bộ phận</span><strong id="detail-body-part">—</strong></div>
                                <div class="detail-cell"><span>Kỹ thuật</span><strong id="detail-technique">—</strong></div>
                                <div class="detail-cell"><span>Hiệp đấu</span><strong id="detail-period">—</strong></div>
                                <div class="detail-cell"><span>Tọa độ (X, Y)</span><strong id="detail-location">—</strong></div>
                                <div class="detail-cell"><span>Ước tính Match Lens</span><strong id="detail-model-probability">—</strong></div>
                            </div>
                            <p class="panel-caption">Tọa độ (X, Y) theo sân chuẩn StatsBomb 120 × 80 (hướng tấn công sang phải).</p>
                        </div>
                    </article>

                    <article class="panel shot-list-panel" aria-labelledby="shot-list-heading">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">DIỄN BIẾN</p>
                                <h2 id="shot-list-heading">Danh sách cú sút</h2>
                                <p class="panel-caption inline-caption">Bấm dòng để xem trên sân</p>
                            </div>
                            <div class="list-header-actions">
                                <button type="button" class="utility-button sort-button" id="sort-shots-button" title="Đổi thứ tự sắp xếp">Theo phút</button>
                                <span class="list-count" id="list-count">0</span>
                            </div>
                        </div>
                        <ul class="shot-list" id="shot-list" aria-label="Danh sách cú sút của trận đấu"></ul>
                        <div class="list-empty" id="list-empty" hidden>Không có cú sút nào phù hợp với bộ lọc hiện tại.</div>
                    </article>
                </aside>
            </section>
        </div>

        <!-- TAB 2: TỔNG QUAN GIẢI ĐẤU -->
        <section id="view-catalog" class="view-section" role="tabpanel" aria-labelledby="tab-catalog" tabindex="-1" hidden>
            <div class="catalog-heading">
                <p class="eyebrow">STATSBOMB OPEN DATA</p>
                <h1>Khám phá danh mục</h1>
                <p>Chọn năm thi đấu để xem số trận có dữ liệu, sau đó mở một giải đấu để xem các mùa và trận.</p>
            </div>
            <div class="catalog-grid">
                <article class="panel catalog-panel">
                    <div class="panel-header">
                        <div><p class="eyebrow">PHÂN BỐ</p><h2>Trận theo năm</h2></div>
                    </div>
                    <div class="catalog-years" id="catalog-years" role="group" aria-label="Chọn năm từ danh mục"></div>
                </article>
                <article class="panel catalog-panel">
                    <div class="panel-header">
                        <div><p class="eyebrow">GIẢI ĐẤU</p><h2>Trận theo giải</h2></div>
                        <input id="catalog-search" class="league-search-input" type="search" placeholder="Tìm giải đấu..." aria-label="Tìm giải đấu trong danh mục">
                    </div>
                    <div class="catalog-leagues" id="catalog-leagues"></div>
                </article>
            </div>
            <article class="panel catalog-panel catalog-search-panel">
                <div class="panel-header">
                    <div><p class="eyebrow">TRA CỨU</p><h2>Tìm trận đấu</h2></div>
                    <div class="catalog-search-controls">
                        <input id="catalog-match-query" class="league-search-input" type="search" maxlength="200" placeholder="Tên đội hoặc giải đấu..." aria-label="Tìm trận theo đội hoặc giải đấu">
                        <label>Sắp xếp
                            <select id="catalog-sort" class="league-search-input">
                                <option value="balanced">Xen kẽ năm và giải</option>
                                <option value="year">Xen kẽ theo năm</option>
                                <option value="competition">Xen kẽ theo giải</option>
                                <option value="recent">Mới nhất trước</option>
                            </select>
                        </label>
                    </div>
                </div>
                <p class="panel-caption">Mỗi lượt lấy một trận từ mỗi nhóm còn dữ liệu. Các trận đều có thể xem qua các trang.</p>
                <div id="catalog-match-results" class="catalog-match-results" aria-live="polite"></div>
                <div class="catalog-pagination">
                    <button type="button" class="utility-button" id="catalog-prev" disabled>Trang trước</button>
                    <span id="catalog-page" aria-live="polite">—</span>
                    <button type="button" class="utility-button" id="catalog-next" disabled>Trang sau</button>
                </div>
            </article>
        </section>

        <section id="view-league" class="view-section" role="tabpanel" aria-labelledby="tab-league" tabindex="-1" hidden>
            <div class="league-kpis">
                <article class="panel kpi-card"><span>SỐ TRẬN ĐÃ NHẬP</span><strong id="league-matches-count">—</strong><small class="kpi-note">trong mùa giải đang chọn</small></article>
                <article class="panel kpi-card"><span>TỔNG CÚ SÚT</span><strong id="league-shots-count">—</strong><small class="kpi-note">toàn bộ sự kiện dứt điểm</small></article>
                <article class="panel kpi-card"><span>SÚT TRÚNG ĐÍCH</span><strong id="league-ontarget-count">—</strong><small class="kpi-note">bàn thắng hoặc thủ môn cản</small></article>
                <article class="panel kpi-card"><span>TỔNG BÀN THẮNG</span><strong id="league-goals-count">—</strong><small class="kpi-note">kết quả thực tế từ dữ liệu</small></article>
            </div>

            <div class="league-grid">
                <article class="panel league-matches-panel">
                    <div class="panel-header">
                        <div>
                            <p class="eyebrow">DANH SÁCH TRẬN ĐẤU</p>
                            <h2 id="league-matches-title">Các trận trong mùa giải</h2>
                            <p class="panel-caption inline-caption">Bấm vào trận để xem phân tích chi tiết</p>
                        </div>
                        <input id="league-match-search" class="league-search-input" type="search" placeholder="Tìm đội bóng..." aria-label="Tìm trận đấu theo tên đội">
                    </div>
                    <div class="match-cards" id="league-match-cards"></div>
                </article>

                <div class="league-side">
                    <article class="panel ranking-panel">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">CHÂN SÚT NỔI BẬT</p>
                                <h2>Top cầu thủ dứt điểm</h2>
                            </div>
                        </div>
                        <div class="ranking-table-wrap">
                            <table class="ranking-table" aria-label="Top cầu thủ">
                                <thead><tr><th>Cầu thủ</th><th>Đội</th><th>Sút</th><th>Bàn</th></tr></thead>
                                <tbody id="league-top-players"></tbody>
                            </table>
                        </div>
                    </article>

                    <article class="panel ranking-panel">
                        <div class="panel-header">
                            <div>
                                <p class="eyebrow">HIỆU SUẤT ĐỘI BÓNG</p>
                                <h2>Top đội tấn công</h2>
                            </div>
                        </div>
                        <div class="ranking-table-wrap">
                            <table class="ranking-table" aria-label="Top đội bóng">
                                <thead><tr><th>Đội bóng</th><th>Trận</th><th>Sút</th><th>Bàn</th></tr></thead>
                                <tbody id="league-top-teams"></tbody>
                            </table>
                        </div>
                    </article>
                </div>
            </div>
        </section>

        <footer class="app-footer">
            <div class="data-credit">
                <img src="/assets/statsbomb-logo.png" alt="StatsBomb" width="110" height="26">
                <span>Dữ liệu sự kiện từ StatsBomb Open Data.</span>
                <a href="https://github.com/hudl/open-data" target="_blank" rel="noreferrer">Nguồn dữ liệu ↗</a>
            </div>
            <p>Match Lens · Mô hình logistic học thuật do nhóm xây dựng.</p>
        </footer>
    </main>
    </div>
</div>
<script src="/assets/app.js" defer></script>
</body>
</html>
