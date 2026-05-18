# Data Seeding Documentation

> 🌐 Language: **English** | [Vietnamese](SEED.vi.md)

## Overview

The seed script automatically populates the SQLite database with sample data from two sources:

1. **The Guardian Content API** — articles (`theguardian-sample.json`)
2. **Comment templates** — sample comments (`comments.json`)

## Installation

No additional packages required. The script uses existing Sequelize models in the project.

## Usage

### Basic

```bash
# Seed with default file (theguardian-sample.json)
npm run seed

# Seed with a specific file
npm run seed -- --file app/db/theguardian-sample.json

# Drop DB and re-seed from scratch
npm run seed:clean

# Or use --clean flag
npm run seed -- --clean
```

### Advanced Options

| Flag            | Description                                   | Example                    |
|-----------------|-----------------------------------------------|----------------------------|
| `--file <path>` | Path to articles JSON file                    | `--file data/articles.json`|
| `--limit <n>`   | Limit number of articles to seed              | `--limit 50`               |
| `--clean`       | Drop entire DB before seeding                 | `--clean`                  |

### Combining Flags

```bash
# Seed 20 articles and drop DB first
npm run seed -- --clean --limit 20

# Seed from custom file and limit to 100 articles
npm run seed -- --file data/custom.json --limit 100
```

## Seeded Data

### 1. Users (Article Authors)

Created from `fields.byline` in each article.

| DB Field   | Source                     | Notes                                |
|------------|----------------------------|--------------------------------------|
| `name`     | `fields.byline`            | HTML tags stripped if present        |
| `email`    | Auto-generated             | `slug-author-name@theguardian.com`   |
| `status`   | `'active'`                 | Default                              |

**Deduplication:** Each unique author name → 1 User. Case-insensitive comparison.

### 2. Posts (Articles)

Created from each article in `response.results[]`.

| DB Field    | Source                          | Fallback                    |
|-------------|---------------------------------|-----------------------------|
| `title`     | `fields.headline`               | `article.webTitle`          |
| `summary`   | `fields.trailText`              | `fields.standfirst` (strip HTML) |
| `content`   | `fields.bodyText`               | `fields.body` (strip HTML)  |
| `userId`    | FK → User (from byline)         | `NULL` if no byline         |
| `photo`     | `fields.thumbnail`              | `NULL`                      |
| `status`    | `'active'`                      | Default                     |
| `createdAt` | `fields.firstPublicationDate`   | `article.webPublicationDate`|
| `updatedAt` | `fields.lastModified`           | `createdAt`                 |

### 3. Users (Comment Authors)

Created from `author` field in `comments.json` if not already in DB.

| DB Field   | Source                         | Notes                                |
|------------|--------------------------------|--------------------------------------|
| `name`     | `comment.author`               | Commenter name                       |
| `email`    | `comment.email`                | Email from comments.json             |
| `status`   | `'active'`                     | Default                              |

**Rule:** Look up User by name (case-insensitive). If not found → create new. If already exists (from article authors) → reuse.

### 4. Comments

Each post is randomly assigned **2 to 10** comments from `comments.json`.

| DB Field    | Source                             | Notes                                 |
|-------------|------------------------------------|---------------------------------------|
| `comment`   | `commentTemplate.comment`          | Comment content                       |
| `userId`    | FK → User (from author name)       | Lookup or create as in step 3         |
| `postId`    | FK → Post                          | Randomly assigned to each post        |
| `status`    | `'active'`                         | Default                               |
| `createdAt` | Random after `post.createdAt`      | 1 hour to 30 days after post date     |

**Distribution:**
- Comments per post: random(2, 10)
- Selection from templates: sampling with replacement (duplicates allowed)
- Order: randomly shuffled

## Execution Flow

```
1. Sync DB (create tables if not exists)
   └── If --clean: force sync (drop + recreate)

2. Load Data
   ├── Read articles JSON
   ├── Read comments.json
   └── Apply --limit if provided

3. Seed Article Authors
   └── Create Users from bylines → Map<name, User>

4. Seed Posts
   └── Create Posts from articles → Post[]

5. Seed Comment Authors
   └── Create new Users from comment authors → Update Map

6. Seed Comments
   └── For each Post: random 2-10 comments → Bulk insert

7. Print summary report
```

## Example Output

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

## Troubleshooting

| Error                           | Cause                        | Solution                            |
|---------------------------------|------------------------------|-------------------------------------|
| `Cannot find module`            | Missing dependencies         | Run `yarn install` or `npm install` |
| `ENOENT: no such file`          | JSON file not found          | Check `--file` path                 |
| `Unexpected token`              | Invalid JSON                 | Validate JSON file                  |
| `SQLITE_BUSY`                   | DB in use                    | Stop server before seeding with `--clean` |

## Notes

- Script runs with `NODE_ENV=development` → uses `app/db/database.sqlite3`
- Using `--clean` will delete all existing data
- Comments are generated randomly → each seed run produces different results
- `rating` and `sentence_count` fields in `comments.json` are not mapped to DB
