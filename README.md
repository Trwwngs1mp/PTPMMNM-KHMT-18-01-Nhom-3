# Match Lens — bản đồ cú sút StatsBomb

Match Lens là ứng dụng demo học thuật để khám phá các cú sút trong một trận bóng đá. Ứng dụng hiển thị vị trí sút trên sơ đồ sân, cho phép lọc theo đội và hiệp, đồng thời gọi dịch vụ Python để ước tính xác suất ghi bàn.

## Tính năng

- Chọn giải đấu, mùa giải và trận đấu từ dữ liệu đã nhập vào SQLite.
- Xem các cú sút trên sơ đồ sân SVG; màu điểm phân biệt hai đội và viền vàng đánh dấu bàn thắng.
- Lọc cú sút theo đội hoặc hiệp. Bản đồ, danh sách và bộ đếm được cập nhật cùng nhau.
- Chọn một điểm hoặc một dòng trong danh sách để xem cầu thủ, thời điểm, kết quả thật, bộ phận dứt điểm, kỹ thuật và xác suất dự đoán.
- Giữ các cú sút thiếu tọa độ trong danh sách để người xem vẫn tra cứu được sự kiện.
- Tạo đường dẫn chia sẻ có thể giữ lại trận đấu, bộ lọc và cú sút đang chọn.
- Tiếp tục xem dữ liệu trận đấu khi dịch vụ dự đoán Python tạm ngừng; khi đó xác suất sẽ không hiển thị.

## Yêu cầu

