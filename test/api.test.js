import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { execSync } from 'node:child_process';

const PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9WQAAAAASUVORK5CYII=';
const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lovememory-next-test-'));
const dbFile = path.join(rootDir, 'db.sqlite');
const uploadDir = path.join(rootDir, 'uploads');
const projectRoot = path.resolve(import.meta.dirname, '..');

await fs.mkdir(uploadDir, { recursive: true });
await fs.mkdir(path.join(uploadDir, 'thumbs'), { recursive: true });

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = `file:${dbFile}`;
process.env.UPLOAD_DIR = uploadDir;

// Create SQLite database with schema tables
execSync(`npx prisma db push --force-reset --skip-generate`, {
  env: {
    ...process.env,
    DATABASE_URL: `file:${dbFile}`,
    PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION: 'yes'
  },
  cwd: projectRoot,
  stdio: 'pipe'
});

const salt = `${Date.now()}-${Math.random()}`;
const dataRoute = await import(new URL(`../app/api/data/route.ts?${salt}`, import.meta.url).href);
const uploadRoute = await import(new URL(`../app/api/upload/route.ts?${salt}`, import.meta.url).href);
const healthRoute = await import(new URL(`../app/api/health/route.ts?${salt}`, import.meta.url).href);
const eventsRoute = await import(new URL(`../app/api/events/route.ts?${salt}`, import.meta.url).href);
const eventByIdRoute = await import(new URL(`../app/api/events/[id]/route.ts?${salt}`, import.meta.url).href);
const wishesRoute = await import(new URL(`../app/api/wishes/route.ts?${salt}`, import.meta.url).href);
const wishByIdRoute = await import(new URL(`../app/api/wishes/[id]/route.ts?${salt}`, import.meta.url).href);
const capsulesRoute = await import(new URL(`../app/api/capsules/route.ts?${salt}`, import.meta.url).href);
const capsuleByIdRoute = await import(new URL(`../app/api/capsules/[id]/route.ts?${salt}`, import.meta.url).href);

// Get the shared prisma client to clean up between tests
const prismaModule = await import(new URL(`../app/lib/prisma.ts?${salt}`, import.meta.url).href);
const prisma = prismaModule.prisma;

async function resetDb() {
  // Delete all data from tables (order matters for foreign keys)
  await prisma.$executeRawUnsafe('DELETE FROM expenses');
  await prisma.$executeRawUnsafe('DELETE FROM photos');
  await prisma.$executeRawUnsafe('DELETE FROM events');
  await prisma.$executeRawUnsafe('DELETE FROM settings');
  await prisma.$executeRawUnsafe('DELETE FROM love_quotes');
  await prisma.$executeRawUnsafe('DELETE FROM wishes');
  await prisma.$executeRawUnsafe('DELETE FROM capsules');
}

async function createTestContext() {
  await resetDb();
  await fs.rm(uploadDir, { recursive: true, force: true });
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.mkdir(path.join(uploadDir, 'thumbs'), { recursive: true });

  return {
    dbFile,
    uploadDir,
    dataRoute,
    uploadRoute,
    healthRoute,
    async cleanup() {
      await resetDb();
      await fs.rm(uploadDir, { recursive: true, force: true });
    }
  };
}

test('GET /api/health returns ok payload', async () => {
  const ctx = await createTestContext();

  try {
    const response = await ctx.healthRoute.GET();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status, 'ok');
    assert.equal(body.storageDriver, 'sqlite');
  } finally {
    await ctx.cleanup();
  }
});

test('GET /api/data returns default payload for a fresh database', async () => {
  const ctx = await createTestContext();

  try {
    const response = await ctx.dataRoute.GET();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.startDate, '');
    assert.equal(body.heroImage, '');
    assert.deepEqual(body.events, []);
    assert.deepEqual(body.photos, []);
    assert.deepEqual(body.expenses, []);
    assert.ok(Array.isArray(body.loveQuotes));
  } finally {
    await ctx.cleanup();
  }
});

