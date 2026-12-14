# Match Lens — bản đồ cú sút StatsBomb

Demo học thuật để xem cú sút trên sơ đồ sân, lọc theo đội/hiệp và so sánh kết quả thực tế với xác suất từ dịch vụ Python.

## Yêu cầu môi trường

- PHP 8.1 trở lên, có `PDO_SQLite`.
- Python 3.10 trở lên; dịch vụ dùng thư viện chuẩn, không cần `pip install`.
- SQLite đi kèm qua extension `PDO_SQLite`; file DB được tạo tại `storage/demo.sqlite`.
- Chrome, Edge hoặc Firefox hiện đại.

Bản demo đã được khởi chạy trên Windows với PHP 8.5.13 CLI (NTS x64, `PDO_SQLite`) và Python 3.14.6. Dịch vụ Python chỉ dùng thư viện chuẩn; không cần Composer hoặc cài gói Python.

## Cài và chạy trên Windows

Mở terminal thứ nhất để nhập dữ liệu mẫu:

```powershell
php .\scripts\import_statsbomb.php
```

Mở terminal thứ hai để chạy dịch vụ xác suất:

```powershell
python .\python-service\server.py
```

Mở terminal thứ ba để chạy PHP web server:

```powershell
php -S 127.0.0.1:8000 -t public
```

Mở `http://127.0.0.1:8000/?match_id=7546`. Để kiểm tra dịch vụ Python độc lập, mở `http://127.0.0.1:8001/health`.

### Dùng thêm dữ liệu từ kho gốc

Không cần clone toàn bộ dữ liệu để chạy demo. Nếu muốn nhập bản StatsBomb Open Data đầy đủ, tải kho vào đường dẫn bị Git bỏ qua rồi truyền thư mục `data` cho importer:

```powershell
git clone https://github.com/hudl/open-data.git .\data\full-open-data
php .\scripts\import_statsbomb.php .\data\full-open-data\data
```

Importer có thể chạy lại an toàn: các bản ghi được cập nhật theo `competition_id`, cặp `competition_id + season_id`, `match_id` và `event_id`, không tạo bản sao khi nhập cùng nguồn lần nữa.

### Huấn luyện mô hình

Một trận không đủ để giữ riêng trận đánh giá. Tải nhiều file sự kiện từ StatsBomb Open Data, sau đó chạy:

```powershell
python .\python-service\train_model.py .\data\full-open-data\data
```

Script yêu cầu ít nhất hai file trận, tạo `python-service/model.json` (đã được Git bỏ qua), rồi in số trận/tổng cú sút của mỗi tập, Brier score và các dải hiệu chỉnh. Chạy lại dịch vụ Python sau khi huấn luyện để nạp trọng số mới. `shot.outcome` chỉ là nhãn; `shot.statsbomb_xg` không được đọc làm đặc trưng.

## Người dùng và chức năng

- Người xem chọn giải đấu, mùa giải và trận đấu.
- Bản đồ SVG hiển thị mỗi cú sút có tọa độ hợp lệ; màu điểm phân biệt hai đội, viền vàng đánh dấu bàn thắng.
- Bộ lọc đội và hiệp cập nhật đồng thời bản đồ, danh sách và các bộ đếm.
- Chọn điểm hoặc dòng trong danh sách để xem cầu thủ, phút, bộ phận dứt điểm, kết quả và xác suất.
- Trận không có cú sút hoặc cú sút thiếu tọa độ có trạng thái riêng; dữ liệu lỗi vẫn được giữ trong danh sách.
- PHP vẫn trả trận và cú sút nếu Python không chạy; xác suất khi đó hiện là “Chưa có dự báo”.
- Đường dẫn chia sẻ giữ lại trận, đội, hiệp và cú sút đang chọn.

## Kiến trúc và luồng dữ liệu

```mermaid
flowchart LR
    S["StatsBomb Open Data JSON"] --> I["PHP importer"]
    I --> D[("SQLite")]
    B["Trình duyệt · PHP + JavaScript"] <-->|"JSON API"| P["PHP backend"]
    P <-->|"tọa độ và đặc trưng trước cú sút"| M["Python prediction service"]
    P <-->|"đọc giải, trận, cú sút"| D
```

Kho StatsBomb cung cấp `competitions.json`, các file trận theo giải đấu/mùa và file sự kiện theo mã trận. Importer đọc cấu trúc đó, lưu giải/mùa/trận/cú sút vào SQLite, kiểm tra tọa độ trong phạm vi 120 × 80 và bỏ qua trường `shot.statsbomb_xg`. PHP gửi riêng `event_id`, tọa độ, bộ phận dứt điểm, kỹ thuật và loại cú sút sang Python; không gửi kết quả thật hay xG có sẵn.

Nếu chưa có `python-service/model.json`, Python dùng logistic baseline minh bạch dựa trên khoảng cách, góc sút và điều chỉnh theo bộ phận/kỹ thuật. Khi có nhiều file trận, script huấn luyện bên dưới chia train/validation theo trận, lưu trọng số logistic và báo Brier score cùng tỷ lệ bàn thắng thực tế theo các dải xác suất. Đây là baseline cho bài tập; cần xem các chỉ số và giới hạn dữ liệu trước khi coi mô hình đã hiệu chỉnh tốt.

## Dữ liệu mẫu

Repo chỉ chứa một lát cắt nhỏ để chạy demo: FIFA World Cup 2018, Pháp–Peru (`match_id=7546`). Trận này có cú sút ở phút 32 của Kylian Mbappé Lottin; dữ liệu gốc ghi kết quả **Saved**. File sự kiện mẫu giữ nguyên JSON từ nguồn; importer không lấy `statsbomb_xg` làm đầu vào cho mô hình. Xem [ghi chú dữ liệu mẫu](data/sample/README.md).

Nguồn dữ liệu: [StatsBomb Open Data](https://github.com/hudl/open-data). README của StatsBomb yêu cầu ghi rõ nguồn StatsBomb và sử dụng logo StatsBomb khi chia sẻ hoặc công bố phân tích dựa trên dữ liệu; demo hiển thị logo đi kèm kho dữ liệu. Vui lòng đọc [điều khoản dữ liệu của StatsBomb](https://github.com/hudl/open-data/blob/master/LICENSE.pdf).

## API nội bộ

- `GET /api.php?action=competitions` — giải đấu và mùa.
- `GET /api.php?action=match&match_id=7546` — tra trận để mở đúng ngữ cảnh trong link chia sẻ.
- `GET /api.php?action=matches&competition_id=43&season_id=3` — trận theo giải/mùa.
- `GET /api.php?action=shots&match_id=7546&team=France&period=1` — cú sút theo trận và bộ lọc.
- `GET http://127.0.0.1:8001/health` — trạng thái dịch vụ Python.
- `POST http://127.0.0.1:8001/predict` — xác suất theo `event_id`.

## Trạng thái bản demo

Demo đã chạy end-to-end trên môi trường Windows cục bộ: importer nạp một trận mẫu với 24 cú sút, PHP phục vụ giao diện và API, Python trả xác suất cho cả 24 cú sút bằng `baseline-logistic-v1`. Mô hình hiện vẫn là baseline; cần nhập thêm nhiều trận, huấn luyện và xem Brier score/các dải hiệu chỉnh trước khi trình bày xác suất như kết quả đã được hiệu chỉnh. Kiểm thử tự động và rà soát UI/UX đầy đủ vẫn cần được hoàn thiện trước buổi bảo vệ.
