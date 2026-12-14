/** Antarmuka bersama semua pemutar media. TTS ditangani langsung oleh engine. */
export interface MediaAdapter {
  kind: 'youtube' | 'media';
  play(): void;
  pause(): void;
  /** Lompat ke detik `t`. */
  seek(t: number): void;
  /** Posisi saat ini, detik. */
  time(): number;
  /** Panjang media, detik (0 bila belum diketahui). */
  duration(): number;
  setRate(rate: number): void;
  destroy(): void;
}

export interface AdapterEvents {
  onPlaying: (playing: boolean) => void;
  onError?: (message: string) => void;
}
