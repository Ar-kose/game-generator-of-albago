# AlbaGo AI Game Builder Agent — Tasarım Dokümanı

**Tarih:** 2026-05-13
**Durum:** Onaylandı
**Hedef:** Kullanıcının doğal dille anlattığı oyun fikrini, AlbaGo mobil runtime'ın çalıştırabileceği deklaratif `.albago-game.json` paketine çeviren, canlı kamera testi yapabilen interaktif AI agent sistemi.

---

## 1. Mimari Genel Bakış

```
[Kullanıcı] → [Next.js Web App (localhost)] → [Claude API] → [.albago-game.json]
                   ↓                              ↓
            [MediaPipe Pose]              [Validator Engine]
            [Motion Classifier]           [JSON Schema Check]
```

**3 ana modül:**
- **Web Arayüzü:** Sohbet + canlı kamera testi + paket görüntüleme
- **AI Agent Engine:** Claude API ile oyun paketi üretimi, validation
- **Motion Detection Engine:** Tarayıcıda MediaPipe Pose ile 8 hareketin sınıflandırılması

---

## 2. Teknoloji Seçimleri

| Katman | Teknoloji | Sebep |
|--------|-----------|-------|
| Framework | Next.js 14 (App Router) | Frontend + API routes tek projede |
| UI | React + Tailwind CSS | Hızlı geliştirme, responsive |
| Kamera | MediaPipe Pose (npm: @mediapipe/pose) | 33 body landmark, tarayıcıda çalışır |
| AI | Claude API (anthropic SDK) | Oyun paketi üretimi |
| State | React Context + useReducer | Test oturumu state yönetimi |
| Tip Güvenliği | TypeScript | JSON schema validasyonu için zorunlu |

---

## 3. Bileşen Detayları

### 3.1 Web Arayüzü — 3 Panelli Layout

```
┌──────────────────────────────────────────────────┐
│  Header: AlbaGo AI Game Builder                  │
├──────────────┬──────────────────┬────────────────┤
│ Sohbet       │ Canlı Test       │ Paket          │
│              │                  │                │
│ Prompt alanı │ Kamera görüntüsü │ JSON viewer    │
│ Mesaj geçmişi│ Body skeleton    │ Validation     │
│ Template     │ Countdown        │ Rapor          │
│ önerisi      │ Skor takibi      │ İndir butonu   │
│              │ Hareket göstergesi│                │
│              │ Test durumu      │                │
├──────────────┴──────────────────┴────────────────┤
│  Status Bar: Bağlantı durumu, session ID         │
└──────────────────────────────────────────────────┘
```

**Sohbet Paneli:**
- Prompt input + gönder butonu
- Mesaj geçmişi (kullanıcı + agent)
- Template eşleme önerisi ve onay butonu
- "Paketi Test Et" butonu

**Canlı Test Paneli:**
- Kamera aç/kapat
- MediaPipe iskelet overlay
- Body-in-frame göstergesi (yeşil/kırmızı)
- Countdown (3-2-1)
- Aktif hareket etiketi
- Canlı skor
- Test sonucu (PASS/FAIL)

**Paket Paneli:**
- JSON syntax-highlighted view
- Validation checklist (18 madde)
- Uyumluluk raporu
- İndir butonu (.albago-game.json)

### 3.2 AI Agent Engine

**Dosya:** `src/lib/agent.ts`

**Prompt mimarisi (Sistem promptu):**
```
Sen AlbaGo AI Game Builder Agent'sın.
Görevin, kullanıcının doğal dille anlattığı oyun fikrini 
AlbaGo mobil uygulamasının mevcut runtime motoruyla 
çalışabilecek deklaratif oyun paketine çevirmektir.

Kesin kurallar:
[Spec dokümanı Bölüm 18'deki kurallar]
```

**Akış:**
1. Kullanıcı promptu → Claude API'ye gönderilir
2. Claude template seçer, oyun kurallarını çıkarır
3. Dönen JSON parse edilir, schema validasyonu yapılır
4. Validasyon başarısızsa Claude'e hata gönderilir, düzeltme istenir (max 3 retry)
5. Başarılı paket state'e kaydedilir, test paneline iletilir

**Desteklenen template'ler:** SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE
**Desteklenen hareketler:** SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT, BAD_FORM, USER_OUT_OF_FRAME
**Kategoriler:** FUN, SPORT, EDUCATION

### 3.3 Motion Detection Engine

**Dosya:** `src/lib/motion-detector.ts`

**MediaPipe Pose entegrasyonu:**
- 33 body landmark (omuz, dirsek, bilek, kalça, diz, ayak bileği)
- Z-score normalizasyonu (vücut oranından bağımsız)
- Hareket başına landmark threshold tabloları

**Hareket Sınıflandırıcı:**

| Hareket | Algoritma |
|---------|-----------|
| SQUAT | Kalça Y < Diz Y (iniş), kalça-diz açısı < 70° |
| JUMPING_JACK | İki el bileği Y < omuz Y → iki el bileği Y > baş Y (zıplama fazı) |
| JUMP_ROPE | Ayak bileği Y değişimi + bilek dairesel hareketi |
| PLANK_HOLD | Omuz-dirsek-bilek dikey hizalama, kalça hizası |
| LEFT_HAND_HIT | Sol bilek X sağa kayması (yumruk atma hareketi) |
| RIGHT_HAND_HIT | Sağ bilek X sola kayması (yumruk atma hareketi) |
| BAD_FORM | Tanımlı formdan sapma, düzensiz landmark |
| USER_OUT_OF_FRAME | Pose confidence < 0.5 veya landmark sayısı < 25 |