test('POST /api/data updates only settings fields', async () => {
  const ctx = await createTestContext();

  try {
    await prisma.event.create({ data: { id: 'evt-1', title: 'First Date', date: '2020-01-02', description: 'Cafe' } });

    const first = await ctx.dataRoute.POST(
      new Request('http://localhost/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate: '2020-01-01', heroImage: '/hero.jpg' })
      })
    );
    assert.equal(first.status, 200);

    const second = await ctx.dataRoute.POST(
      new Request('http://localhost/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heroImage: '/updated-hero.jpg' })
      })
    );
    const body = await second.json();

    assert.equal(second.status, 200);
    assert.equal(body.data.startDate, '2020-01-01');
    assert.equal(body.data.heroImage, '/updated-hero.jpg');
    assert.equal(body.data.events.length, 1);
  } finally {
    await ctx.cleanup();
  }
});

test('POST /api/data rejects events/photos payloads with 400 and keeps data intact', async () => {
  const ctx = await createTestContext();

  try {
    await prisma.event.create({ data: { id: 'evt-keep', title: 'Keep Me', date: '2021-01-01', description: '' } });
    await prisma.photo.create({ data: { url: '/uploads/keep.jpg', displayUrl: '/uploads/keep.jpg', thumbUrl: '/uploads/keep.jpg', uploadedAt: '2026-01-01T00:00:00.000Z', eventId: 'evt-keep' } });

    for (const payload of [{ events: [] }, { photos: [] }, { expenses: [] }, { wishes: [] }, { capsules: [] }, { milestones: [] }]) {
      const res = await ctx.dataRoute.POST(
        new Request('http://localhost/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(payload)}`);
    }

    assert.equal(await prisma.event.count(), 1);
    assert.equal(await prisma.photo.count(), 1);
  } finally {
    await ctx.cleanup();
  }
});

test('PUT /api/photos/order reorders photos without deleting any', async () => {
  const ctx = await createTestContext();
  const orderRoute = await import(new URL(`../app/api/photos/order/route.ts?${Date.now()}`, import.meta.url).href);

  try {
    await prisma.event.create({ data: { id: 'evt-2', title: 'Trip', date: '2022-05-01', description: '' } });
    for (const url of ['/uploads/a.jpg', '/uploads/b.jpg']) {
      await prisma.photo.create({ data: { url, displayUrl: url, thumbUrl: url, uploadedAt: '2026-01-01T00:00:00.000Z', eventId: 'evt-2', sortOrder: url === '/uploads/a.jpg' ? 0 : 1 } });
    }

    const res = await orderRoute.PUT(
      new Request('http://localhost/api/photos/order', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: 'evt-2', urls: ['/uploads/b.jpg', '/uploads/a.jpg'] })
      })
    );
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.updated, 2);
    assert.equal(await prisma.photo.count(), 2);
    const b = await prisma.photo.findUnique({ where: { url: '/uploads/b.jpg' } });
    const a = await prisma.photo.findUnique({ where: { url: '/uploads/a.jpg' } });
    assert.equal(b.sortOrder, 0);
    assert.equal(a.sortOrder, 1);
  } finally {
    await ctx.cleanup();
  }
});

test('upload and delete route handlers manage original and thumbnail files', async () => {
  const ctx = await createTestContext();

  try {
    const formData = new FormData();
    const buffer = Buffer.from(PNG_BASE64, 'base64');
    formData.append('image', new Blob([buffer], { type: 'image/png' }), 'tiny.png');

    const uploadResponse = await ctx.uploadRoute.POST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        body: formData
      })
    );
    const uploadBody = await uploadResponse.json();

    assert.equal(uploadResponse.status, 200);
    assert.equal(uploadBody.success, true);
    assert.equal(uploadBody.displayUrl, uploadBody.url);
    assert.notEqual(uploadBody.thumbUrl, uploadBody.displayUrl);
    assert.match(uploadBody.url, /^\/uploads\/photos\//);

    const uploadedFile = path.join(ctx.uploadDir, 'photos', uploadBody.filename);
    const thumbFile = path.join(ctx.uploadDir, uploadBody.thumbUrl.replace(/^\/uploads\//, ''));
    await fs.access(uploadedFile);
    await fs.access(thumbFile);

    const deleteResponse = await ctx.uploadRoute.DELETE(
      new Request('http://localhost/api/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: uploadBody.url })
      })
    );
    const deleteBody = await deleteResponse.json();

    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteBody.success, true);
    await assert.rejects(() => fs.access(uploadedFile));
    await assert.rejects(() => fs.access(thumbFile));
  } finally {
    await ctx.cleanup();
  }
});

