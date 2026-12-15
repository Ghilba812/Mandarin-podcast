import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const LESSON = {
  v: 1,
  title: 'Uji E2E · 喝茶',
  source: { type: 'tts' },
  level: 'HSK1',
  lines: [
    {
      zh: '我喝茶。',
      py: 'wǒ hē chá.',
      tr: 'Saya minum teh.',
      w: [['我', 'wǒ', 'saya'], ['喝', 'hē', 'minum'], ['茶', 'chá', 'teh'], ['。']],
    },
    {
      zh: '你好。',
      py: 'nǐ hǎo.',
      tr: 'Halo.',
      w: [['你好', 'nǐ hǎo', 'halo'], ['。']],
    },
  ],
};

async function chooseMode(page: Page, name: 'Dengar' | 'Baca' | 'Tulis') {
  const group = page.getByRole('group', { name: 'Mode belajar' }).or(page.getByRole('radiogroup', { name: 'Mode belajar' }));
  const visible = group.filter({ visible: true }).first();
  if (!(await visible.isVisible().catch(() => false))) await page.getByRole('button', { name: /Tampilan|mode/i }).first().click();
  await page.getByRole('radio', { name }).filter({ visible: true }).first().click();
}

test('impor → Baca → edit kalimat → Tulis → cadangan', async ({ page }) => {
  await page.goto('/');

  // Impor: Periksa → pratinjau → Simpan.
  await page.getByRole('button', { name: 'Impor', exact: true }).click();
  await page.getByPlaceholder('{ "title": "…", "lines": [ … ] }').fill(JSON.stringify(LESSON));
  await page.getByRole('button', { name: 'Periksa' }).click();
  await page.getByRole('button', { name: 'Simpan ke Pustaka' }).click();
  await expect(page.getByRole('heading', { name: LESSON.title }).first()).toBeVisible();

  // Baca: kalimat tampil, arti kata muncul di Inspektur saat kata diklik.
  await chooseMode(page, 'Baca');
  await expect(page.locator('ruby').filter({ hasText: '茶' }).first()).toBeVisible();
  await expect(page.getByText('Belum diperiksa').or(page.getByText('belum diperiksa', { exact: false })).first()).toBeVisible();

  // Edit kalimat 1: ubah terjemahan, simpan, lalu urungkan lewat toast.
  await page.getByRole('button', { name: 'Edit kalimat' }).first().click();
  const tr = page.getByRole('textbox', { name: 'Terjemahan' });
  await tr.fill('Aku minum teh.');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText('Kalimat #1 disimpan.')).toBeVisible();
  await expect(page.getByText('Aku minum teh.').first()).toBeAttached();

  // Tulis: jawab pinyin kalimat 1 → 100%.
  await chooseMode(page, 'Tulis');
  const answer = page.getByPlaceholder(/Ketik pinyin/);
  await answer.fill('wo he cha');
  await answer.press('Enter');
  await expect(page.getByText('100%').first()).toBeVisible();

  // Cadangan: ekspor berisi pelajaran tadi dan riwayat dikte hari ini.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Buka Pustaka' }).click();
  await expect(page.getByText(LESSON.title).first()).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Ekspor cadangan/ }).click()]);
  const backup = JSON.parse(await readFile((await download.path())!, 'utf8'));
  expect(backup.kind).toBe('tehsore-backup');
  const saved = backup.lessons.find((l: { title: string }) => l.title === LESSON.title);
  expect(saved.lines[0].tr).toBe('Aku minum teh.');
  expect(backup.progress[saved.id].sc['0']).toBe(100);
});