**Test oturumu state machine:**
```
IDLE → BODY_CHECK → COUNTDOWN → PLAYING → COMPLETE
         ↓ (body lost)
      BODY_LOST → BODY_CHECK (reset countdown)
```

### 3.4 Validator Engine

**Dosya:** `src/lib/validator.ts`

**18 maddelik kalite kontrol checklist'i (Spec Bölüm 15):**

```typescript
const CHECKLIST = [
  "schemaVersion var",
  "packageType ALBAGO_GAME_PACKAGE",
  "template destekli",
  "category geçerli (FUN|SPORT|EDUCATION)",
  "orientation geçerli (PORTRAIT|LANDSCAPE|AUTO)",
  "cameraRequirement geçerli",
  "cover var",
  "cover public URL",
  "local:// yok",
  "file:// yok",
  "hareketler destekli",
  "scoring sınırlar içinde",
  "duration makul (15-300)",
  "body gate kamera oyunlarında var",
  "countdown var",
  "web preview test planı var",
  "mobil test planı var",
  "secret/token yok",
];
```

Her biri boolean döner. Hepsi `true` ise paket geçer.

---

## 4. Veri Akışı

```
1. User prompt → POST /api/generate → Claude API → ham JSON
2. Ham JSON → Validator (18 checks) → valid/invalid
3. Invalid → Claude API retry (hatalı alanla birlikte) → max 3x
4. Valid JSON → State (gamePackage) → Test paneline yüklenir
5. Kamera başlatılır → MediaPipe Pose → Motion Classifier
6. Oyun kuralları state machine'de çalışır
7. Test sonucu → sohbet paneline raporlanır
8. Kullanıcı onayı → indirme butonu aktif
9. Kullanıcı ret → yeni prompt ile düzeltme döngüsü
```

---

## 5. API Route Tasarımı

| Endpoint | Method | Görev |
|----------|--------|-------|
| `/api/generate` | POST | Claude API ile oyun paketi üret |
| `/api/validate` | POST | Paketi 18 maddelik checklist ile doğrula |
| `/api/health` | GET | Claude API bağlantı durumu |

---

## 6. Dosya Yapısı

```
AlbaPa/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Ana sayfa (3 panelli layout)
│   │   ├── layout.tsx            # Root layout
│   │   └── api/
│   │       ├── generate/route.ts # Oyun paketi üretme API
│   │       ├── validate/route.ts # Paket doğrulama API
│   │       └── health/route.ts   # Sağlık kontrolü
│   ├── components/
│   │   ├── ChatPanel.tsx         # Sohbet paneli
│   │   ├── TestPanel.tsx         # Canlı test paneli (kamera + hareket)
│   │   ├── PackagePanel.tsx      # JSON paket görüntüleyici
│   │   ├── ValidationChecklist.tsx # 18 maddelik checklist
│   │   └── MotionOverlay.tsx     # MediaPipe iskelet çizimi
│   ├── lib/
│   │   ├── agent.ts              # AI agent engine (Claude API)
│   │   ├── motion-detector.ts    # Hareket algılama (MediaPipe)
│   │   ├── validator.ts          # JSON schema + checklist validasyonu
│   │   ├── templates.ts          # Template tanımları ve kuralları
│   │   ├── motion-classifier.ts  # Landmark → hareket sınıflandırıcı
│   │   └── types.ts              # TypeScript tipleri
│   └── hooks/
│       ├── useGameSession.ts     # Oyun oturumu state yönetimi
│       └── useMotionDetection.ts # Hareket algılama hook'u
├── public/
│   └── mediapipe/                # MediaPipe WASM ve model dosyaları
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-05-13-albago-ai-game-builder-agent-design.md
├── .env.local                    # ANTHROPIC_API_KEY (gitignore)
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.js
```

---

## 7. Test Stratejisi

**Birim testleri:**
- Validator 18 checklist maddesi (tüm edge case'ler)
- Motion classifier her hareket için landmark verisiyle test
- Template kuralları her template için doğrulama

**Entegrasyon testleri:**
- Claude API → JSON parse → validator zinciri
- Kamera → MediaPipe → motion classifier zinciri
- UI → API → state güncelleme zinciri

**Canlı test senaryoları (manuel):**
1. "Meyve kesme oyunu yap" → FRUIT_SLASH paketi → kamera testi → skor doğrulanır
2. "Deve cüce oyunu yap" → SCENE_PLAY paketi → komut takibi
3. "Engelden kaçma oyunu yap" → DODGE_RUN paketi → lane sistemi
4. "Spor挑战 yap" → FIT_CHALLENGE paketi → egzersiz sırası

---

## 8. Sınırlamalar ve Riskler

| Risk | Mitigasyon |
|------|------------|
| MediaPipe WASM yükleme süresi | İlk yüklemede loading göster, cache'le |
| Claude API rate limit | Retry mekanizması, kullanıcıya bilgi |
| Kamera izni reddedilirse | Alternatif test modu (manuel doğrulama) |
| Hareket sınıflandırma hataları | Threshold kalibrasyonu, confidence threshold |
| JSON schema değişiklikleri | schemaVersion alanı, ileri uyumluluk |