test('concurrent settings patches of different fields both persist', async () => {
  const ctx = await createTestContext();

  try {
    const post = payload => ctx.dataRoute.POST(
      new Request('http://localhost/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
    );

    const [a, b] = await Promise.all([
      post({ startDate: '2022-02-02' }),
      post({ heroImage: '/hero-concurrent.jpg' })
    ]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);

    const res = await ctx.dataRoute.GET(new Request('http://localhost/api/data'));
    const body = await res.json();
    assert.equal(body.startDate, '2022-02-02');
    assert.equal(body.heroImage, '/hero-concurrent.jpg');
  } finally {
    await ctx.cleanup();
  }
});

test('deleting an event keeps settings and photos, cascades expenses', async () => {
  const ctx = await createTestContext();
  const eventsRoute = await import(new URL(`../app/api/events/[id]/route.ts?${Date.now()}`, import.meta.url).href);

  try {
    await ctx.dataRoute.POST(
      new Request('http://localhost/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate: '2021-06-06', heroImage: '/hero-keep.jpg' })
      })
    );
    await prisma.event.create({ data: { id: 'evt-del', title: 'Doomed', date: '2021-06-06', description: '' } });
    await prisma.photo.create({ data: { url: '/uploads/orphan.jpg', displayUrl: '/uploads/orphan.jpg', thumbUrl: '/uploads/orphan.jpg', uploadedAt: '2026-01-01T00:00:00.000Z', eventId: 'evt-del' } });
    await prisma.expense.create({ data: { amount: 99, category: '餐饮', note: '', eventId: 'evt-del' } });

    const res = await eventsRoute.DELETE(
      new Request('http://localhost/api/events/evt-del', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'evt-del' }) }
    );
    assert.equal(res.status, 200);

    assert.equal(await prisma.event.count(), 0);
    assert.equal(await prisma.expense.count(), 0);
    assert.equal(await prisma.photo.count(), 1);
    const photo = await prisma.photo.findFirst();
    assert.equal(photo.eventId, null);

    const read = await ctx.dataRoute.GET(new Request('http://localhost/api/data'));
    const body = await read.json();
    assert.equal(body.startDate, '2021-06-06');
    assert.equal(body.heroImage, '/hero-keep.jpg');
  } finally {
    await ctx.cleanup();
  }
});

test('events resource: create/read/update/delete round-trip', async () => {
  const ctx = await createTestContext();

  try {
    const createRes = await eventsRoute.POST(
      new Request('http://localhost/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '第一次约会', date: '2020-05-20', location: '杭州' })
      })
    );
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.success, true);
    assert.equal(created.event.title, '第一次约会');
    const id = created.event.id;

    const badRes = await eventsRoute.POST(
      new Request('http://localhost/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '', date: '2020-01-01' })
      })
    );
    assert.equal(badRes.status, 400);
    assert.equal(await prisma.event.count(), 1);

    const listRes = await eventsRoute.GET();
    const list = await listRes.json();
    assert.equal(list.events.length, 1);

    await prisma.photo.create({ data: { url: '/uploads/e1.jpg', displayUrl: '/uploads/e1.jpg', thumbUrl: '/uploads/e1.jpg', uploadedAt: '2026-01-01T00:00:00.000Z', eventId: id } });
    await prisma.expense.create({ data: { amount: 88, category: '餐饮', note: '', eventId: id } });

    const detailRes = await eventByIdRoute.GET(
      new Request(`http://localhost/api/events/${id}`),
      { params: Promise.resolve({ id }) }
    );
    const detail = await detailRes.json();
    assert.equal(detail.event.title, '第一次约会');
    assert.equal(detail.photos.length, 1);
    assert.equal(detail.expenses.length, 1);

    const putRes = await eventByIdRoute.PUT(
      new Request(`http://localhost/api/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '纪念日' })
      }),
      { params: Promise.resolve({ id }) }
    );
    assert.equal(putRes.status, 200);
    const updated = await prisma.event.findUnique({ where: { id } });
    assert.equal(updated.title, '纪念日');

    const delRes = await eventByIdRoute.DELETE(
      new Request(`http://localhost/api/events/${id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id }) }
    );
    assert.equal(delRes.status, 200);
    assert.equal(await prisma.event.count(), 0);
  } finally {
    await ctx.cleanup();
  }
});

