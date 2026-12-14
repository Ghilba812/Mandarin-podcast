import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Words } from './Words';

/** Kalimat aktif besar di bawah pemutar. Di mode Tulis disembunyikan sampai dicek. */
export function Caption() {
  const lesson = useApp((s) => s.lesson);
  const index = useApp((s) => s.index);
  const checked = useApp((s) => s.checked);
  const { mode, ansType } = useSettings();
  if (!lesson) return null;
  const line = lesson.lines[index];

  if (mode === 'tulis' && !checked)
    return (
      <div className="cap">
        <p className="tr">
          Kalimat {index + 1} dari {lesson.lines.length}. Dengarkan, lalu ketik {ansType === 'py' ? 'pinyin' : 'hanzi'}
          -nya. Tekan ↺ untuk mendengar lagi.
        </p>
      </div>
    );

  return (
    <div className="cap">
      <p className="zh">
        <Words line={line} />
      </p>
      <p className="tr">{line.tr}</p>
      {line.note && <p className="note">{line.note}</p>}
      {line.bad && <p className="note">Pecahan kata tidak cocok dengan kalimat, jadi arti per kata tidak ditampilkan.</p>}
    </div>
  );
}
