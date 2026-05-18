# Các truy vấn SQL thiết yếu để kiểm tra cơ sở dữ liệu SQLite

Tổng hợp các câu lệnh SQL và lệnh `PRAGMA` hữu ích để khám phá cấu trúc, trạng thái và siêu dữ liệu của cơ sở dữ liệu SQLite.

## 1. Liệt kê tất cả bảng

```sql
SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

## 2. Xem lược đồ (cấu trúc) của một bảng

Phương pháp 1 (câu lệnh CREATE):
```sql
SELECT sql FROM sqlite_master WHERE type='table' AND name='tên_bảng';
```

Phương pháp 2 (sử dụng PRAGMA):
```sql
PRAGMA table_info('tên_bảng');
```

Phương pháp 3 (chi tiết hơn, bao gồm hàng rowid ẩn):
```sql
PRAGMA table_xinfo('tên_bảng');
```

## 3. Liệt kê tất cả chỉ mục

```sql
SELECT name FROM sqlite_master WHERE type='index';
```

Thông tin chỉ mục chi tiết cho một bảng:
```sql
PRAGMA index_list('tên_bảng');
PRAGMA index_info('tên_chỉ_mục');
```

## 4. Liệt kê tất cả trigger

```sql
SELECT name FROM sqlite_master WHERE type='trigger';
```

## 5. Liệt kê tất cả view

```sql
SELECT name FROM sqlite_master WHERE type='view';
```

## 6. Liệt kê tất cả đối tượng (bảng, chỉ mục, trigger, view)

```sql
SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name;
```

## 7. Ràng buộc khóa ngoại

```sql
PRAGMA foreign_key_list('tên_bảng');
```

## 8. Liệt kê các cơ sở dữ liệu được gắn kèm (ATTACH)

```sql
PRAGMA database_list;
```

## 9. Kiểm tra tính toàn vẹn của cơ sở dữ liệu

```sql
PRAGMA integrity_check;
```

## 10. Kiểm tra nhanh – chỉ báo cáo lỗi nghiêm trọng

```sql
PRAGMA quick_check;
```

## 11. Xem các tham số kỹ thuật của cơ sở dữ liệu

```sql
PRAGMA page_size;        -- Kích thước trang (byte)
PRAGMA encoding;         -- Bộ mã ký tự (UTF-8, UTF-16le, ...)
PRAGMA schema_version;   -- Phiên bản lược đồ
PRAGMA user_version;     -- Phiên bản do người dùng định nghĩa
PRAGMA auto_vacuum;      -- Chế độ tự động thu gom (0,1,2)
PRAGMA journal_mode;     -- Chế độ journal (delete, wal, ...)
```

## 12. Cập nhật thống kê cho trình tối ưu hóa truy vấn (ANALYZE)

```sql
-- Phân tích toàn bộ cơ sở dữ liệu
ANALYZE;

-- Phân tích một bảng cụ thể
ANALYZE tên_bảng;

-- Phân tích một chỉ mục cụ thể
ANALYZE tên_chỉ_mục;
```

Sau khi chạy `ANALYZE`, thống kê được lưu trong `sqlite_stat1`, `sqlite_stat4`, v.v. Xem chúng bằng:
```sql
SELECT * FROM sqlite_stat1;
SELECT * FROM sqlite_stat4;   -- nếu có
```

## 13. Đếm số hàng cho tất cả các bảng

Vì SQLite không hỗ trợ thực thi SQL động trong một truy vấn duy nhất, bạn không thể trực tiếp truyền giá trị cột làm tên bảng trong mệnh đề `FROM`. Dưới đây là hai cách đúng để đếm số hàng trên tất cả các bảng:

### Phương pháp 1: Sử dụng lệnh `ANALYZE` (nhanh nhất)
SQLite duy trì thống kê bảng trong một bảng hệ thống có tên `sqlite_stat1` sau khi chạy lệnh `ANALYZE`. Đây là phương pháp hiệu quả nhất cho cơ sở dữ liệu lớn, mặc dù nó dựa vào thống kê được lưu trong bộ nhớ đệm.

```sql
-- Tạo/cập nhật thống kê cơ sở dữ liệu
ANALYZE;

-- Truy vấn số lượng hàng từ bảng thống kê
SELECT
    tbl AS table_name,
    CAST(stat AS INTEGER) AS row_count
