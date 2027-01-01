# ChemAtlas

> **Bảng Tuần Hoàn 118 Nguyên Tố & Sổ Tay Hóa Học Tương Tác** · *Interactive Periodic Table & Chemistry Handbook*

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![KaTeX](https://img.shields.io/badge/KaTeX-Math-329894)](https://katex.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Open Source](https://img.shields.io/badge/Open_Source-Welcome-10B981?logo=opensourceinitiative&logoColor=white)](#tieng-viet)

**[Trang web chính thức / Live App (chematlas.ai.studio)](https://chematlas.ai.studio/)** · **[Hướng dẫn Android (APK/AAB)](./ANDROID_APP_GUIDE.md)**

[Tiếng Việt](#tieng-viet) · [English](#english)

### Screenshots / Ảnh chụp màn hình

**Desktop (Web / PWA)**

<table>
  <tr>
    <td width="50%">
      <img alt="ChemAtlas Desktop Screenshot 1" src="https://github.com/user-attachments/assets/1ab22753-9e65-4d31-a56e-90aa3814d308" width="100%" />
    </td>
    <td width="50%">
      <img alt="ChemAtlas Desktop Screenshot 2" src="https://github.com/user-attachments/assets/93de6752-8369-4a31-ac41-31a3c35a97fc" width="100%" />
    </td>
  </tr>
</table>

**Mobile (Android App / Mobile Web)**

<table>
  <tr>
    <td width="25%">
      <img alt="ChemAtlas Mobile Screenshot 1" src="https://github.com/user-attachments/assets/a29e45bc-bd2b-41d3-a6ea-a67e663c68bc" width="100%" />
    </td>
    <td width="25%">
      <img alt="ChemAtlas Mobile Screenshot 2" src="https://github.com/user-attachments/assets/f2602181-d8b4-4d73-badd-9f77b453df85" width="100%" />
    </td>
    <td width="25%">
      <img alt="ChemAtlas Mobile Screenshot 3" src="https://github.com/user-attachments/assets/ca1dc949-32e6-4ee6-8886-052353f73062" width="100%" />
    </td>
    <td width="25%">
      <img alt="ChemAtlas Mobile Screenshot 4" src="https://github.com/user-attachments/assets/576b05f6-f8ba-4820-b703-c259ecce9e65" width="100%" />
    </td>
  </tr>
</table>

---

<a id="tieng-viet"></a>
## Tiếng Việt

**ChemAtlas** là dự án **mã nguồn mở (open-source)** dưới giấy phép **MIT**, phát triển dưới dạng ứng dụng web (PWA) và di động Android giúp tra cứu bảng tuần hoàn 118 nguyên tố, cân bằng phương trình hóa học, tính toán theo phương trình (theo đúng trạng thái rắn/lỏng/khí/ion), ôn luyện công thức và trắc nghiệm. Thiết kế theo phong cách **Material You kết hợp Liquid Glass**, chuẩn dữ liệu **IUPAC / CIAAW 2024** và chương trình **GDPT 2018**.

Toàn bộ tính năng cốt lõi (dữ liệu 118 nguyên tố, font tiếng Việt & KaTeX offline, tính toán, cân bằng, phụ lục, flashcard và trắc nghiệm cơ bản) hoạt động **100% không cần mạng**.

### Tính năng chính

| Nhóm chức năng | Mô tả |
| --- | --- |
| **Bảng tuần hoàn 118 nguyên tố** | Chế độ xem theo phân loại, khối `s/p/d/f`, độ âm điện, nguồn gốc và **Nhiệt độ & Áp suất** (thanh trượt áp suất logarit `0,01–100 atm`). Đánh dấu ngoại lệ cấu hình electron (`‡`) và lọc nhanh theo chu kì / họ. |
| **Chi tiết nguyên tố (Element Inspector)** | Mô hình nguyên tử **Bohr** động, giản đồ **orbital** theo quy tắc Hund/Pauli (xử lí ngoại lệ Cr, Cu, Fe...), tính chất vật lí – hóa học và lịch sử khám phá. |
| **Sổ tay & So sánh** | Tra cứu, lọc, sắp xếp đa tiêu chí 118 nguyên tố và đặt cạnh để so sánh trực quan các thông số. |
| **Tra cứu chất 2D / 3D** | Tìm hợp chất theo tên tiếng Việt/Anh, công thức, PubChem CID hoặc số CAS; xem **cấu trúc 2D**, **mô hình 3D tương tác** (Cầu & Que, CPK), tóm tắt Wikipedia và **lưu chất yêu thích ngoại tuyến**. |
| **Cân bằng & Tính toán theo phương trình** | Hỗ trợ ngoặc lồng, phức chất, muối ngậm nước (`·`) và phương trình ion (`Fe^2+`, `Cr2O7^2-`, bảo toàn điện tích). Cột thể tích **tự động theo trạng thái**: khí (`V = n · Vₘ`), rắn/lỏng (`V = m / D`), ion/dung dịch (`V = n / Cₘ`). Hỗ trợ tìm chất dư/hết và tab **Tùy chỉnh T, P** (thanh trượt logarit `0,01–100 atm`, `Vₘ = RT/P`, cảnh báo khí thực khi `P ≥ 10 atm` hoặc `T ≤ -100°C`). |
| **Máy tính & Công thức** | Tính phân tử khối `M`, nồng độ `C%`, `Cₘ`, pha loãng, quy đổi đơn vị áp suất và thư viện công thức hiển thị bằng **KaTeX** offline. |
| **Luyện tập** | Flashcard, trắc nghiệm cơ bản offline, ôn lại câu làm sai lưu trên `localStorage`. *(Tùy chọn)* Chế độ **Tạo bằng AI** thông qua backend Express bảo vệ `GEMINI_API_KEY`. |
| **Phụ lục A–I** | Dãy hoạt động hóa học kim loại, bảng tính tan, gốc acid, quy luật tuần hoàn, điện hóa, pH, nhận biết và quy đổi áp suất. |
| **Cá nhân hóa & In ấn** | Song ngữ **VI / EN**, chế độ **Tự động / Sáng / Tối**, **8 bảng màu Material You** (hỗ trợ **Dynamic Color** theo hình nền Android 12+), font tiếng Việt đóng gói sẵn offline (`Bricolage Grotesque`, `Be Vietnam Pro`, `JetBrains Mono`) và xuất PDF / in khổ **A4 nằm ngang**. |

### Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons, KaTeX
- **Font offline:** `@fontsource/bricolage-grotesque`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`
- **PWA & Mobile:** `vite-plugin-pwa`, Capacitor (`app.chematlas.periodic`)
- **Backend tùy chọn (cho AI Quiz):** Express + `@google/genai` (`server.ts`, CORS sẵn sàng, endpoint `GET /api/health`)

### Cài đặt & chạy cục bộ

Yêu cầu **Node.js 20+** (hoặc 22 LTS) và `npm`.

```bash
# 1. Tải mã nguồn
git clone https://github.com/Tuan1-2-3/ChemAtlas---Your-powerful-periodic-table.git
cd ChemAtlas---Your-powerful-periodic-table

# 2. Cài đặt thư viện
npm install

# 3. (Tùy chọn) Tạo file biến môi trường nếu muốn bật tính năng Tạo đề bằng AI
cp .env.example .env
# Mở .env và điền GEMINI_API_KEY, APP_URL của bạn

# 4. Chạy môi trường phát triển (mặc định http://localhost:3000)
npm run dev
```

### Các lệnh thường dùng

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Chạy dev server Express + Vite ở cổng `3000` |
| `npm run build` | Đóng gói bản production web vào thư mục `dist/` |
| `npm run build:android` | Build web và đồng bộ sang dự án Android (`vite build && npx cap sync android`) |
| `npm run start` | Chạy server production (`node server.ts`) |
| `npm run preview` | Xem trước bản build tĩnh cục bộ |
| `npm run lint` | Kiểm tra kiểu dữ liệu TypeScript (`tsc --noEmit`) |
| `npm test` | Chạy toàn bộ bộ kiểm thử đơn vị (`src/utils/*.test.ts` & `server/*.test.ts`) |
| `npm run check` | Chạy đồng thời kiểm tra kiểu, kiểm thử đơn vị và đóng gói production |

### Kiểm thử (Unit Tests)

Dự án có sẵn bộ kiểm thử đơn vị sử dụng `node:test` cho cân bằng phương trình, tính toán hóa học (bao gồm thể tích theo trạng thái và `PV = nRT`), tra cứu hợp chất & mô hình 3D, quy đổi nhiệt độ/áp suất logarit, dữ liệu 118 nguyên tố, ôn tập trắc nghiệm, SEO, in ấn và bảo mật server:

```bash
npm test
```

### Đóng gói Android (APK & AAB)

Dự án đã cấu hình sẵn `capacitor.config.json` (ID: `app.chematlas.periodic`) và workflow tự động **GitHub Actions** (`.github/workflows/build-android.yml`):

1. **Cách nhanh nhất (không cần cài Android Studio):** Sau khi đưa mã nguồn lên GitHub, vào tab **Actions → Build Android APK / AAB (ChemAtlas)** → chờ chạy xong và tải **`ChemAtlas-debug.apk`** trong mục **Artifacts**.
2. **Đóng gói cục bộ hoặc phát hành CH Play (`.aab`):** Xem chi tiết đầy đủ từng bước trong [`ANDROID_APP_GUIDE.md`](./ANDROID_APP_GUIDE.md).

> **Lưu ý bảo mật:** File `.gitignore` đã loại trừ sẵn `.env*`, `*.jks`, `*.keystore` và `android/key.properties`. Tuyệt đối không đưa `GEMINI_API_KEY` hay file khóa ký ứng dụng lên GitHub hoặc nhúng vào mã nguồn frontend/APK.

### Đóng góp (Contributing)

ChemAtlas là dự án **mã nguồn mở hoàn toàn (MIT)** — bạn cứ **thoải mái fork, sử dụng, tùy biến, chia sẻ hoặc mở Pull Request** mà không cần ngại gì cả. Mọi đóng góp về dữ liệu khoa học, sửa lỗi tính toán, bản dịch tiếng Việt/Anh hay tối ưu giao diện đều rất được hoan nghênh:

1. **Fork** kho mã nguồn này.
2. Tạo nhánh mới (`git checkout -b feat/ten-tinh-nang`).
3. Thực hiện chỉnh sửa và chạy kiểm tra trước khi gửi:
   ```bash
   npm run check
   ```
4. Commit thay đổi và mở **Pull Request** mô tả ngắn gọn nội dung.

### Giấy phép

Phát hành theo [Giấy phép MIT](./LICENSE) — tự do sử dụng, chỉnh sửa, fork và phân phối lại (chỉ cần giữ lại thông báo bản quyền).

---

<a id="english"></a>
## English

**ChemAtlas** is a free and **open-source** project (MIT License) available as a bilingual Progressive Web App (PWA) and Android app for exploring the 118-element periodic table, balancing chemical equations (including ionic equations), performing state-aware stoichiometry, calculating solution quantities, reviewing KaTeX formulas, and practicing with quizzes. Designed with **Material You + Liquid Glass** aesthetics, following **IUPAC / CIAAW 2024** standards and Vietnam's **GDPT 2018** curriculum.

All core features (118-element dataset, offline Vietnamese & math fonts, stoichiometry, balancing, calculators, appendices, flashcards, and standard quizzes) work **100% offline**.

### Key Features

| Module | Highlights |
| --- | --- |
| **118-Element Periodic Table** | Views for category, `s/p/d/f` blocks, electronegativity, origin, and **Temperature & Pressure** (logarithmic pressure slider `0.01–100 atm`). Marks electron configuration exceptions (`‡`) and supports period/series filtering. |
| **Element Inspector** | Interactive **Bohr** atomic model, **orbital diagrams** respecting Hund/Pauli rules (with Cr, Cu, Fe exceptions), physical/chemical properties, and discovery notes. |
| **Handbook & Compare** | Multi-criteria search, filtering, sorting across all 118 elements, and side-by-side comparison. |
| **2D / 3D Compound Lookup** | Search compounds by VI/EN name, formula, PubChem CID, or CAS number; inspect **2D structures**, **interactive 3D models** (Ball & Stick, CPK), Wikipedia summaries, and **offline favorites**. |
| **Equation Balancer & Stoichiometry** | Handles nested parentheses, complexes, hydrates (`·`), and ionic equations with charge conservation (`Fe^2+`, `Cr2O7^2-`). Volume is **automatically state-aware**: gas (`V = n · Vₘ`), pure solid/liquid (`V = m / D`), ion/aqueous (`V = n / Cₘ`). Includes limiting/excess reagent mode and a **Custom T, P** tab (`0.01–100 atm` log slider, `Vₘ = RT/P`, non-ideal warnings at `P ≥ 10 atm` or `T ≤ -100°C`). |
| **Calculators & Formulas** | Molar mass `M`, mass percent `C%`, molarity `Cₘ`, dilution, pressure unit converter, and an offline **KaTeX** formula library. |
| **Practice** | Flashcards, offline standard quizzes, and missed-question review stored in `localStorage`. *(Optional)* **AI Quiz** generation via the Express backend using `GEMINI_API_KEY`. |
| **Appendices A–I** | Metal activity series, solubility table, acid radicals, periodic trends, electrochemistry, pH, qualitative tests, and pressure conversion. |
| **Theming & Printing** | **VI / EN** toggle, **System / Light / Dark** modes, **8 Material You palettes** (plus **Android 12+ Dynamic Color**), bundled offline fonts (`Bricolage Grotesque`, `Be Vietnam Pro`, `JetBrains Mono`), and **A4 landscape** print/PDF export. |

### Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons, KaTeX
- **Offline Fonts:** `@fontsource/bricolage-grotesque`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`
- **PWA & Mobile:** `vite-plugin-pwa`, Capacitor (`app.chematlas.periodic`)
- **Optional Backend (AI Quiz):** Express + `@google/genai` (`server.ts`, CORS enabled, `GET /api/health`)

### Local Setup

Requires **Node.js 20+** (or 22 LTS) and `npm`.

```bash
# 1. Clone the repository
git clone https://github.com/Tuan1-2-3/ChemAtlas---Your-powerful-periodic-table.git
cd ChemAtlas---Your-powerful-periodic-table

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables for server-side AI Quiz
cp .env.example .env
# Edit .env with your GEMINI_API_KEY and APP_URL

# 4. Start the development server (http://localhost:3000)
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run Express + Vite dev server on port `3000` |
| `npm run build` | Build production web bundle into `dist/` |
| `npm run build:android` | Build web app and sync with Capacitor Android (`vite build && npx cap sync android`) |
| `npm run start` | Start production server (`node server.ts`) |
| `npm run preview` | Preview built static output locally |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |
| `npm test` | Run all unit test suites (`src/utils/*.test.ts` & `server/*.test.ts`) |
| `npm run check` | Run type check, unit tests, and production build together |

### Testing

Unit tests use Node's built-in test runner (`node:test`) covering equation balancing, stoichiometry (state-aware volumes & `PV = nRT`), compound lookup & 3D geometry, logarithmic pressure/temperature math, the 118-element dataset, quiz review, SEO integrity, print helpers, and server security:

```bash
npm test
```

### Android Packaging (APK & AAB)

The repository includes `capacitor.config.json` (`app.chematlas.periodic`) and a ready-to-use **GitHub Actions** workflow (`.github/workflows/build-android.yml`):

1. **Fastest option (no Android Studio needed):** Push this repository to GitHub, open **Actions → Build Android APK / AAB (ChemAtlas)**, and download **`ChemAtlas-debug.apk`** from **Artifacts** once green.
2. **Local build or Google Play release (`.aab`):** Follow the complete walkthrough in [`ANDROID_APP_GUIDE.md`](./ANDROID_APP_GUIDE.md) *(Vietnamese)*.

> **Security note:** `.gitignore` already excludes `.env*`, `*.jks`, `*.keystore`, and `android/key.properties`. Never commit `GEMINI_API_KEY` or signing keystores to GitHub, and never embed API keys in frontend or APK bundles.

### Contributing

ChemAtlas is **100% open-source (MIT)** — feel completely free to **fork, use, customize, redistribute, or open a Pull Request**. Contributions of all sizes—scientific data fixes, calculation improvements, VI/EN translations, or UI polish—are warmly welcome:

1. **Fork** the repository.
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Verify your changes locally:
   ```bash
   npm run check
   ```
4. Commit and open a **Pull Request** describing what changed.

### License

Distributed under the [MIT License](./LICENSE) — free to use, modify, fork, and redistribute (just keep the copyright notice).
