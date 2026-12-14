<?php
declare(strict_types=1);
?>
<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#103c32">
    <meta name="description" content="Bản đồ cú sút StatsBomb với xác suất ghi bàn từ dịch vụ Python.">
    <title>Bản đồ cú sút | Match Lens</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/assets/app.css">
</head>
<body>
<div class="app-shell">
    <header class="topbar">
        <a class="brand" href="/" aria-label="Match Lens — trang chủ">
            <span class="brand-mark" aria-hidden="true">ML</span>
            <span class="brand-copy"><strong>Match Lens</strong><small>FOOTBALL DATA LAB</small></span>
        </a>
        <div class="topbar-right">
            <span class="live-dot" aria-hidden="true"></span>
            <span>DEMO · STATS BOMB OPEN DATA</span>
        </div>
    </header>

    <main class="page-content">
        <section class="hero" aria-labelledby="page-title">
            <div class="hero-copy">
                <p class="eyebrow">PHÂN TÍCH SỰ KIỆN TRẬN ĐẤU</p>
                <h1 id="page-title">Bản đồ cú sút</h1>
                <p class="hero-description">Khám phá vị trí dứt điểm, kết quả thực tế và xác suất ghi bàn cho từng cú sút.</p>
            </div>
            <div class="hero-stamp" aria-label="Dữ liệu mở StatsBomb">
                <span class="stamp-icon" aria-hidden="true">↗</span>
                <span><strong>StatsBomb</strong><small>OPEN DATA</small></span>
            </div>
        </section>

        <section class="filters panel" aria-label="Chọn trận và bộ lọc">
            <label class="filter-field">
                <span>Giải đấu</span>
                <select id="competition-select" aria-label="Chọn giải đấu" disabled>
                    <option>Đang tải...</option>
                </select>
            </label>
            <label class="filter-field">
                <span>Mùa giải</span>
                <select id="season-select" aria-label="Chọn mùa giải" disabled>
                    <option>—</option>
                </select>
            </label>
            <label class="filter-field match-filter">
                <span>Trận đấu</span>
                <select id="match-select" aria-label="Chọn trận đấu" disabled>
                    <option>—</option>
                </select>
            </label>
            <label class="filter-field compact-filter">
                <span>Đội</span>
                <select id="team-select" aria-label="Lọc theo đội" disabled>
                    <option value="">Cả hai đội</option>
                </select>
            </label>
            <label class="filter-field compact-filter">
                <span>Hiệp</span>
                <select id="period-select" aria-label="Lọc theo hiệp" disabled>
                    <option value="">Tất cả</option>
                    <option value="1">Hiệp 1</option>
                    <option value="2">Hiệp 2</option>
                    <option value="3">Hiệp phụ 1</option>
                    <option value="4">Hiệp phụ 2</option>
                    <option value="5">Loạt luân lưu</option>
                </select>
            </label>
            <button class="share-button" id="share-button" type="button" disabled>
                <span aria-hidden="true">↗</span> Chia sẻ
            </button>
        </section>

        <div class="notice" id="notice" role="status" aria-live="polite" hidden></div>

        <section class="match-overview" aria-label="Thông tin trận đấu">
            <div class="match-title-block">
                <p class="eyebrow" id="match-competition">CHỌN TRẬN ĐẤU</p>
                <h2 id="match-title">Đang tải dữ liệu</h2>
                <p class="match-subtitle" id="match-subtitle">Giải đấu · Mùa giải · Ngày thi đấu</p>
            </div>
            <div class="score-card" id="score-card" aria-label="Tỷ số">
                <span class="score-team" id="home-team">—</span>
                <strong class="scoreline" id="scoreline">— : —</strong>
                <span class="score-team" id="away-team">—</span>
            </div>
        </section>

        <section class="stat-grid" aria-label="Thống kê cú sút đang hiển thị">
            <article class="stat-card">
                <span class="stat-label">CÚ SÚT</span>
                <strong class="stat-value" id="shots-total">—</strong>
                <span class="stat-note">theo bộ lọc hiện tại</span>
            </article>
            <article class="stat-card">
                <span class="stat-label">TRÊN BẢN ĐỒ</span>
                <strong class="stat-value" id="shots-mapped">—</strong>
                <span class="stat-note">có tọa độ hợp lệ</span>
            </article>
            <article class="stat-card">
                <span class="stat-label">BÀN THẮNG</span>
                <strong class="stat-value" id="goals-total">—</strong>
                <span class="stat-note">kết quả từ dữ liệu gốc</span>
            </article>
            <article class="stat-card prediction-stat">
                <span class="stat-label">MÔ HÌNH PYTHON</span>
                <strong class="stat-value" id="predictions-total">—</strong>
                <span class="stat-note">cú sút có xác suất</span>
            </article>
        </section>

        <section class="workspace-grid" aria-label="Bản đồ và danh sách cú sút">
            <article class="panel pitch-panel" aria-labelledby="pitch-heading">
                <div class="panel-heading">
                    <div>
                        <p class="eyebrow">SHOT MAP</p>
                        <h2 id="pitch-heading">Vị trí dứt điểm</h2>
                    </div>
                    <div class="legend" aria-label="Chú giải bản đồ">
                        <span><i class="legend-dot home-dot" aria-hidden="true"></i><span id="home-legend">Đội nhà</span></span>
                        <span><i class="legend-dot away-dot" aria-hidden="true"></i><span id="away-legend">Đội khách</span></span>
                        <span><i class="legend-goal" aria-hidden="true"></i>Bàn thắng</span>
                    </div>
                </div>
                <div class="pitch-wrap">
                    <svg id="pitch" viewBox="0 0 120 80" role="group" aria-labelledby="pitch-heading pitch-description">
                        <desc id="pitch-description">Sân bóng với các cú sút có thể chọn bằng chuột hoặc bàn phím.</desc>
                        <rect class="pitch-grass" x="0" y="0" width="120" height="80" rx="2"></rect>
                        <g class="pitch-lines" aria-hidden="true">
                            <rect x="1.2" y="1.2" width="117.6" height="77.6" rx="1.2"></rect>
                            <line x1="60" y1="1.2" x2="60" y2="78.8"></line>
                            <circle cx="60" cy="40" r="9.15"></circle>
                            <circle class="center-spot" cx="60" cy="40" r="0.7"></circle>
                            <rect x="1.2" y="18" width="17.5" height="44"></rect>
                            <rect x="101.3" y="18" width="17.5" height="44"></rect>
                            <rect x="1.2" y="30" width="5.8" height="20"></rect>
                            <rect x="113" y="30" width="5.8" height="20"></rect>
                            <circle class="center-spot" cx="12" cy="40" r="0.7"></circle>
                            <circle class="center-spot" cx="108" cy="40" r="0.7"></circle>
                            <path d="M18.7 31.2 A9.15 9.15 0 0 1 18.7 48.8"></path>
                            <path d="M101.3 31.2 A9.15 9.15 0 0 0 101.3 48.8"></path>
                        </g>
                        <g id="shot-layer" aria-label="Các điểm cú sút"></g>
                    </svg>
                    <div class="pitch-empty" id="pitch-empty" hidden>
                        <span class="empty-icon" aria-hidden="true">⌖</span>
                        <strong>Chưa có điểm sút trên sân</strong>
                        <span>Các cú sút thiếu tọa độ vẫn nằm trong danh sách bên cạnh.</span>
                    </div>
                </div>
                <div class="pitch-footer">
                    <span id="pitch-summary">Mỗi điểm là một sự kiện sút</span>
                    <div class="service-controls">
                        <span id="prediction-status" class="service-status">Đang kết nối mô hình</span>
                        <button class="retry-button" id="retry-button" type="button" hidden>Thử lại</button>
                    </div>
                </div>
            </article>

            <aside class="side-column">
                <article class="panel detail-panel" aria-labelledby="detail-heading">
                    <div class="panel-heading detail-heading-row">
                        <div>
                            <p class="eyebrow">SHOT DETAIL</p>
                            <h2 id="detail-heading">Chi tiết cú sút</h2>
                        </div>
                        <span class="detail-minute" id="detail-minute">—</span>
                    </div>
                    <div class="detail-empty" id="detail-empty">
                        <span class="detail-empty-icon" aria-hidden="true">◎</span>
                        <p>Chọn một điểm trên sân hoặc một dòng trong danh sách để xem chi tiết.</p>
                    </div>
                    <div class="detail-content" id="detail-content" hidden>
                        <span class="team-pill" id="detail-team">—</span>
                        <h3 id="detail-player">—</h3>
                        <div class="probability-block">
                            <span class="probability-label">XÁC SUẤT GHI BÀN</span>
                            <strong id="detail-probability">—</strong>
                            <span class="probability-track"><i id="probability-fill"></i></span>
                        </div>
                        <dl class="detail-facts">
                            <div><dt>Kết quả thật</dt><dd id="detail-outcome">—</dd></div>
                            <div><dt>Bộ phận dứt điểm</dt><dd id="detail-body-part">—</dd></div>
                            <div><dt>Kỹ thuật</dt><dd id="detail-technique">—</dd></div>
                            <div><dt>Tọa độ</dt><dd id="detail-location">—</dd></div>
                        </dl>
                    </div>
                </article>

                <article class="panel shot-list-panel" aria-labelledby="shot-list-heading">
                    <div class="panel-heading list-heading-row">
                        <div>
                            <p class="eyebrow">EVENTS</p>
                            <h2 id="shot-list-heading">Danh sách cú sút</h2>
                        </div>
                        <span class="list-count" id="list-count">0</span>
                    </div>
                    <ul class="shot-list" id="shot-list" aria-label="Cú sút của trận đấu"></ul>
                    <div class="list-empty" id="list-empty" hidden>Trận này chưa có dữ liệu cú sút cho bộ lọc đã chọn.</div>
                </article>
            </aside>
        </section>

        <footer class="app-footer">
            <div class="data-credit">
                <img src="/assets/statsbomb-logo.png" alt="StatsBomb" width="142" height="34">
                <span>Dữ liệu sự kiện được cung cấp bởi StatsBomb Open Data.</span>
                <a href="https://github.com/hudl/open-data" target="_blank" rel="noreferrer">Nguồn dữ liệu <span aria-hidden="true">↗</span></a>
            </div>
            <p>Demo học thuật · Mô hình logistic do nhóm xây dựng, không phải mô hình StatsBomb.</p>
        </footer>
    </main>
</div>
<script src="/assets/app.js" defer></script>
</body>
</html>