test('wishes resource: create/complete/delete round-trip', async () => {
  const ctx = await createTestContext();

  try {
    const createRes = await wishesRoute.POST(
      new Request('http://localhost/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '一起看海' })
      })
    );
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.success, true);
    const id = created.wish.id;

    const badRes = await wishesRoute.POST(
      new Request('http://localhost/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '' })
      })
    );
    assert.equal(badRes.status, 400);

    const completedAt = '2026-10-17T12:00:00.000Z';
    const putRes = await wishByIdRoute.PUT(
      new Request(`http://localhost/api/wishes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted: true, completedAt })
      }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    assert.equal(putRes.status, 200);
    const updated = await prisma.wish.findUnique({ where: { id } });
    assert.equal(updated.isCompleted, true);
    assert.equal(updated.completedAt, completedAt);

    const delRes = await wishByIdRoute.DELETE(
      new Request(`http://localhost/api/wishes/${id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    assert.equal(delRes.status, 200);
    assert.equal(await prisma.wish.count(), 0);
  } finally {
    await ctx.cleanup();
  }
});

test('capsules resource: create/update/delete round-trip', async () => {
  const ctx = await createTestContext();

  try {
    const createRes = await capsulesRoute.POST(
      new Request('http://localhost/api/capsules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '写给一年后', unlockDate: '2027-10-17' })
      })
    );
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.success, true);
    const id = created.capsule.id;

    const badRes = await capsulesRoute.POST(
      new Request('http://localhost/api/capsules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '' })
      })
    );
    assert.equal(badRes.status, 400);

    const putRes = await capsuleByIdRoute.PUT(
      new Request(`http://localhost/api/capsules/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: '要幸福' })
      }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    assert.equal(putRes.status, 200);
    const updated = await prisma.capsule.findUnique({ where: { id } });
    assert.equal(updated.content, '要幸福');

    const delRes = await capsuleByIdRoute.DELETE(
      new Request(`http://localhost/api/capsules/${id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    assert.equal(delRes.status, 200);
    assert.equal(await prisma.capsule.count(), 0);
  } finally {
    await ctx.cleanup();
  }
});

test('events endDate/city & settings homeCity round-trip', async () => {
  const ctx = await createTestContext();

  try {
    const patchRes = await ctx.dataRoute.POST(
      new Request('http://localhost/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ homeCity: '武汉' })
      })
    );
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.data.homeCity, '武汉');

    // 自动根据地标推断城市
    const tripRes = await eventsRoute.POST(
      new Request('http://localhost/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'evt-trip-1',
          title: '迪士尼跨天行',
          date: '2026-05-01',
          endDate: '2026-05-03',
          location: '迪士尼乐园'
        })
      })
    );
    assert.equal(tripRes.status, 200);
    const tripBody = await tripRes.json();
    assert.equal(tripBody.event.endDate, '2026-05-03');
    assert.equal(tripBody.event.city, '上海');

    // 显式置空 city（设为日常不上图），不应被自动猜回来
    const dailyRes = await eventsRoute.POST(
      new Request('http://localhost/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'evt-daily-1',
          title: '楼下吃饭',
          date: '2026-05-05',
          location: '武汉某个馆子',
          city: ''
        })
      })
    );
    assert.equal(dailyRes.status, 200);
    const dailyBody = await dailyRes.json();
    assert.equal(dailyBody.event.city, '');
  } finally {
    await ctx.cleanup();
  }
});

