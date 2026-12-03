# ⛷️🏂 SnowCraft Academy

Ứng dụng web mô phỏng 3D và hướng dẫn trượt tuyết **Ski (Ván đôi)** & **Snowboard (Ván đơn)** từ **Cơ bản đến Nâng cao**, trực quan hóa mối liên hệ giữa **tư thế cơ thể**, **cách dùng cạnh ván**, và **quỹ đạo đường trượt thực tế trên dốc**.

## Tính năng nổi bật

- **Mô hình cơ thể 3D tương tác 360°** (`src/render/rider3d.js`):
  - Khớp chuyển động đầy đủ: cổ chân, ống đồng, đầu gối, hông, thân trên, vai, tay (kèm gậy ski hoặc tư thế thăng bằng snowboard) và góc nghiêng cạnh ván.
  - Hiển thị **Vector Trọng tâm (CoM)**, **Lực cắt cạnh**, **Màu cạnh đang ăn tuyết** và hiệu ứng tuyết bắn.
  - Kéo chuột để xoay góc nhìn tự do hoặc chuyển nhanh các góc nhìn *3/4, Sau, Trước, Bên hông*.
- **Bản đồ Đường trượt thực tế (Trajectory Map)** (`src/render/slopeMap.js`):
  - Phân biệt rõ đường **Carving** (vệt xanh mảnh sắc nét) và **Skidding / Phanh hãm** (vệt cam rộng).
  - Hiển thị song song **hướng mũi ván** và **hướng trượt thực tế** để hiểu góc trượt ngang (drift).
- **Lộ trình học từ Cơ bản → Trung cấp → Nâng cao** (`src/data/curriculum.js`):
  - **Ski**: Tư thế chuẩn & Phanh chữ V (Snowplow) → Rẽ chữ V → Rẽ song song (Parallel Turn) → Carving & Gập hông (Angulation) → Rẽ ngắn dốc đứng (Short Turns).
  - **Snowboard**: Tư thế & Lá rơi (Heelside Falling Leaf) → Rẽ chữ C (C-Turn) → Rẽ chữ S liên hoàn (Linked S-Turns) → Deep Carving (hỗ trợ cả **Regular** và **Goofy**).
  - Nút **"⚠️ Thử lỗi sai này trên mô hình"** cho từng bài học để thấy ngay hậu quả (ví dụ: *Ngả sau Backseat*, *Bắt cạnh Catching Edge*, *Dồn sai chân trong*).
- **Phòng thí nghiệm tư thế cơ thể (Sandbox Mode)** (`src/engine/physics.js`):
  - Tự điều chỉnh Nghiêng cạnh ván, Trọng tâm Trước/Sau, Dồn lực Trái/Phải, Gập hông, Độ chùng gối, Xoay vai, Góc chữ V và Độ dốc (12° / 22° / 34°) với phân tích huấn luyện viên thời gian thực bằng tiếng Việt.

## Cách chạy ứng dụng

Ứng dụng được viết bằng HTML5 / CSS3 / ES Modules thuần (không cần `npm install` hay build tool):

```bash
cd snow-craft-academy
python3 -m http.server 8080
```

Sau đó mở trình duyệt tại `http://localhost:8080`.

## Cấu trúc thư mục

```text
snow-craft-academy/
├── index.html              # Giao diện chính
├── styles/
│   └── main.css            # Hệ thống giao diện Responsive
└── src/
    ├── main.js             # Điều phối vòng lặp mô phỏng & UI
    ├── engine/
    │   └── physics.js      # Mô hình vật lý & cơ sinh học trượt tuyết
    ├── render/
    │   ├── rider3d.js      # Bộ dựng mô hình người 3D & ván trượt
    │   └── slopeMap.js     # Bộ dựng bản đồ đường trượt từ trên xuống
    └── data/
        └── curriculum.js   # Giáo trình Ski & Snowboard cơ bản → nâng cao
```
