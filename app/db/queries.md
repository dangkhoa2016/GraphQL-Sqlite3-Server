# Essential SQL queries to inspect an SQLite database

A collection of useful SQL statements and `PRAGMA` commands to explore the structure, state, and metadata of an SQLite database.

## 1. List all tables

```sql
SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

## 2. View the schema (structure) of a table

Method 1 (CREATE statement):
```sql
SELECT sql FROM sqlite_master WHERE type='table' AND name='table_name';
```

Method 2 (using PRAGMA):
```sql
PRAGMA table_info('table_name');
```

Method 3 (more detailed, includes hidden rowid):
```sql
PRAGMA table_xinfo('table_name');
```

## 3. List all indexes

```sql
SELECT name FROM sqlite_master WHERE type='index';
```

Detailed index information for a table:
```sql
PRAGMA index_list('table_name');
PRAGMA index_info('index_name');
```

## 4. List all triggers

```sql
SELECT name FROM sqlite_master WHERE type='trigger';
```

## 5. List all views

```sql
SELECT name FROM sqlite_master WHERE type='view';
```

## 6. List all objects (tables, indexes, triggers, views)

```sql
SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name;
```

## 7. Foreign key constraints

```sql
PRAGMA foreign_key_list('table_name');
```

## 8. List attached databases (ATTACH)

```sql
PRAGMA database_list;
```

## 9. Check database integrity

```sql
PRAGMA integrity_check;
```

## 10. Quick check – only reports critical errors

```sql
PRAGMA quick_check;
```

## 11. View database technical parameters

```sql
PRAGMA page_size;        -- Page size in bytes
PRAGMA encoding;         -- Character encoding (UTF-8, UTF-16le, etc.)
PRAGMA schema_version;   -- Schema version
PRAGMA user_version;     -- User-defined version
PRAGMA auto_vacuum;      -- Auto-vacuum mode (0,1,2)
PRAGMA journal_mode;     -- Journal mode (delete, wal, ...)
```

## 12. Update query planner statistics (ANALYZE)

```sql
-- Analyze the entire database
ANALYZE;

-- Analyze a specific table
ANALYZE table_name;

-- Analyze a specific index
ANALYZE index_name;
```

After running `ANALYZE`, statistics are stored in `sqlite_stat1`, `sqlite_stat4`, etc. View them with:
```sql
SELECT * FROM sqlite_stat1;
SELECT * FROM sqlite_stat4;   -- if available
```

## 13. Count Rows for All Tables

Since SQLite does not support dynamic SQL execution within a single query, you cannot directly pass a column value as a table name in a `FROM` clause. Here are the two correct ways to count rows across all tables:

### Method 1: Using the `ANALYZE` Command (Fastest)
SQLite maintains table statistics in a system table called `sqlite_stat1` after running the `ANALYZE` command. This is the most efficient method for large databases, though it relies on cached statistics.

```sql
-- Generate/update database statistics
ANALYZE;

-- Query row counts from the statistics table
SELECT
    tbl AS table_name,
    CAST(stat AS INTEGER) AS row_count
FROM sqlite_stat1
ORDER BY row_count DESC;
```

### Method 2: Generating a Dynamic SQL Script (Real-time Count)
If you need exact, real-time row counts without relying on statistics, you can generate a meta-query that outputs a `UNION ALL` script to scan all tables.

**Option A: Generate individual SELECT statements per table**
```sql
-- Switch to list mode to prevent formatting artifacts in the generated SQL
.headers off
.mode list

-- Generate separate count queries for each table
SELECT 'SELECT ''' || name || ''' AS table_name, COUNT(*) AS row_count FROM "' || name || '";' AS sql_commands
FROM sqlite_master
WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

**Option B: Generate a single unified query using `UNION ALL`**
```sql
-- Switch to list mode to prevent formatting artifacts in the generated SQL
.headers off
.mode list

-- Generate a single, executable query combining all tables
SELECT group_concat(
    'SELECT ''' || name || ''' AS table_name, COUNT(*) AS row_count FROM "' || name || '"', 
    char(10) || 'UNION ALL ' || char(10)
) || ';' AS complete_sql_query
FROM sqlite_master
WHERE type='table' AND name NOT LIKE 'sqlite_%';
```

---

## 14. Check Size of Each Table (Requires `dbstat` Support)

This query calculates the actual storage used by each table by aggregating its database pages. It excludes unused space within those pages to provide an accurate data size.

```sql
-- Switch to table model to format the output clearly
.mode table

-- Aggregate page sizes and exclude unused bytes per table
SELECT 
    name AS "Table",
    ROUND(SUM(pgsize - unused) / 1024.0, 2) AS "Size_KB"
FROM dbstat 
WHERE name NOT LIKE 'sqlite_%'
GROUP BY name
ORDER BY SUM(pgsize - unused) DESC;
```

*Note: This feature is only available if SQLite is compiled with the `-DSQLITE_ENABLE_DBSTAT_VTAB=1` compile-time option.*

## 15. Get the CREATE statements for the entire database

```sql
SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type, name;
```

## 16. Detailed Column Information (Data Type, Not Null, Default Value, Primary Key)

```sql
-- Retrieve detailed schema information for a specific table
SELECT 
    cid AS column_id, 
    name AS column_name, 
    type AS data_type, 
    [notnull] AS is_not_null, 
    dflt_value AS default_value, 
    pk AS is_primary_key
FROM pragma_table_info('table_name');
```

## 17. Check the actual file size of the database (system command, not SQL)

```bash
-- In terminal (Linux/macOS)
ls -lh your_database.db

-- Or using the sqlite3 CLI
sqlite3 your_database.db "PRAGMA page_count; PRAGMA page_size;"
-- Size = page_count * page_size
```

---

> **Tip:** In the sqlite3 CLI, you can use dot-commands for quick inspection:  
> `.tables` – list tables  
> `.schema` – view full schema  
> `.indexes` – list indexes  
> `.dump` – dump entire database data and schema  
> However, the SQL statements in this document are useful when you need to programmatically inspect the database or use them within an application.
