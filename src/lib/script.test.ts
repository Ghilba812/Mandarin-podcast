import { describe, expect, it } from 'vitest';
import { detectScript, scriptWarning } from './script';

describe('detectScript', () => {
  it('sederhana', () => {
    const r = detectScript('这是我们的时间。我们说汉语。');
    expect(r.kind).toBe('sederhana');
    expect(scriptWarning(r)).toBeNull();
  });
  it('tradisional', () => {
    const r = detectScript('這是我們的時間。我們說漢語。');
    expect(r.kind).toBe('tradisional');
    expect(r.samples).toContain('這');
    expect(scriptWarning(r)).toContain('tradisional');
  });
  it('campuran', () => {
    expect(detectScript('这是我们的時間，說話').kind).toBe('campuran');
  });
  it('karakter netral saja → tidak jelas', () => {
    expect(detectScript('我很好。你呢？').kind).toBe('tidak-jelas');
  });
  it('satu karakter tradisional saja tidak memicu peringatan', () => {
    expect(scriptWarning(detectScript('我們好'))).toBeNull();
  });
});