- PHP **8.1 trở lên**, chạy được PHP CLI và có driver `PDO_SQLite`.
- Python **3.10 trở lên**. Dịch vụ dự đoán và script huấn luyện chỉ dùng thư viện chuẩn của Python.
- Trình duyệt hiện đại như Chrome, Edge hoặc Firefox.
- Git để clone dự án và tải thêm toàn bộ StatsBomb Open Data. Nếu không cài Git, có thể tải repo dưới dạng ZIP từ [GitHub](https://github.com/Trwwngs1mp/PTPMMNM-KHMT-18-01-Nhom-3) rồi giải nén.

Không cần Composer, `pip`, Node.js hoặc cài một máy chủ SQLite riêng. PHP tự tạo schema và file cơ sở dữ liệu tại `storage/demo.sqlite` khi chạy importer hoặc mở API lần đầu. Để PHP gọi dịch vụ Python qua HTTP, cấu hình PHP cần bật `allow_url_fopen`.

## Lấy mã nguồn

Cài Git, mở PowerShell hoặc terminal, rồi clone repo và chuyển vào thư mục dự án:

```powershell
git clone https://github.com/Trwwngs1mp/PTPMMNM-KHMT-18-01-Nhom-3.git
Set-Location .\PTPMMNM-KHMT-18-01-Nhom-3
```

Nếu đã clone repo hoặc tải và giải nén ZIP, chỉ cần mở terminal tại thư mục có `README.md`, `public`, `src` và `python-service`, rồi tiếp tục các bước cài đặt bên dưới.

## Cài đặt và chạy trên Windows

Các lệnh dưới đây chạy trong PowerShell. Trước tiên, mở terminal tại thư mục gốc dự án — thư mục có `README.md`, `public`, `src` và `python-service`.

### 1. Cài và kiểm tra PHP, Python

Cài PHP CLI từ [trang tải PHP](https://www.php.net/downloads.php) hoặc theo [hướng dẫn cài PHP trên Windows](https://www.php.net/manual/en/install.windows.php). Nếu máy đã có XAMPP, Laragon hoặc một bản PHP khác, vẫn có thể dùng PHP CLI đi kèm; lệnh `php` phải trỏ đến đúng bản muốn chạy.

Cài Python từ [python.org/downloads](https://www.python.org/downloads/). Trong PowerShell, Windows thường có lệnh `py`; nếu máy không có Python Launcher, dùng lệnh `python` thay cho `py -3` ở các bước dưới.

Kiểm tra phiên bản và driver SQLite:

```powershell
php -v
php --ri pdo_sqlite
php -r "print_r(PDO::getAvailableDrivers());"
php -r "echo 'allow_url_fopen=' . ini_get('allow_url_fopen') . PHP_EOL;"
py -3 --version
```

Trong danh sách driver PDO cần có `sqlite`; `allow_url_fopen` cần là `1` hoặc `On`. Nếu lệnh `php --ri pdo_sqlite` báo không tìm thấy extension, xem file cấu hình đang được PHP CLI sử dụng bằng `php --ini`, bật `extension=pdo_sqlite` trong `php.ini` đó rồi mở terminal mới và kiểm tra lại. Tham khảo [tài liệu PDO_SQLITE](https://www.php.net/manual/en/ref.pdo-sqlite.php).

### 2. Nhập dữ liệu mẫu

Từ thư mục gốc dự án, chạy:

```powershell
php .\scripts\import_statsbomb.php
```

Nếu không truyền tham số, importer đọc dữ liệu trong `data/sample`. Lần chạy đầu tiên tự tạo thư mục `storage`, file `storage/demo.sqlite` và các bảng cần thiết, sau đó nhập giải đấu, mùa giải, trận đấu và sự kiện sút. Kết quả cuối lệnh cho biết số bản ghi đã nhập và số cú sút có tọa độ hợp lệ.

Importer có thể chạy lại sau khi cập nhật dữ liệu. Các bản ghi được ghi theo ID nguồn và cập nhật khi trùng ID, nên chạy lại cùng một bộ dữ liệu không tạo bản sao.

### 3. Khởi động dịch vụ dự đoán Python

Mở **PowerShell thứ nhất** tại thư mục gốc dự án và chạy:

```powershell
py -3 .\python-service\server.py
```

Mặc định dịch vụ lắng nghe tại `http://127.0.0.1:8001`. Giữ terminal này mở. Có thể kiểm tra trạng thái tại [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health); phản hồi JSON có trạng thái và tên mô hình đang dùng.

### 4. Khởi động web server PHP

Mở **PowerShell thứ hai** tại thư mục gốc dự án và chạy:

```powershell
php -S 127.0.0.1:8000 -t public
```

Giữ terminal này mở. PHP server phục vụ giao diện và API trên cổng `8000`; nó gọi dịch vụ Python tại cổng `8001` để lấy xác suất.

### 5. Mở ứng dụng

Truy cập [http://127.0.0.1:8000/?match_id=7546](http://127.0.0.1:8000/?match_id=7546). Đây là trận Pháp–Peru tại World Cup 2018 có sẵn trong dữ liệu mẫu.

Để kiểm tra nhanh cả hai dịch vụ, có thể chạy trong PowerShell thứ ba:

```powershell
Invoke-RestMethod http://127.0.0.1:8001/health
Invoke-RestMethod 'http://127.0.0.1:8000/api.php?action=competitions'
```

Nhấn `Ctrl+C` trong từng terminal để dừng dịch vụ.

### Chạy trên Linux hoặc macOS

Cài PHP 8.1 trở lên kèm `PDO_SQLite` và Python 3.10 trở lên bằng trình quản lý gói hoặc bộ cài phù hợp với hệ điều hành. Xác nhận các yêu cầu bằng `php -v`, `php -m` và `python3 --version`; trong kết quả `php -m` cần có `PDO` và `pdo_sqlite`.

Từ thư mục gốc dự án, nhập dữ liệu:

```bash
php scripts/import_statsbomb.php
```

Mở một terminal chạy dịch vụ Python:

```bash
python3 python-service/server.py
```

Mở terminal khác chạy web server PHP:

```bash
php -S 127.0.0.1:8000 -t public
```

Sau đó truy cập [http://127.0.0.1:8000/?match_id=7546](http://127.0.0.1:8000/?match_id=7546).

## Tải và nhập thêm dữ liệu StatsBomb

Dữ liệu mẫu trong repo đủ để chạy ứng dụng mà không cần tải thêm gì. Nếu muốn nhập nhiều giải đấu hoặc trận đấu, clone kho [StatsBomb Open Data](https://github.com/hudl/open-data) vào thư mục bị Git bỏ qua rồi truyền thư mục `data` cho importer:

```powershell
git clone https://github.com/hudl/open-data.git .\data\full-open-data
php .\scripts\import_statsbomb.php .\data\full-open-data\data
```

Trên Linux hoặc macOS, dùng dấu `/` trong đường dẫn:

```bash
git clone https://github.com/hudl/open-data.git data/full-open-data
php scripts/import_statsbomb.php data/full-open-data/data
```

Thư mục được truyền cho importer phải có `competitions.json` ở ngay bên trong, cùng các thư mục `matches/` và `events/`. Importer lấy thông tin trận từ các file `matches/<competition_id>/<season_id>.json`, rồi ghép sự kiện trong `events/<match_id>.json` theo mã trận đã nhập.

## Huấn luyện mô hình tùy chọn

Ứng dụng chạy được mà không cần huấn luyện. Nếu chưa có `python-service/model.json`, dịch vụ dùng mô hình logistic baseline với trọng số mặc định. Để huấn luyện từ dữ liệu đã tải, cần ít nhất hai file trận có cú sút hợp lệ:

```powershell
py -3 .\python-service\train_model.py .\data\full-open-data\data
```

Script chia tập huấn luyện và kiểm định theo trận (seed `42`), ghi trọng số vào `python-service/model.json`, rồi in số trận, số cú sút, Brier score và các dải hiệu chỉnh cho từng tập. Sau khi huấn luyện, khởi động lại dịch vụ Python để dịch vụ nạp mô hình mới.

Mô hình chỉ dùng tọa độ, bộ phận dứt điểm và kỹ thuật trước cú sút. `shot.outcome` được dùng làm nhãn khi huấn luyện; `shot.statsbomb_xg` không được dùng làm đặc trưng hay gửi cho dịch vụ dự đoán.

## Cấu trúc dự án

```text
├── data/sample/                 Dữ liệu StatsBomb mẫu
├── database/schema.sql          Lược đồ SQLite
├── public/                      Giao diện và PHP API
├── python-service/              Dịch vụ dự đoán và script huấn luyện
├── scripts/import_statsbomb.php Import JSON vào SQLite
├── src/                         Bootstrap, importer và repository PHP
└── storage/                     SQLite được tạo khi chạy ứng dụng
```

## Luồng dữ liệu

```mermaid
flowchart LR
    S["StatsBomb Open Data JSON"] --> I["PHP importer"]
    I --> D[("SQLite")]
    B["Trình duyệt · PHP + JavaScript"] <-->|"JSON API"| P["PHP backend"]
    P <-->|"tọa độ và đặc trưng trước cú sút"| M["Python prediction service"]
    P <-->|"đọc giải, trận, cú sút"| D
```

Importer lưu giải đấu, mùa, trận và sự kiện sút trong SQLite. Tọa độ được kiểm tra theo phạm vi sân StatsBomb `120 × 80`; cú sút thiếu tọa độ hoặc nằm ngoài sân vẫn được lưu để hiển thị trong danh sách. Khi gọi dịch vụ Python, PHP chỉ gửi các cú sút có tọa độ hợp lệ cùng `event_id`, tọa độ, bộ phận dứt điểm, kỹ thuật và loại cú sút. Kết quả thật và xG có sẵn không được gửi.

## API

Các endpoint PHP được phục vụ dưới `/api.php`:

| Phương thức và đường dẫn | Nội dung |
| --- | --- |
| `GET /api.php?action=competitions` | Danh sách giải đấu và mùa giải đã nhập |
| `GET /api.php?action=match&match_id=7546` | Thông tin một trận đấu |
| `GET /api.php?action=matches&competition_id=43&season_id=3` | Các trận của một giải và mùa |
| `GET /api.php?action=shots&match_id=7546&team=France&period=1` | Cú sút của trận; `team` và `period` là bộ lọc tùy chọn |

Dịch vụ Python có `GET http://127.0.0.1:8001/health` để xem trạng thái và `POST http://127.0.0.1:8001/predict` để nhận xác suất. Nếu đổi địa chỉ hoặc cổng Python, đặt `PYTHON_SERVICE_URL` trong môi trường của tiến trình PHP, ví dụ `http://127.0.0.1:8002` (không thêm `/predict` vào giá trị này). Python hỗ trợ cấu hình địa chỉ lắng nghe qua `PREDICTION_HOST` và `PREDICTION_PORT`.

## Khắc phục sự cố

- **`php` hoặc `py` không được nhận diện:** cài PHP/Python hoặc thêm thư mục cài đặt vào `PATH`, mở terminal mới rồi kiểm tra lại bằng lệnh phiên bản. Nếu không có `py`, thử `python` trên Windows hoặc `python3` trên Linux/macOS.
- **`could not find driver` hoặc thiếu `sqlite` trong PDO:** bật/cài `PDO_SQLite` cho đúng bản PHP CLI. `php --ini` cho biết file cấu hình PHP đang đọc.
- **Importer báo thiếu `competitions.json`:** truyền đường dẫn đến thư mục `data` có `competitions.json` ngay trong đó, không truyền thư mục cha của nó.
- **Giao diện chạy nhưng không có xác suất:** xác nhận dịch vụ Python đang chạy và `/health` truy cập được. PHP mặc định gọi `http://127.0.0.1:8001`; kiểm tra `PYTHON_SERVICE_URL` nếu bạn đổi cổng. Dữ liệu trận và kết quả thật vẫn hiển thị khi Python không hoạt động.
- **PHP không gọi được Python dù `/health` mở được trong trình duyệt:** kiểm tra `allow_url_fopen` của PHP CLI bằng `php -r "echo ini_get('allow_url_fopen') ? 'On' : 'Off';"`; bật tùy chọn này trong `php.ini` đang dùng nếu cần.
- **Cổng 8000 hoặc 8001 đang được sử dụng:** chọn cổng khác. Nếu đổi cổng Python, đồng thời cập nhật `PYTHON_SERVICE_URL` cho tiến trình PHP.

## Dữ liệu mẫu, nguồn và giới hạn

Repo chứa một lát cắt StatsBomb Open Data: World Cup 2018, Pháp–Peru (`match_id=7546`). Trận mẫu có 24 cú sút; sự kiện ở phút 32 của Kylian Mbappé Lottin được ghi nhận với kết quả **Saved**. Xem thêm [ghi chú dữ liệu mẫu](data/sample/README.md).

Nguồn dữ liệu: [StatsBomb Open Data](https://github.com/hudl/open-data). StatsBomb yêu cầu ghi rõ nguồn và sử dụng logo StatsBomb khi chia sẻ hoặc công bố phân tích dựa trên dữ liệu; repo có logo tại `public/assets/statsbomb-logo.png`. Vui lòng đọc [điều khoản dữ liệu của StatsBomb](https://github.com/hudl/open-data/blob/master/LICENSE.pdf).

Xác suất là đầu ra của baseline phục vụ bài tập và minh họa kỹ thuật. Một trận mẫu không đủ để đánh giá hoặc hiệu chỉnh mô hình; khi huấn luyện, hãy xem chỉ số kiểm định và giới hạn dữ liệu trước khi diễn giải xác suất như một ước lượng đáng tin cậy.
