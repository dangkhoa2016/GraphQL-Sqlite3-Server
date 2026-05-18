# Tài liệu Seed dữ liệu

> 🌐 Language / Ngôn ngữ: [English](SEED.md) | **Tiếng Việt**

## Tổng quan

Script seed giúp tự động đổ dữ liệu mẫu vào database SQLite từ 2 nguồn:

1. **The Guardian Content API** — bài báo (`db/theguardian-sample.json`)
2. **Comment templates** — bình luận mẫu (`db/comments.json`)

## Cài đặt

Không cần cài thêm package nào. Script sử dụng các models Sequelize đã có sẵn trong project.

## Cách sử dụng

### Cơ bản

```bash
# Seed với file mặc định (theguardian-sample.json)
npm run seed

# Seed với file chỉ định
npm run seed -- --file app/db/theguardian-sample.json

# Xóa DB cũ và seed lại từ đầu
npm run seed:clean

# Hoặc dùng flag --clean
npm run seed -- --clean
```

### Tùy chọn nâng cao

| Flag            | Mô tả                                        | Ví dụ                      |
|-----------------|----------------------------------------------|----------------------------|
| `--file <path>` | Đường dẫn file JSON articles                 | `--file data/articles.json`|
| `--limit <n>`   | Giới hạn số articles được seed               | `--limit 50`               |
| `--clean`       | Xóa toàn bộ DB trước khi seed                | `--clean`                  |

### Kết hợp nhiều flag

```bash
# Seed 20 articles và xóa DB cũ
npm run seed -- --clean --limit 20

# Seed từ file custom và giới hạn 100 articles
npm run seed -- --file data/custom.json --limit 100
```

## Dữ liệu được seed

### 1. Users (Tác giả bài báo)

Được tạo từ field `fields.byline` trong mỗi article.

| DB Field   | Nguồn                    | Ghi chú                              |
|------------|--------------------------|--------------------------------------|
| `name`     | `fields.byline`          | Strip HTML tags nếu có               |
| `email`    | Generate tự động         | `slug-ten-tac-gia@theguardian.com`   |
| `status`   | `'active'`               | Mặc định                             |

**Deduplicate:** Mỗi tên tác giả duy nhất → 1 User. So sánh case-insensitive.

### 2. Posts (Bài báo)

Được tạo từ mỗi article trong `response.results[]`.

| DB Field    | Nguồn                         | Fallback                    |
|-------------|-------------------------------|-----------------------------|
| `title`     | `fields.headline`             | `article.webTitle`          |
| `summary`   | `fields.trailText`            | `fields.standfirst` (strip HTML) |
| `content`   | `fields.bodyText`             | `fields.body` (strip HTML)  |
| `userId`    | FK → User (từ byline)         | `NULL` nếu không có byline  |
| `photo`     | `fields.thumbnail`            | `NULL`                      |
| `status`    | `'active'`                    | Mặc định                    |
| `createdAt` | `fields.firstPublicationDate` | `article.webPublicationDate`|
| `updatedAt` | `fields.lastModified`         | `createdAt`                 |

### 3. Users (Tác giả bình luận)

Được tạo từ field `author` trong `comments.json` nếu chưa tồn tại trong DB.

| DB Field   | Nguồn                          | Ghi chú                              |
|------------|--------------------------------|--------------------------------------|
| `name`     | `comment.author`               | Tên người bình luận                  |
| `email`    | `comment.email`                | Email từ file comments.json          |
| `status`   | `'active'`                     | Mặc định                             |

**Quy tắc:** Tìm User theo name (case-insensitive). Nếu không có → tạo mới. Nếu đã có (từ article authors) → reuse.

### 4. Comments (Bình luận)

Mỗi bài viết được gán ngẫu nhiên **2 đến 10** comments từ `comments.json`.

| DB Field    | Nguồn                              | Ghi chú                               |
|-------------|------------------------------------|---------------------------------------|
| `comment`   | `commentTemplate.comment`          | Nội dung bình luận                    |
| `userId`    | FK → User (từ author name)         | Lookup hoặc create như bước 3         |
| `postId`    | FK → Post                          | Gán ngẫu nhiên cho mỗi bài            |
| `status`    | `'active'`                         | Mặc định                              |
| `createdAt` | Random sau `post.createdAt`        | Từ 1 giờ đến 30 ngày sau khi đăng bài |

**Phân bổ:**
- Số lượng comments mỗi bài: random(2, 10)
- Chọn từ templates: sampling with replacement (có thể trùng)
- Thứ tự: xáo trộn ngẫu nhiên

## Luồng thực thi

```
1. Sync DB (tạo tables nếu chưa có)
   └── Nếu --clean: force sync (drop + recreate)

2. Load dữ liệu
   ├── Đọc articles JSON
   ├── Đọc comments.json
   └── Áp dụng --limit nếu có

3. Seed Article Authors
   └── Tạo Users từ bylines → Map<name, User>

4. Seed Posts
   └── Tạo Posts từ articles → Post[]

5. Seed Comment Authors
   └── Tạo Users mới từ comment authors → Update Map

6. Seed Comments
   └── Với mỗi Post: random 2-10 comments → Bulk insert

7. In báo cáo tổng kết
```

## Ví dụ kết quả

```
🌱 Starting seed...

🗑  Cleaning database...
📖 Loading articles from: app/db/theguardian-sample.json
   Loaded 10 articles
📖 Loading comments from: comments.json
   Loaded 50 comment templates

👤 Step 1: Seeding article authors...
   Created 9 article authors

📝 Step 2: Seeding posts...
   Created 10 posts

💬 Step 3: Seeding comment authors...
   Created 45 comment authors

📋 Step 4: Seeding comments...
   Created 62 comments

✅ Seed complete!
   Users:    54
   Posts:    10
   Comments: 62
```

## Xử lý lỗi

| Lỗi                           | Nguyên nhân                  | Giải pháp                          |
|-------------------------------|------------------------------|------------------------------------|
| `Cannot find module`          | Thiếu dependencies           | Chạy `yarn install` hoặc `npm install` |
| `ENOENT: no such file`        | File JSON không tồn tại      | Kiểm tra đường dẫn `--file`        |
| `Unexpected token`            | JSON không hợp lệ            | Validate file JSON                 |
| `SQLITE_BUSY`                 | DB đang được sử dụng         | Dừng server trước khi seed với `--clean` |

## Lưu ý

- Script chạy với `NODE_ENV=development` → dùng file `app/db/database.sqlite3`
- Khi dùng `--clean`, toàn bộ dữ liệu hiện tại sẽ bị xóa
- Comments được tạo ngẫu nhiên → mỗi lần seed sẽ có kết quả khác nhau
- Field `rating` và `sentence_count` trong `comments.json` không được map vào DB