test('place resolution handles aliases, placeholders, and explicit city override', async () => {
  const placeMod = await import(new URL(`../lib/place.ts?${salt}`, import.meta.url).href);
  assert.equal(placeMod.resolvePlace('东坡赤壁')?.city, '黄冈');
  assert.equal(placeMod.resolvePlace('迪士尼')?.city, '上海');
  assert.equal(placeMod.resolvePlace('待定'), null);
  assert.equal(placeMod.resolveEventPlace({ location: '武汉永旺', city: '' }), null);
  assert.equal(placeMod.resolveEventPlace({ location: '某冷门小镇', city: '黄冈' })?.city, '黄冈');
  assert.deepEqual(
    placeMod.collectPlaces([
      { location: '武汉永旺', city: '武汉' },
      { location: '家里', city: '' },
      { location: '待定', city: '' }
    ]),
    ['武汉', '家里']
  );
});

test('flashback helpers compute On This Day, milestones, and photo-prioritized random memory', async () => {
  const fb = await import(new URL(`../lib/flashback.ts?${salt}`, import.meta.url).href);

  const sampleEvents = [
    { id: '1', title: '初次相遇', date: '2018-12-30', desc: '', icon: 'heart', location: '', mood: '', coverPhoto: '' },
    { id: '2', title: '六周年', date: '2024-12-30', desc: '', icon: 'anniversary', location: '', mood: '', coverPhoto: '' },
    { id: '3', title: '今年周年', date: '2026-12-30', desc: '', icon: 'anniversary', location: '', mood: '', coverPhoto: '' },
    { id: '4', title: '合肥旅行', date: '2026-04-15', desc: '', icon: 'airplane', location: '合肥', mood: '', coverPhoto: '' }
  ];

  // 那年今日：排除今年，按距今年数升序
  const hits = fb.findOnThisDay(sampleEvents, '2026-12-30');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].yearsAgo, 2);
  assert.equal(hits[0].event.id, '2');
  assert.equal(hits[1].yearsAgo, 8);
  assert.equal(hits[1].event.id, '1');

  // 里程碑计算：2018-12-30 到 2026-11-25（距离 8 周年 35 天，距离 3000 天 113 天）
  const milestone = fb.findNearestMilestone('2018-12-30', '2026-11-25');
  assert.equal(milestone.label, '相恋 8 周年纪念');
  assert.equal(milestone.daysLeft, 35);
  assert.match(milestone.secondaryLabel, /3000 天/);

  // 盲盒优先抽带照片的事件且避开 excludeId
  const photos = [{ url: '/a.jpg', uploadedAt: '2026-04-15', eventId: '4' }];
  const picked = fb.pickRandomMemory(sampleEvents, photos, '1');
  assert.equal(picked.id, '4');
});

test('achievements helper computes unlocked badges across time, footprint, and memory categories', async () => {
  const ach = await import(new URL(`../lib/achievements.ts?${salt}`, import.meta.url).href);
  const sampleData = {
    startDate: '2018-12-30',
    heroImage: '',
    customCovers: [],
    hiddenDefaultCovers: [],
    coupleNames: ['峰', '欣'],
    homeCity: '武汉',
    events: [
      { id: '1', title: '武汉', date: '2026-01-01', desc: '', icon: 'heart', location: '武汉', city: '武汉', mood: '', coverPhoto: '' },
      { id: '2', title: '合肥', date: '2026-04-15', desc: '', icon: 'airplane', location: '合肥', city: '合肥', mood: '', coverPhoto: '' },
      { id: '3', title: '三亚', date: '2026-07-22', desc: '', icon: 'airplane', location: '三亚', city: '三亚', mood: '', coverPhoto: '' }
    ],
    photos: [{ url: '/a.jpg', uploadedAt: '2026-04-15', eventId: '2' }],
    expenses: [],
    loveQuotes: [],
    countdowns: [],
    wishes: [{ id: 1, title: '看海', description: '', emoji: '🌊', isCompleted: true, completedAt: '2026-07-22', sortOrder: 0 }],
    capsules: []
  };

  const badges = ach.computeAchievements(sampleData, 2887);
  const byId = new Map(badges.map(b => [b.id, b]));
  assert.equal(badges.length, 9);
  assert.equal(byId.get('time-1000')?.unlocked, true);
  assert.equal(byId.get('time-3000')?.unlocked, false);
  assert.equal(byId.get('map-5c')?.unlocked, false);
  assert.equal(byId.get('map-trip')?.unlocked, true);
  assert.equal(byId.get('mem-first')?.unlocked, true);
  assert.equal(byId.get('wish-1')?.unlocked, true);
});

