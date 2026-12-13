# Thiệp sinh nhật Minh Khánh

Một tấm thiệp mở bằng trình duyệt, chạy được trên điện thoại lẫn máy tính. Chỉ dùng HTML, CSS và JavaScript thuần, không cần build.

## Bên trong thiệp có gì

1. **Thắp đèn**: chín chiếc đèn lồng lụa xếp thành chữ MINH KHÁNH. Bấm "Thắp đèn" thì đèn sáng lần lượt, mỗi chiếc một nốt nhạc. Đèn đung đưa theo gió, theo con trỏ chuột, theo ngón tay lướt qua và theo độ nghiêng của điện thoại. Chạm vào một chiếc đèn để đẩy nó.
2. **Ảnh đêm**: ảnh mở ra từ một ô cửa hình đèn lồng, có đèn bay ngang qua. Trên máy tính, khung ảnh nghiêng theo chuột.
3. **Trời sáng**: cuộn xuống thì trời chuyển từ đêm sang bình minh, mặt trời mọc lên.
4. **Ảnh vườn**: khung ren trắng thắt nơ nhung đỏ, ảnh hiện theo từng dải, cánh cẩm tú cầu rơi.
5. **Lá thư** trên giấy ô li, chữ hiện ra như đang viết tay.
6. **Bánh và nến**: bấm "Thổi nến", hoặc bấm "Thổi thật bằng micro" rồi thổi vào máy. Nến tắt, khói bay, rồi pháo hoa và đèn trời bay lên kèm nhạc chúc mừng sinh nhật.

Nhạc và tiếng động đều do trình duyệt tự tạo bằng Web Audio, không có file âm thanh nào. Nút loa ở góc trên bên phải dùng để tắt nhạc.

Nếu máy đang bật chế độ giảm chuyển động, thiệp tự hiện tĩnh, không có hiệu ứng.

## Sửa nội dung

| Muốn sửa | Mở file | Chỗ cần sửa |
| --- | --- | --- |
| Tên trên dãy đèn lồng | `index.html` | `data-name="Minh Khánh"` trên thẻ `<main>`. Mỗi từ thành một dây đèn, mỗi chữ cái là một đèn. |
| Câu chữ, lá thư | `index.html` | Sửa thẳng trong từng `<section>`. |
| Ảnh | `assets/photos/` | Ghi đè `dem-den-long.jpg` và `vuon-hoa.jpg` bằng ảnh dọc, tỉ lệ 3:4. |
| Màu sắc | `css/style.css` | Các biến trong `:root` ở đầu file. |

## Xem thử trên máy

Mở thư mục này bằng một server tĩnh bất kỳ, ví dụ:

```bash
python3 -m http.server 8000
```

rồi vào `http://localhost:8000`. Nút micro chỉ chạy được qua `https` hoặc `localhost`.

## Đưa lên GitHub Pages

Vào **Settings → Pages**, phần **Build and deployment** chọn **Deploy from a branch**, chọn nhánh `main`, thư mục `/ (root)`, rồi bấm **Save**. Khoảng một phút sau thiệp chạy ở `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

## Thư viện dùng kèm

Có sẵn trong thư mục `vendor/` và `assets/fonts/`, nên thiệp không phải tải gì từ trang ngoài:

- [GSAP](https://gsap.com) 3.15 cùng ScrollTrigger và SplitText: điều khiển hoạt cảnh khi cuộn và tách chữ.
- [Lenis](https://lenis.darkroom.engineering) 1.3: cuộn mượt.
- Phông [Fraunces](https://fonts.google.com/specimen/Fraunces) và [Playwrite Việt Nam](https://fonts.google.com/specimen/Playwrite+VN) (SIL Open Font License).
