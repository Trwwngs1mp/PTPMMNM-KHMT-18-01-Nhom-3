# Match Lens

Ứng dụng phân tích bóng đá dùng danh mục và sự kiện dứt điểm từ [StatsBomb Open Data của Hudl](https://github.com/hudl/open-data). Giao diện cho phép khám phá dữ liệu theo năm, giải và mùa, mở từng trận để xem bản đồ cú sút, dòng thời gian và thống kê hai đội.

## Dữ liệu hiện có

Lần đồng bộ trong workspace này dùng revision [`4b73468fc5b0f1950f9f66fada70ad3a4f9327cb`](https://github.com/hudl/open-data/tree/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/data):

- 3.961 trận, 24 giải đấu, 80 cặp giải/mùa.
- 101.227 cú sút; các trận có ngày từ 24/06/1958 đến 27/07/2025.
- Mỗi trận trong danh mục trên đã được nhập tệp sự kiện. Dữ liệu xG của StatsBomb được lưu cùng cú sút khi nguồn cung cấp.

Số trận mỗi năm và mỗi giải phụ thuộc vào phạm vi StatsBomb công bố. Ứng dụng nhập tất cả trận có trong danh mục nguồn, hiển thị số lượng theo năm và giải, và cho phép lọc theo ngày thi đấu. Có mùa chỉ có một phần số trận thực tế. Khi đồng bộ revision mới, số lượng có thể thay đổi.

Tệp SQLite `storage/match-lens.sqlite` là dữ liệu cục bộ và được Git bỏ qua. Trên máy mới, lệnh khởi động sẽ tải và nhập dữ liệu vào SQLite. Các tệp JSON sự kiện được xử lý lần lượt trong bộ nhớ, nên không cần lưu toàn bộ kho JSON trên đĩa.

## Chạy nhanh

Yêu cầu:

- PHP 8.1 trở lên, PHP CLI và extension `PDO_SQLite` dùng SQLite 3.25 trở lên.
- Python 3.10 trở lên. Các script dùng thư viện chuẩn.
- Kết nối Internet tới GitHub khi đồng bộ dữ liệu.

Từ thư mục gốc dự án, trên Windows:

```powershell
py -3 scripts/start.py
```

Trên Linux hoặc macOS:

```bash
python3 scripts/start.py
```

Mở [http://127.0.0.1:8000](http://127.0.0.1:8000). Lần đầu, trình khởi động sẽ đồng bộ toàn bộ danh mục; quá trình có thể mất vài phút tùy kết nối. Nếu bị gián đoạn, chạy lại cùng lệnh để tiếp tục. Dừng ứng dụng bằng `Ctrl+C`.

Nếu máy Windows không có lệnh `py`, dùng `python scripts/start.py`. Nếu PHP chưa bật SQLite, xem cấu hình CLI bằng `php --ini` và bật `extension=pdo_sqlite` trong `php.ini` tương ứng.

### Tùy chọn khởi động

```powershell
py -3 scripts/start.py --port 8080 --model-port 8081
py -3 scripts/start.py --no-model
py -3 scripts/start.py --no-sync
```

`--no-model` không khởi động dịch vụ ước tính Match Lens. Bản đồ, kết quả và xG StatsBomb vẫn dùng được. `--no-sync` dùng cơ sở dữ liệu hiện có. PHP phục vụ trên `127.0.0.1`; dừng tiến trình bằng `Ctrl+C`.

## Đồng bộ dữ liệu

Để lấy revision mới nhất trên nhánh `master`:

```powershell
py -3 scripts/sync_statsbomb.py
```

Để dùng chính xác revision đã nêu ở trên:

```powershell
py -3 scripts/sync_statsbomb.py --ref 4b73468fc5b0f1950f9f66fada70ad3a4f9327cb
```

Trên Linux hoặc macOS, thay `py -3` bằng `python3`. Có thể điều chỉnh số lượt tải song song bằng `--workers 6` (mặc định 12, tối đa 24). Nếu GitHub gián đoạn, chạy lại lệnh với cùng revision. Trình đồng bộ ghi theo từng nhóm trận và dùng mã nội dung của Git để bỏ qua tệp sự kiện không đổi. Khi đồng bộ hoàn tất, nó loại các trận do trình đồng bộ quản lý đã không còn trong revision mới.

Mặc định dữ liệu được ghi vào `storage/match-lens.sqlite`. Dùng biến môi trường `MATCH_LENS_DB` với đường dẫn tuyệt đối để cả PHP và Python dùng một tệp khác. Script đồng bộ cũng nhận `--database <đường-dẫn>`.

Nếu đã có bản sao thư mục `data` theo cấu trúc StatsBomb, có thể nhập từ bản sao đó:

```powershell
php scripts/import_statsbomb.php D:\duong-dan\open-data\data
```

Lệnh này nhập các tệp cục bộ và không ghi revision đồng bộ GitHub. Dùng `scripts/start.py --no-sync` để khởi động với bản nhập cục bộ. Dùng trình đồng bộ để có thông tin revision và khả năng tiếp tục theo mã nội dung.

## Cách sử dụng

- **Danh mục:** xem số trận theo năm và giải, tìm theo tên đội hoặc giải và mở một trận từ kết quả có phân trang. Mặc định danh sách xen kẽ mỗi nhóm năm và giải; có thể chuyển sang xen kẽ theo năm, theo giải hoặc xếp theo ngày mới nhất. Mỗi lượt lấy một trận từ từng nhóm còn dữ liệu, cho đến khi hết trận.
- **Tổng quan giải đấu:** xem các trận, tổng cú sút, bàn thắng, cú sút trúng đích và bảng cầu thủ, đội bóng theo mùa hoặc năm đã chọn.
- **Phân tích trận đấu:** lọc theo đội, hiệp, kết quả và cầu thủ; chọn cú sút trên sân, dòng thời gian hoặc danh sách để xem chi tiết. Có thể xuất CSV, PNG và chia sẻ đường dẫn trận.
- Các biểu đồ xG dùng giá trị `statsbomb_xg` của nguồn khi có. Ước tính riêng của Match Lens hiển thị trong chi tiết cú sút nếu dịch vụ Python đang chạy.

Tọa độ theo sân StatsBomb 120 × 80. Cú sút thiếu tọa độ hoặc ngoài sân vẫn có trong danh sách. Thống kê trận và giải mặc định không tính loạt luân lưu; chọn mục **Loạt luân lưu** trong bộ lọc hiệp để xem các cú sút đó riêng. Tổng 101.227 cú sút đã nhập ở trên gồm cả sự kiện luân lưu.

## Mô hình Match Lens

Dịch vụ Python dùng hồi quy logistic từ tọa độ, góc, khoảng cách, bộ phận và kỹ thuật dứt điểm. Mô hình được huấn luyện bằng nhãn bàn thắng của dữ liệu đã nhập, chia tập theo trận và bỏ loạt luân lưu. Tệp `python-service/model.json` ghi hệ số, revision nguồn và kết quả trên tập kiểm định. Mô hình này độc lập với xG do StatsBomb cung cấp.

Sau khi cập nhật dữ liệu, có thể huấn luyện lại:

```powershell
py -3 python-service/train_model.py --database storage/match-lens.sqlite
```

Khởi động lại ứng dụng để dịch vụ nạp mô hình mới. Có thể chạy riêng các tiến trình:

```powershell
py -3 python-service/server.py
```

```powershell
php -S 127.0.0.1:8000 -t public
```

PHP gọi dịch vụ ở `http://127.0.0.1:8001` khi cần ước tính Match Lens. Nếu đổi địa chỉ, đặt `PYTHON_SERVICE_URL` cho tiến trình PHP. Để PHP gọi qua HTTP, `allow_url_fopen` cần bật.

## Cấu trúc

```text
├── public/                  Giao diện, tài nguyên và API PHP
├── src/                     Lớp đọc SQLite, nhập JSON cục bộ, khởi tạo DB
├── database/schema.sql      Lược đồ SQLite
├── scripts/sync_statsbomb.py Đồng bộ danh mục và sự kiện từ GitHub
├── scripts/start.py         Khởi động ứng dụng
├── scripts/import_statsbomb.php  Nhập bản sao JSON cục bộ
├── python-service/          Dịch vụ ước tính và script huấn luyện
└── storage/                 SQLite cục bộ
```

API được phục vụ qua `public/api.php`:

| Tham số `action` | Nội dung |
| --- | --- |
| `competitions` | Giải, mùa, số trận theo năm và thông tin revision |
| `matches` | Trận của `competition_id`, `season_id`; nhận thêm `year` |
| `search_matches` | Tìm theo `q`, `year`, `page`; trả 30 trận mỗi trang. `sort` nhận `balanced`, `year`, `competition` hoặc `recent` |
| `match` | Thông tin trận theo `match_id` |
| `shots` | Cú sút theo `match_id`, lọc tùy chọn bằng `team` và `period` |
| `competition_stats` | Thống kê theo `competition_id`, `season_id` và `year` tùy chọn |

Dịch vụ Python có `GET /health` và `POST /predict`. Dịch vụ chỉ nhận đặc trưng trước cú sút; kết quả thật và xG của StatsBomb không được dùng làm đầu vào dự đoán.

## Nguồn và điều khoản

Dữ liệu: [StatsBomb Open Data](https://github.com/hudl/open-data). Giao diện ghi nguồn và hiển thị logo StatsBomb. Đọc [điều khoản dữ liệu](https://github.com/hudl/open-data/blob/master/LICENSE.pdf) trước khi công bố, phân phối hoặc sử dụng trong sản phẩm thương mại. Dự án không kèm kho JSON nguồn hay tệp SQLite trong Git.