test('image url helpers prefer OSS/local thumbs for cards and original for lightbox', async () => {
  const img = await import(new URL(`../lib/image.ts?${salt}`, import.meta.url).href);

  assert.equal(img.shouldBypassNextImage('https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/thumbs/a.jpg'), true);
  assert.equal(img.shouldBypassNextImage('/uploads/thumbs/a.jpg'), true);
  assert.equal(img.shouldBypassNextImage('/hero/hero1-web.jpg'), false);

  const samplePhoto = {
    url: 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/photos/1.jpg',
    displayUrl: 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/photos/1.jpg',
    thumbUrl: 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/thumbs/1.jpg',
    uploadedAt: '2026-11-08T00:00:00.000Z',
    eventId: '1'
  };
  assert.equal(img.getPhotoThumbUrl(samplePhoto), samplePhoto.thumbUrl);
  assert.equal(img.getPhotoOriginalUrl(samplePhoto), samplePhoto.displayUrl);

  const resolvedWithCover = img.resolveEventCoverUrls(
    { coverPhoto: samplePhoto.url },
    [samplePhoto],
    [samplePhoto]
  );
  assert.equal(resolvedWithCover.thumbSrc, samplePhoto.thumbUrl);
  assert.equal(resolvedWithCover.fallbackSrc, samplePhoto.displayUrl);

  const resolvedDerived = img.resolveEventCoverUrls(
    { coverPhoto: 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/photos/custom.jpg' },
    [],
    []
  );
  assert.equal(resolvedDerived.thumbSrc, 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/thumbs/custom.jpg');
  assert.equal(resolvedDerived.fallbackSrc, 'https://lovememory.oss-cn-wuhan-lr.aliyuncs.com/photos/custom.jpg');
});

test('upload route normalizes EXIF orientation in JPEG thumbnails and supports updating event coverPhoto', async () => {
  const ctx = await createTestContext();
  const { default: sharp } = await import('sharp');

  try {
    const jpegWithExif = await sharp({
      create: { width: 120, height: 60, channels: 3, background: '#ff8866' }
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const fd = new FormData();
    fd.append('image', new Blob([jpegWithExif], { type: 'image/jpeg' }), 'portrait.jpg');

    const upRes = await ctx.uploadRoute.POST(
      new Request('http://localhost/api/upload', { method: 'POST', body: fd })
    );
    assert.equal(upRes.status, 200);
    const upBody = await upRes.json();
    const thumbFile = path.join(ctx.uploadDir, upBody.thumbUrl.replace(/^\/uploads\//, ''));
    const meta = await sharp(thumbFile).metadata();
    assert.equal(meta.width, 60);
    assert.equal(meta.height, 120);

    const evRes = await eventsRoute.POST(
      new Request('http://localhost/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '测试封面', date: '2026-11-25' })
      })
    );
    const { event } = await evRes.json();
    const putRes = await eventByIdRoute.PUT(
      new Request(`http://localhost/api/events/${event.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverPhoto: upBody.displayUrl })
      }),
      { params: Promise.resolve({ id: String(event.id) }) }
    );
    assert.equal(putRes.status, 200);
    const updated = await prisma.event.findUnique({ where: { id: String(event.id) } });
    assert.equal(updated.coverPhoto, upBody.displayUrl);
  } finally {
    await ctx.cleanup();
  }
});
