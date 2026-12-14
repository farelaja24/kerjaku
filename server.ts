import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_IMAGE_HOST = 'lh3.googleusercontent.com';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ScanScheduleBody {
  imageBase64?: string;
  mimeType?: string;
  imageUrl?: string;
  targetMonthKey?: string;
}

const app = express();
app.use(express.json({ limit: '10mb' }));

app.post('/api/scan-schedule', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada server.',
      });
      return;
    }

    const body = req.body as ScanScheduleBody;
    const targetMonthKey =
      typeof body.targetMonthKey === 'string' && /^\d{4}-\d{2}$/.test(body.targetMonthKey)
        ? body.targetMonthKey
        : '2026-12';

    let base64Data = '';
    let mimeType = 'image/jpeg';

    if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
      const dataUrlMatch = body.imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1];
        base64Data = dataUrlMatch[2];
      } else {
        base64Data = body.imageBase64.trim();
        if (typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')) {
          mimeType = body.mimeType;
        }
      }
    } else if (typeof body.imageUrl === 'string' && body.imageUrl.trim().length > 0) {
      let parsed: URL;
      try {
        parsed = new URL(body.imageUrl);
      } catch {
        res.status(400).json({ error: 'URL gambar tidak valid.' });
        return;
      }

      if (parsed.protocol !== 'https:' || parsed.hostname !== ALLOWED_IMAGE_HOST) {
        res.status(400).json({ error: 'Host gambar tidak diizinkan.' });
        return;
      }

      const imgRes = await fetch(parsed.toString());
      if (!imgRes.ok) {
        res.status(502).json({ error: 'Gagal mengambil gambar jadwal dari URL.' });
        return;
      }
      const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(400).json({ error: 'Berkas yang diambil bukan gambar yang valid.' });
        return;
      }
      mimeType = contentType.split(';')[0].trim();
      const buffer = Buffer.from(await imgRes.arrayBuffer());
      base64Data = buffer.toString('base64');
    } else {
      res.status(400).json({ error: 'Unggah foto jadwal atau pilih foto contoh terlebih dahulu.' });
      return;
    }

    const prompt = `Analisis foto jadwal kerja / roster shift ini.
Ekstrak semua jadwal shift kerja yang terlihat untuk bulan target ${targetMonthKey} (jika tanggal atau bulan di foto tidak tertulis lengkap, petakan ke bulan ${targetMonthKey}).
Gunakan Bahasa Indonesia yang ringkas dan akurat:
- date: format YYYY-MM-DD
- title: contoh "Shift Pagi", "Shift Siang", atau "Shift Malam"
- shiftType: salah satu dari "pagi", "siang", "malam", atau "custom"
- startTime: format HH:MM (24 jam)
- endTime: format HH:MM (24 jam)
Jika ada shift malam melewati tengah malam, tetap catat startTime dan endTime dengan format HH:MM.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Ringkasan singkat hasil pindai foto jadwal dalam Bahasa Indonesia.',
            },
            shifts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING, description: 'Tanggal YYYY-MM-DD' },
                  title: { type: Type.STRING, description: 'Nama shift' },
                  shiftType: {
                    type: Type.STRING,
                    description: 'pagi, siang, malam, atau custom',
                  },
                  startTime: { type: Type.STRING, description: 'Jam masuk HH:MM' },
                  endTime: { type: Type.STRING, description: 'Jam pulang HH:MM' },
                },
                required: ['date', 'title', 'shiftType', 'startTime', 'endTime'],
              },
            },
          },
          required: ['summary', 'shifts'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Model tidak mengembalikan hasil analisis jadwal.' });
      return;
    }

    const parsedJson = JSON.parse(rawText) as {
      summary?: string;
      shifts?: Array<{
        date: string;
        title: string;
        shiftType: string;
        startTime: string;
        endTime: string;
      }>;
    };

    const validShifts = (parsedJson.shifts ?? [])
      .filter(
        (s) =>
          typeof s.date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
          typeof s.startTime === 'string' &&
          /^\d{2}:\d{2}$/.test(s.startTime) &&
          typeof s.endTime === 'string' &&
          /^\d{2}:\d{2}$/.test(s.endTime)
      )
      .slice(0, 31)
      .map((s) => ({
        date: s.date,
        title: (s.title || 'Shift Kerja').slice(0, 60),
        shiftType: ['pagi', 'siang', 'malam', 'custom'].includes(s.shiftType)
          ? (s.shiftType as 'pagi' | 'siang' | 'malam' | 'custom')
          : 'custom',
        startTime: s.startTime,
        endTime: s.endTime,
      }));

    res.json({
      summary: (
        parsedJson.summary ||
        `${validShifts.length} tanggal kerja terdeteksi dari foto jadwal.`
      ).slice(0, 200),
      shifts: validShifts,
    });
  } catch (error) {
    console.error('Scan schedule error:', error);
    const message = error instanceof Error ? error.message : 'Gagal menganalisis foto jadwal.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KerjaKu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
