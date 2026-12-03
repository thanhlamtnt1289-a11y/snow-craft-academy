# ⛰️ ALPINE LAB 3D — Ski & Snowboard 3D Academy

Nền tảng web học tập, mô phỏng cơ sinh học 3D và phân tích kỹ thuật **Ski (Ván đôi)** & **Snowboard (Ván đơn)** từ **Beginner → Intermediate → Advanced → Expert**.

> **Link trải nghiệm trực tuyến (GitHub Pages):** https://thanhlamtnt1289-a11y.github.io/snow-craft-academy/

## Tính năng chính

1. **Hệ thống Người trượt 3D & Camera đa góc** (`src/render/rider3d.js`)
   - Khớp cơ thể độc lập (cổ chân, gối, hông, cột sống, vai, tay, gậy Ski, Snowboard Regular/Goofy).
   - **7 góc camera**: Orbit 360° (3/4), Sau, Trước, Bên hông, Từ trên xuống (Top), Sát giày (Boot-Level) và Drone View.
   - **3 lớp hiển thị**: Alpine Suit, **Skeleton Layer** (khung xương & khớp), **Physics Vectors** (Trọng tâm CoM & lực cạnh) và **Ghost Rider** (so sánh song song tư thế chuẩn màu xanh với tư thế sai).

2. **Mô phỏng Vật lý & 5 Bề mặt tuyết** (`src/engine/physics.js`, `src/engine/terrainEngine.js`)
   - 5 mặt tuyết tác động trực tiếp đến độ bám, ma sát và lực cản: *Groomed Snow, Powder, Hardpack, Ice, Wet Snow*.
   - Phân tích theo thời gian thực: *Edge Angle, Drift Angle, Turn Radius, Edge Grip, Carving %, Skid %, G-Force* và nhận diện **5 pha vòng cua** (*Transition, Initiation, Edge Engagement, Apex, Completion*).

3. **Training Replay & Slow Motion** (`src/engine/replayEngine.js`)
   - Thanh tua timeline kéo trực tiếp, dừng/phát, tiến/lùi từng khung hình (`-1f / +1f`) và Slow Motion (`0.25x / 0.5x / 1x`) đồng bộ giữa Rider 3D, Trajectory Map và AI Coach.

4. **Mistake Simulator (9 Lỗi kinh điển)** (`src/engine/mistakeSimulator.js`)
   - Mô phỏng trực tiếp: *Backseat, Leaning Inside, Excessive Rotation, A-Frame, Stiff Legs, Edge Catch, Wrong Weight Distribution, Flat Ski, Counter Rotation* kèm Ghost Rider đối chiếu.

5. **AI Ski Coach 3 Chế độ** (`src/engine/coachAI.js`)
   - **Learning Mode** (người mới), **Technical Mode** (thông số chuyên môn), **Instructor Mode** (cue chỉnh sửa & bài tập drill).

6. **Giáo trình 4 Cấp độ & Progress Tracker** (`src/data/curriculum.js`, `src/engine/progressTracker.js`)
   - Giáo trình chuẩn **Beginner → Intermediate → Advanced → Expert** cho cả Ski và Snowboard, lưu tiến độ hoàn thành bằng `localStorage`.

7. **Equipment Lab & Safety Academy** (`src/render/equipment3d.js`, `src/data/equipmentDatabase.js`, `src/data/safetyContent.js`)
   - Mô hình Ski/Snowboard 3D xoay 360° với **Exploded View** tách lớp (*Base, Steel Edges, Wood Core, Topsheet, Bindings*).
   - Công cụ **Equipment Matching Calculator** gợi ý thông số theo chiều cao, cân nặng, cỡ giày, trình độ và địa hình.
   - **Safety Academy**: Quy tắc an toàn FIS, checklist thiết bị, kỹ thuật ngã an toàn và khuyến cáo giới hạn mô phỏng.

## Chạy cục bộ & Kiểm thử (Unit Tests)

```bash
# Chạy web server cục bộ (không cần npm/build)
python3 -m http.server 8080

# Chạy Unit Test vật lý bằng macOS JavaScriptCore
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -m tests/physics.test.mjs
```

> **Lưu ý an toàn:** Các thông số tốc độ, lực G và độ bám cạnh là ước lượng mô phỏng phục vụ học tập, không thay thế huấn luyện viên có chứng chỉ hoặc quy định an toàn tại khu trượt tuyết.
