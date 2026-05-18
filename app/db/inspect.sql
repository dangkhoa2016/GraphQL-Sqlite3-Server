-- sqlite3 database

-- display all tables
SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';

/*
+----------+
|   name   |
+----------+
| Users    |
| Posts    |
| Comments |
+----------+
*/

-- View the schema (structure) of a table
PRAGMA table_info(Users);
/*
+-----+-----------+--------------+---------+------------+----+
| cid |   name    |     type     | notnull | dflt_value | pk |
+-----+-----------+--------------+---------+------------+----+
| 0   | id        | INTEGER      | 0       |            | 1  |
| 1   | name      | VARCHAR(255) | 0       |            | 0  |
| 2   | email     | VARCHAR(255) | 0       |            | 0  |
| 3   | phone     | VARCHAR(255) | 0       |            | 0  |
| 4   | points    | INTEGER      | 0       |            | 0  |
| 5   | birthday  | VARCHAR(255) | 0       |            | 0  |
| 6   | status    | VARCHAR(255) | 0       | 'active'   | 0  |
| 7   | createdAt | DATETIME     | 1       |            | 0  |
| 8   | updatedAt | DATETIME     | 1       |            | 0  |
+-----+-----------+--------------+---------+------------+----+
*/


PRAGMA table_info(Posts);
/*
+-----+-----------+--------------+---------+------------+----+
| cid |   name    |     type     | notnull | dflt_value | pk |
+-----+-----------+--------------+---------+------------+----+
| 0   | id        | INTEGER      | 0       |            | 1  |
| 1   | title     | VARCHAR(255) | 0       |            | 0  |
| 2   | summary   | VARCHAR(255) | 0       |            | 0  |
| 3   | content   | TEXT         | 0       |            | 0  |
| 4   | userId    | INTEGER      | 0       |            | 0  |
| 5   | photo     | VARCHAR(255) | 0       |            | 0  |
| 6   | status    | VARCHAR(255) | 0       | 'active'   | 0  |
| 7   | createdAt | DATETIME     | 1       |            | 0  |
| 8   | updatedAt | DATETIME     | 1       |            | 0  |
+-----+-----------+--------------+---------+------------+----+
*/

PRAGMA table_info(Comments);
/*
+-----+-----------+--------------+---------+------------+----+
| cid |   name    |     type     | notnull | dflt_value | pk |
+-----+-----------+--------------+---------+------------+----+
| 0   | id        | INTEGER      | 0       |            | 1  |
| 1   | postId    | INTEGER      | 1       |            | 0  |
| 2   | comment   | VARCHAR(255) | 0       |            | 0  |
| 3   | userId    | INTEGER      | 1       |            | 0  |
| 4   | status    | VARCHAR(255) | 0       | 'active'   | 0  |
| 5   | createdAt | DATETIME     | 1       |            | 0  |
| 6   | updatedAt | DATETIME     | 1       |            | 0  |
+-----+-----------+--------------+---------+------------+----+
*/

-- List all indexes
SELECT name FROM sqlite_master WHERE type='index';
/*
+--------------------------+
|           name           |
+--------------------------+
| sqlite_autoindex_Users_1 |
+--------------------------+
*/

PRAGMA index_info('sqlite_autoindex_Users_1');
/*
+-------+-----+-------+
| seqno | cid | name  |
+-------+-----+-------+
| 0     | 2   | email |
+-------+-----+-------+
*/

-- Update query planner statistics
-- Analyze the entire database
ANALYZE;

-- After running `ANALYZE`, statistics are stored in `sqlite_stat1` and `sqlite_stat4` tables
SELECT * FROM sqlite_stat1;
/*
+----------+--------------------------+------+
|   tbl    |           idx            | stat |
+----------+--------------------------+------+
| Comments |                          | 6    |
| Posts    |                          | 10   |
| Users    | sqlite_autoindex_Users_1 | 3 1  |
+----------+--------------------------+------+
*/

SELECT * FROM sqlite_stat4;
-- Parse error: no such table: sqlite_stat4

-- Count rows for all tables
SELECT
    tbl AS table_name,
    CAST(stat AS INTEGER) AS row_count
FROM sqlite_stat1
ORDER BY row_count DESC;
/*
+------------+-----------+
| table_name | row_count |
+------------+-----------+
| Posts      | 10        |
| Comments   | 6         |
| Users      | 3         |
+------------+-----------+
*/

-- Retrieve detailed schema information for a specific table
SELECT 
    cid AS column_id, 
    name AS column_name, 
    type AS data_type, 
    [notnull] AS is_not_null, 
    dflt_value AS default_value, 
    pk AS is_primary_key
FROM pragma_table_info('Users');

