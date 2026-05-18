#!/usr/bin/env node
'use strict';

const path = require('path');
const fs = require('fs');
const { User, Post, Comment, sequelize } = require('../models');

// --- Config from CLI args ---
const args = process.argv.slice(2);
const parseArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 ? args[idx + 1] : null;
};
const hasFlag = (flag) => args.includes(flag);

const articlesFile = parseArg('--file') || path.join(__dirname, 'theguardian-sample.json');
const commentsFile = path.join(__dirname, 'comments.json');
const limit = parseArg('--limit') ? parseInt(parseArg('--limit'), 10) : null;
const clean = hasFlag('--clean');

// --- Helpers ---
function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeName(name) {
  return name.trim().toLowerCase();
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomDateAfter(baseDate, minHours, maxDays) {
  const minMs = minHours * 60 * 60 * 1000;
  const maxMs = maxDays * 24 * 60 * 60 * 1000;
  const offset = minMs + Math.random() * (maxMs - minMs);
  return new Date(baseDate.getTime() + offset);
}

// --- Main ---
async function main() {
  console.log('🌱 Starting seed...\n');

  // Sync DB
  if (clean) {
    console.log('🗑  Cleaning database...');
    await sequelize.sync({ force: true });
  } else {
    await sequelize.sync();
  }

  // --- Load data ---
  console.log(`📖 Loading articles from: ${articlesFile}`);
  const articlesData = JSON.parse(fs.readFileSync(articlesFile, 'utf-8'));
  let articles = articlesData.response.results;
  if (limit) {
    articles = articles.slice(0, limit);
    console.log(`   Limited to ${limit} articles`);
  }
  console.log(`   Loaded ${articles.length} articles`);

  console.log(`📖 Loading comments from: ${commentsFile}`);
  const commentTemplates = JSON.parse(fs.readFileSync(commentsFile, 'utf-8'));
  console.log(`   Loaded ${commentTemplates.length} comment templates\n`);

  // --- Step 1: Seed Users from article bylines ---
  console.log('👤 Step 1: Seeding article authors...');
  const userMap = new Map(); // normalized name → User
  const bylines = new Set();

  for (const article of articles) {
    const byline = article.fields?.byline;
    if (byline) {
      bylines.add(stripHtml(byline));
    }
  }

  const articleUsers = [];
  for (const byline of bylines) {
    const normalizedName = normalizeName(byline);
    if (userMap.has(normalizedName)) continue;

    const email = `${slugify(byline)}@theguardian.com`;
    const user = { name: byline, email, status: 'active' };
    articleUsers.push(user);
    userMap.set(normalizedName, user); // store object, will get id after bulkCreate
  }

  if (articleUsers.length > 0) {
    const created = await User.bulkCreate(articleUsers, { individualHooks: false });
    // Update map with actual IDs
    for (const user of created) {
      userMap.set(normalizeName(user.name), user);
    }
  }
  console.log(`   Created ${articleUsers.length} article authors\n`);

  // --- Step 2: Seed Posts ---
  console.log('📝 Step 2: Seeding posts...');
  const posts = [];

  for (const article of articles) {
    const fields = article.fields || {};
    const title = fields.headline || article.webTitle;
    const summary = stripHtml(fields.trailText || fields.standfirst || '');
    const content = fields.bodyText || stripHtml(fields.body || '');
    const photo = fields.thumbnail || null;
    const createdAt = fields.firstPublicationDate || article.webPublicationDate;
    const updatedAt = fields.lastModified || createdAt;

    let userId = null;
    const byline = fields.byline ? stripHtml(fields.byline) : null;
    if (byline) {
      const user = userMap.get(normalizeName(byline));
      if (user) userId = user.id;
    }

    if (!summary || !content) continue; // skip invalid posts

    posts.push({
      title,
      summary,
      content,
      userId,
      photo,
      status: 'active',
      createdAt,
      updatedAt,
    });
  }

  const createdPosts = await Post.bulkCreate(posts, { individualHooks: false });
  console.log(`   Created ${createdPosts.length} posts\n`);

  // --- Step 3: Seed Users from comment authors ---
  console.log('💬 Step 3: Seeding comment authors...');
  const newCommentUsers = [];

  for (const ct of commentTemplates) {
    const normalizedName = normalizeName(ct.author);
    if (userMap.has(normalizedName)) continue;

    userMap.set(normalizedName, null); // mark as pending
    newCommentUsers.push({
      name: ct.author,
      email: ct.email,
      status: 'active',
    });
  }

  if (newCommentUsers.length > 0) {
    const created = await User.bulkCreate(newCommentUsers, { individualHooks: false });
    for (const user of created) {
      userMap.set(normalizeName(user.name), user);
    }
  }
  console.log(`   Created ${newCommentUsers.length} comment authors\n`);

  // --- Step 4: Seed Comments ---
  console.log('📋 Step 4: Seeding comments...');
  let totalComments = 0;

  for (const post of createdPosts) {
    const count = randomInt(2, 10);
    const selected = [];

    for (let i = 0; i < count; i++) {
      const template = commentTemplates[randomInt(0, commentTemplates.length - 1)];
      const user = userMap.get(normalizeName(template.author));
      const createdAt = randomDateAfter(new Date(post.createdAt), 1, 30);

      selected.push({
        postId: post.id,
        userId: user ? user.id : null,
        comment: template.comment,
        status: 'active',
        createdAt,
        updatedAt: createdAt,
      });
    }

    await Comment.bulkCreate(shuffleArray(selected), { individualHooks: false });
    totalComments += count;
  }

  console.log(`   Created ${totalComments} comments\n`);

  // --- Summary ---
  const userCount = await User.count();
  const postCount = await Post.count();
  const commentCount = await Comment.count();

  console.log('✅ Seed complete!');
  console.log(`   Users:    ${userCount}`);
  console.log(`   Posts:    ${postCount}`);
  console.log(`   Comments: ${commentCount}`);

  await sequelize.close();
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