FROM sqlite_stat1
ORDER BY row_count DESC;
```

### Phương pháp 2: Tạo một tập lệnh SQL động (đếm thời gian thực)
Nếu bạn cần số lượng hàng chính xác, thời gian thực mà không dựa vào thống kê, bạn có thể tạo một meta-truy vấn xuất ra một tập lệnh `UNION ALL` để quét tất cả các bảng.

**Tùy chọn A: Tạo các câu lệnh SELECT riêng lẻ cho mỗi bảng**
```sql
-- Chuyển sang chế độ list để tránh lỗi định dạng trong SQL được tạo
.headers off
.mode list

-- Tạo các truy vấn đếm riêng cho từng bảng
SELECT 'SELECT ''' || name || ''' AS table_name, COUNT(*) AS row_count FROM "' || name || '";' AS sql_commands
FROM sqlite_master
WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

**Tùy chọn B: Tạo một truy vấn hợp nhất duy nhất sử dụng `UNION ALL`**
```sql
-- Chuyển sang chế độ list để tránh lỗi định dạng trong SQL được tạo
.headers off
.mode list

-- Tạo một truy vấn duy nhất có thể thực thi, kết hợp tất cả các bảng
SELECT group_concat(
    'SELECT ''' || name || ''' AS table_name, COUNT(*) AS row_count FROM "' || name || '"', 
    char(10) || 'UNION ALL ' || char(10)
) || ';' AS complete_sql_query
FROM sqlite_master
WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

---

## 14. Kiểm tra kích thước của từng bảng (yêu cầu hỗ trợ `dbstat`)

Truy vấn này tính toán dung lượng lưu trữ thực tế được sử dụng bởi mỗi bảng bằng cách tổng hợp các trang cơ sở dữ liệu của nó. Nó loại trừ không gian chưa sử dụng trong các trang đó để cung cấp kích thước dữ liệu chính xác.

```sql
-- Chuyển sang chế độ table để định dạng đầu ra rõ ràng
.mode table

-- Tổng hợp kích thước trang và loại trừ byte chưa sử dụng trên mỗi bảng
SELECT 
    name AS "Bảng",
    ROUND(SUM(pgsize - unused) / 1024.0, 2) AS "Kích_thước_KB"
FROM dbstat 
WHERE name NOT LIKE 'sqlite_%'
GROUP BY name
ORDER BY SUM(pgsize - unused) DESC;
```

*Lưu ý: Tính năng này chỉ khả dụng nếu SQLite được biên dịch với tùy chọn `-DSQLITE_ENABLE_DBSTAT_VTAB=1`.*

## 15. Lấy câu lệnh CREATE cho toàn bộ cơ sở dữ liệu

```sql
SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type, name;
```

## 16. Thông tin chi tiết về cột (Kiểu dữ liệu, Not Null, Giá trị mặc định, Khóa chính)

```sql
-- Lấy thông tin lược đồ chi tiết cho một bảng cụ thể
SELECT 
    cid AS column_id, 
    name AS column_name, 
    type AS data_type, 
    [notnull] AS is_not_null, 
    dflt_value AS default_value, 
    pk AS is_primary_key
FROM pragma_table_info('tên_bảng');
```

## 17. Kiểm tra kích thước tệp thực tế của cơ sở dữ liệu (lệnh hệ thống, không phải SQL)

```bash
-- Trong terminal (Linux/macOS)
ls -lh ten_co_so_du_lieu.db

-- Hoặc sử dụng CLI sqlite3
sqlite3 ten_co_so_du_lieu.db "PRAGMA page_count; PRAGMA page_size;"
-- Kích thước = page_count * page_size
```

---

> **Mẹo:** Trong CLI sqlite3, bạn có thể sử dụng các lệnh chấm để kiểm tra nhanh:  
> `.tables` – liệt kê bảng  
> `.schema` – xem toàn bộ lược đồ  
> `.indexes` – liệt kê chỉ mục  
> `.dump` – xuất toàn bộ dữ liệu và lược đồ cơ sở dữ liệu  
> Tuy nhiên, các câu lệnh SQL trong tài liệu này rất hữu ích khi bạn cần kiểm tra cơ sở dữ liệu theo chương trình hoặc sử dụng chúng trong một ứng dụng.
