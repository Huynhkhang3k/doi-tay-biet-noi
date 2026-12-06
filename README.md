# Đôi tay biết nói

Ứng dụng web giúp **người khiếm thính** trò chuyện với **người không biết ngôn ngữ ký hiệu**:

- **Ký hiệu → chữ + giọng nói:** người Điếc làm ký hiệu trước webcam, máy nhận ra từng từ, ghép thành câu và đọc to bằng tiếng Việt.
- **Giọng nói → chữ:** người nghe nói, máy chuyển thành chữ và phóng to cả màn hình cho người Điếc đọc.

Mọi xử lý chạy **ngay trên trình duyệt**. Hình ảnh camera không gửi đi đâu, không cần máy chủ, không cần API key.

## Chạy thử

1. Mở trang web (GitHub Pages) bằng **Chrome** hoặc Edge.
2. Bấm **Bật camera** và cho phép camera.
3. Tab **Dạy máy**: thêm từ, mỗi từ ghi khoảng 8 mẫu. Ghi thêm vài mẫu cho mục **Nghỉ** (tay buông, cử động thừa).
4. Tab **Trò chuyện**: làm ký hiệu. Hạ tay 2 giây thì máy đọc to cả câu.
5. Tab **Đo độ chính xác**: máy đưa từ ngẫu nhiên để người thử làm ký hiệu. Kết quả xuất được ra CSV.

Nên học ký hiệu chuẩn từ [từ điển ngôn ngữ ký hiệu](https://tudienngonngukyhieu.com/tu-ngu-theo-bang-chu-cai) hoặc nhờ người Điếc làm mẫu.

## Cách hoạt động

1. **MediaPipe Hand Landmarker** tìm 21 điểm trên mỗi bàn tay (tối đa 2 tay) trong từng khung hình.
2. **Chuẩn hoá:** toạ độ các điểm được tính so với cổ tay rồi chia cho cỡ lòng bàn tay, nên đứng gần hay xa camera đều nhận được. Thêm vị trí cổ tay và quỹ đạo chuyển động so với vị trí trung bình, để phân biệt "giữ yên" với "vẫy tay".
3. **So khớp:** chuỗi cử động gần nhất (1,1 / 1,5 / 2 giây) được lấy lại thành 16 khung, rồi so với mọi mẫu đã dạy bằng **Dynamic Time Warping (DTW)**, cho phép làm nhanh hay chậm vẫn khớp. Máy chọn từ có khoảng cách nhỏ nhất (1-NN).
4. **Chốt từ:** một từ chỉ được nhận khi khoảng cách dưới ngưỡng, ổn định 3 lần liên tiếp và khác biệt rõ với từ đứng thứ hai. Từ đó không lặp lại cho tới khi hạ tay hoặc đổi ký hiệu.
5. **Ngưỡng tự động:** tính từ khoảng cách giữa các mẫu của cùng một từ, chỉnh thêm được bằng thanh "độ dễ chấp nhận".

## Kiểm thử

```
node tests/test-core.js
```

Kiểm thử dùng bàn tay mô phỏng (7 ký hiệu, có nhiễu, xoay, đổi tốc độ, đổi khoảng cách):

| Bài kiểm tra | Kết quả |
|---|---|
| Kiểm tra chéo bỏ-ra-một (64 mẫu) | 100% |
| 140 mẫu mới, gồm 35 mẫu tay ở xa gấp đôi | 100% |
| Chuỗi liên tục 5 ký hiệu, 25 lần | 25/25 đúng thứ tự |
| Cử động tay ngẫu nhiên 20 giây | 0 lần nhận nhầm |

Đây là dữ liệu mô phỏng. Độ chính xác với người thật cần đo bằng tab **Đo độ chính xác**.

## Giới hạn

- Chỉ nhận ra **từ đơn** đã được dạy. Chưa xử lý ngữ pháp ngôn ngữ ký hiệu và nét mặt.
- Chưa dùng vị trí tay so với khuôn mặt hoặc cơ thể.
- Giọng nói → chữ dùng Web Speech API của Chrome, cần có mạng.

## Thư viện sử dụng

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) (Apache 2.0), tải từ jsDelivr.
- Phông chữ Be Vietnam Pro (Google Fonts).
