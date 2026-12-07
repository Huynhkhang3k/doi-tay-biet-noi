# Đôi tay biết nói

Ứng dụng web giúp **người khiếm thính** trò chuyện với **người không biết ngôn ngữ ký hiệu**:

- **Ký hiệu → chữ + giọng nói:** người Điếc làm ký hiệu trước webcam, máy nhận ra từng từ, ghép thành câu và đọc to bằng tiếng Việt.
- **Giọng nói → chữ:** người nghe nói, máy chuyển thành chữ và phóng to cả màn hình cho người Điếc đọc.

Nhận diện chạy **ngay trên trình duyệt**: hình ảnh camera không gửi đi đâu và không cần máy chủ. Phần AI ghép câu là tuỳ chọn (xem bên dưới).

## Chạy thử

1. Mở trang web (GitHub Pages) bằng **Chrome** hoặc Edge.
2. Bấm **Bật camera** và cho phép camera.
3. Tab **Dạy máy**: thêm từ, mỗi từ ghi khoảng 8 mẫu. Ghi thêm vài mẫu cho mục **Nghỉ** (tay buông, cử động thừa).
4. Tab **Trò chuyện**: làm ký hiệu. Hạ tay 2 giây thì máy đọc to cả câu.
5. Tab **Đo độ chính xác**: máy đưa từ ngẫu nhiên để người thử làm ký hiệu. Kết quả xuất được ra CSV.
6. Máy nhận sai thì bấm **Máy nhận sai?** và chọn từ đúng: máy lưu đúng lần làm đó thành mẫu mới và học thêm ngay.

Nên học ký hiệu chuẩn từ [từ điển ngôn ngữ ký hiệu](https://tudienngonngukyhieu.com/tu-ngu-theo-bang-chu-cai) hoặc nhờ người Điếc làm mẫu.

## Gói ký hiệu có sẵn

Lúc đầu máy chưa biết ký hiệu nào. Để mọi người mở trang là dùng được ngay:

1. Một người biết ngôn ngữ ký hiệu dạy máy ở tab **Dạy máy**, mỗi từ khoảng 8–10 mẫu.
2. Bấm **Tải dữ liệu về (.json)**, rồi đổi tên file thành `goi-ky-hieu.json`.
3. Đưa file đó vào kho mã, đặt cạnh `index.html`.

Khi một máy chưa có dữ liệu mở trang, ứng dụng tự nạp gói này.

## AI ghép câu

Ngôn ngữ ký hiệu có ngữ pháp riêng. Ví dụ chuỗi ký hiệu [Bạn] [Tên] [Gì] cần thành câu "Bạn tên là gì?". Có 3 cách ghép:

- **Quy tắc có sẵn**: không cần mạng, xử lý các mẫu câu hay gặp và tự thêm dấu hỏi khi có từ để hỏi.
- **Gemini**: mỗi người tự dán API key của mình vào ứng dụng. Key chỉ lưu trong trình duyệt của máy đó (khi tick "Nhớ key") và chỉ gửi thẳng tới Google qua header `x-goog-api-key`. **Không bao giờ đưa key vào code hay vào kho mã.** Ứng dụng tự chọn mô hình Gemini Flash mới nhất mà key dùng được.
- **AI có sẵn trong Chrome** (Gemini Nano): không cần key, cần Chrome 148 trở lên trên máy đủ mạnh, và mô hình phải hỗ trợ tiếng Việt.

Nếu AI lỗi (sai key, hết lượt, mất mạng…), ứng dụng tự quay về quy tắc có sẵn.

## Cách hoạt động

1. **MediaPipe Hand Landmarker** tìm 21 điểm trên mỗi bàn tay (tối đa 2 tay) trong từng khung hình.
2. **Chuẩn hoá:** toạ độ các điểm được tính so với cổ tay rồi chia cho cỡ lòng bàn tay, nên đứng gần hay xa camera đều nhận được. Vị trí cổ tay được đo **so với vai** (MediaPipe Pose Landmarker), nên ngồi lệch hay xa gần vẫn như nhau, và phân biệt được ký hiệu làm ở cằm với ký hiệu làm ở ngực. Hai tay được xếp theo vị trí trong ảnh chứ không theo nhãn trái/phải (nhãn này hay bị nhảy). Thêm quỹ đạo chuyển động so với vị trí trung bình, để phân biệt "giữ yên" với "vẫy tay".
3. **So khớp:** cứ khoảng 66 ms, máy lấy 5 đoạn cử động gần nhất dài ngắn khác nhau (35–105% độ dài mẫu), mỗi đoạn lấy lại thành 16 khung, rồi so với mọi mẫu đã dạy bằng **Dynamic Time Warping (DTW)**. Nhờ vậy người làm liền mạch, nhanh hay chậm vẫn khớp. Máy chọn từ có khoảng cách nhỏ nhất (1-NN). Máy yếu thì nhịp tự giãn ra để không giật hình.
4. **Chốt từ:** một từ được nhận khi khoảng cách dưới ngưỡng, ổn định 2 lần liên tiếp và khác biệt rõ với từ đứng thứ hai. Từ hiện ra ngay (khoảng 0,5 giây sau khi bắt đầu ký hiệu). Nếu ngay sau đó một ký hiệu dài hơn khớp tốt hơn mà tay không có quãng chuyển giữa chừng (ví dụ vừa bắt đầu vẫy "Xin chào" trông giống bàn tay mở đứng yên), máy tự sửa lại từ vừa hiện.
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
| Chuỗi 5 ký hiệu có hạ tay, 25 lần | 25/25 đúng thứ tự |
| Làm liền mạch không hạ tay, tốc độ người thường | 70/70 từ, 10/10 câu đúng hoàn toàn, trễ ~0,46 giây |
| Liền mạch, nhanh gấp 1,4 lần | 70/70 từ, 10/10 câu |
| Liền mạch, chậm (0,6 lần) | 70/70 từ, 10/10 câu |
| Cử động tay ngẫu nhiên 20 giây | 0 lần nhận nhầm (100 giây: 1 lần) |
| Nhãn trái/phải bị nhảy ngẫu nhiên từng khung | 7/7 vẫn đúng |
| Ghép câu bằng quy tắc (8 mẫu câu) | 8/8 |

Đây là dữ liệu mô phỏng. Độ chính xác với người thật cần đo bằng tab **Đo độ chính xác**.

## Giới hạn

- Chỉ nhận ra những **từ đã được dạy**. Câu được ghép bằng quy tắc hoặc AI nên đôi khi chưa đúng hoàn toàn ý người nói.
- Chưa đọc nét mặt (một phần quan trọng của ngôn ngữ ký hiệu).
- Giọng nói → chữ dùng Web Speech API của Chrome, cần có mạng.

## Thư viện sử dụng

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) (Apache 2.0), tải từ jsDelivr: Hand Landmarker và Pose Landmarker (lite).
- Phông chữ Be Vietnam Pro (Google Fonts).
