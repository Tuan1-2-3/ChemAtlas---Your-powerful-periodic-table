# Hướng dẫn Toàn diện Tạo App Android (APK & AAB) cho ChemAtlas

Tài liệu này tổng hợp đầy đủ mọi thành phần, cấu hình đã chuẩn bị sẵn trong dự án và quy trình từng bước để bạn đóng gói **ChemAtlas** thành ứng dụng Android chạy **offline hoàn chỉnh** (bằng **Capacitor**), cài thử trực tiếp bằng file **APK** hoặc phát hành lên **Google Play (CH Play)** bằng file **AAB**.

---

## 0. Cách nhanh nhất cho người dùng Google AI Studio + GitHub (Không cần cài Android Studio)

Nếu bạn đang làm việc trên **Google AI Studio** và đã đồng bộ với **GitHub**, dự án đã có sẵn file tự động hóa **`.github/workflows/build-android.yml`**:

1. **Đồng bộ / Push code** từ Google AI Studio lên kho GitHub của bạn (nhớ kiểm tra có đủ các file mới như `.github/workflows/build-android.yml`, `capacitor.config.json`, `vite.config.ts`...).
2. Mở kho GitHub trên trình duyệt (điện thoại hay máy tính đều được) → vào tab **Actions**.
3. Chọn workflow **Build Android APK / AAB (ChemAtlas)**:
   - Mỗi lần bạn push lên nhánh `main` / `master`, GitHub sẽ tự động chạy build (~2–3 phút).
   - Hoặc bạn bấm nút **Run workflow** bất cứ lúc nào (mặc định trỏ sẵn máy chủ AI tới `https://chematlas.ai.studio`, bạn có thể ghi đè `api_base_url` nếu tự triển khai server riêng).
4. Khi chạy xong (dấu tích xanh ✅), cuộn xuống mục **Artifacts** → bấm tải **`ChemAtlas-Android-...`** → giải nén sẽ thấy file **`ChemAtlas-debug.apk`**.
5. Mở file `.apk` trên điện thoại Android để cài trực tiếp (chọn *Cho phép cài từ nguồn này / Chrome / Files* nếu Android hỏi).

> **Muốn xuất bản release hoặc `.aab` lên CH Play bằng GitHub Actions?** Vào GitHub Repo → **Settings → Secrets and variables → Actions** và thêm 4 secret: `ANDROID_KEYSTORE_BASE64` (file `.jks` mã hóa base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Khi chạy `Run workflow` tích chọn `build_release`, GitHub sẽ xuất luôn `ChemAtlas-release.apk` và `ChemAtlas-release.aab`.

---

## 1. Những gì đã được cấu hình sẵn trong mã nguồn

Dự án **ChemAtlas** đã được chuẩn bị sẵn các phần nền tảng để khi đóng gói Android không gặp lỗi vặt:

- **`capacitor.config.json`**: Khai báo sẵn:
  - `appId`: `app.chematlas.periodic` *(bạn có thể đổi trước khi xuất bản CH Play nếu muốn)*
  - `appName`: `ChemAtlas`
  - `webDir`: `dist`
  - `server.androidScheme`: `https` *(giúp `localStorage`, Service/Origin bảo mật hoạt động ổn định trong WebView)*
- **Vùng an toàn màn hình tràn viền (Android 14 / 15 Edge-to-Edge)**:
  - `index.html` đã bật `viewport-fit=cover`.
  - `src/index.css` & `src/App.tsx` đã cộng khoảng đệm `env(safe-area-inset-top)` và `env(safe-area-inset-bottom)` để thanh trạng thái và thanh cử chỉ Android không che mất thanh điều hướng.
- **Tự động tắt Service Worker khi chạy trong APK (`src/main.tsx` + `src/utils/platform.ts`)**:
  - Trên trình duyệt web (PWA), Service Worker vẫn đăng ký bình thường để lưu offline.
  - Khi chạy bên trong vỏ ứng dụng Capacitor Android, app tự động bỏ qua `registerSW()` vì toàn bộ mã nguồn, dữ liệu 118 nguyên tố và font KaTeX đã nằm sẵn trong file APK.
- **Nhận diện & Bộ biểu tượng (Icons) sẵn sàng**:
  - `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/pwa-192x192.png`, `public/icon.svg` đã đồng bộ tên **ChemAtlas** trong `vite.config.ts` và `index.html`.
- **Hỗ trợ gọi máy chủ AI từ APK (mặc định `https://chematlas.ai.studio` & CORS trong `server.ts`)**:
  - Tất cả tính năng cốt lõi (Bảng 118 nguyên tố, Sổ tay, So sánh, Cân bằng phương trình, Máy tính hóa học, Công thức, Phụ lục, Flashcard, Trắc nghiệm cơ bản offline) chạy **100% không cần mạng**.
  - Các tính năng AI (tóm tắt hợp chất & tạo đề trắc nghiệm AI) trên APK mặc định kết nối tới `https://chematlas.ai.studio` (có thể ghi đè bằng `VITE_API_BASE_URL` lúc build). Khi mất mạng, app tự động hiển thị dữ liệu gốc từ PubChem/Wikipedia hoặc cho phép chuyển sang trắc nghiệm offline.
- **Cầu nối In / Xuất PDF (`src/utils/platform.ts` & `PrintModal.tsx`)**:
  - `PrintModal` tự kiểm tra `window.AndroidPrint?.print()` trước khi gọi `window.print()`, sẵn sàng kết nối với `PrintManager` của Android (xem Mục 5).

---

## 2. Phần mềm cần cài trên máy tính cá nhân

Trước khi bắt đầu trên máy Windows / macOS / Linux của bạn, hãy chuẩn bị:

1. **Node.js (khuyên dùng v20 LTS hoặc v22 LTS)** kèm `npm`.
2. **JDK 17 hoặc JDK 21** (Android Studio bản mới thường đi kèm sẵn JetBrains Runtime JDK 17/21).
3. **Android Studio** (bản mới nhất từ [developer.android.com/studio](https://developer.android.com/studio)):
   - Mở **Android Studio → Settings / SDK Manager** và cài:
     - **Android SDK Platform 35** (Android 15 — bắt buộc cho ứng dụng mới lên CH Play).
     - **Android SDK Build-Tools 35.x**.
     - **Android SDK Platform-Tools** (cung cấp lệnh `adb` để cài và debug qua cáp USB).
     - *(Tùy chọn)* **Android Emulator** nếu bạn không thử trực tiếp trên điện thoại thật.
4. **Biến môi trường** *(nếu chạy lệnh Gradle từ Terminal)*:
   - Windows: đặt `ANDROID_HOME` trỏ tới `C:\Users\<TenBan>\AppData\Local\Android\Sdk` và thêm `%ANDROID_HOME%\platform-tools` vào `PATH`.
   - macOS/Linux:
     ```bash
     export ANDROID_HOME="$HOME/Library/Android/sdk" # macOS (Linux: $HOME/Android/Sdk)
     export PATH="$PATH:$ANDROID_HOME/platform-tools"
     ```

---

## 3. Khởi tạo dự án Android lần đầu với Capacitor

Tải mã nguồn dự án về máy tính, mở Terminal tại thư mục gốc dự án và chạy lần lượt các lệnh sau:

```bash
# 1. Cài dependencies web của dự án
npm install

# 2. Cài Capacitor lõi và công cụ Android (chỉ cần chạy 1 lần)
npm install @capacitor/core @capacitor/app
npm install -D @capacitor/cli @capacitor/android

# 3. Build web bản production (tạo thư mục dist/)
npm run build

# 4. Tạo thư mục native android/ theo cấu hình trong capacitor.config.json
npx cap add android

# 5. Đồng bộ web build và plugin vào thư mục android/
npx cap sync android
```

> **Mẹo về sau:** Mỗi khi bạn sửa code React/CSS/dữ liệu web, chỉ cần chạy lại `npm run build:android` (tương đương `vite build && npx cap sync android`).

---

## 4. Tạo Icon Adaptive & Màn hình chờ (Splash Screen) tự động

Dự án đã có sẵn ảnh độ phân giải cao `public/pwa-512x512.png`. Bạn có thể dùng công cụ chính chủ của Capacitor để tự sinh toàn bộ các kích thước icon Android (`mdpi` → `xxxhdpi`, `adaptive-icon`) và màn hình chờ:

```bash
# Cài công cụ tạo asset (1 lần)
npm install -D @capacitor/assets

# Tạo thư mục assets/ nguồn cho @capacitor/assets (hoặc copy từ public/)
mkdir -p assets
cp public/pwa-512x512.png assets/icon-only.png
cp public/pwa-maskable-512x512.png assets/icon-foreground.png
cp public/pwa-512x512.png assets/splash.png
cp public/pwa-512x512.png assets/splash-dark.png

# Sinh toàn bộ icon & splash vào android/app/src/main/res/
npx capacitor-assets generate --android --iconBackgroundColor '#0f766e' --splashBackgroundColor '#eef3f9' --splashBackgroundColorDark '#090f1d'
```

*(Nếu trên Windows không dùng lệnh `cp`, bạn chỉ cần copy thủ công 2 file `public/pwa-512x512.png` và `public/pwa-maskable-512x512.png` vào thư mục `assets/` rồi đổi tên như trên).*

---

## 5. Tùy chỉnh Native Android quan trọng cho ChemAtlas

Sau khi có thư mục `android/`, bạn nên bổ sung **2 đoạn nhỏ** dưới đây để trải nghiệm trên điện thoại mượt như app thuần:

### A. Xử lý nút Back vật lý của Android (`src/main.tsx` hoặc `src/App.tsx`)

Cài `@capacitor/app` (đã có ở bước 3) và thêm đoạn lắng nghe `backButton` khi chạy native để bấm Back không làm thoát app đột ngột nếu còn lịch sử hoặc có thể thoát gọn ở màn chính:

```ts
import { App as CapApp } from '@capacitor/app';
import { isCapacitorNative } from './utils/platform';

if (isCapacitorNative()) {
  CapApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      CapApp.exitApp();
    }
  });
}
```

### B. Kích hoạt In / Xuất PDF trong Android WebView (`MainActivity.java`)

Android WebView mặc định bỏ qua `window.print()`. *(Lưu ý: nếu bạn build qua GitHub Actions mục 0 thì phần này đã được tự động chèn sẵn).* Nếu tự build trên máy tính, bạn mở file:
`android/app/src/main/java/app/chematlas/periodic/MainActivity.java`

và thay bằng nội dung sau:

```java
package app.chematlas.periodic;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final String THEME_PREFS = "chematlas_theme";
    private static final String KEY_BG_HEX = "bg_hex";
    private static final String KEY_IS_DARK = "is_dark";

    private volatile int safeTopDp = 0;
    private volatile int safeBottomDp = 0;

    @Override
    @SuppressWarnings("deprecation")
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }

        boolean systemDark =
            (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        SharedPreferences prefs = getSharedPreferences(THEME_PREFS, MODE_PRIVATE);
        boolean savedDark = prefs.getBoolean(KEY_IS_DARK, systemDark);
        String defaultHex = savedDark ? "#090f1d" : "#eef3f9";
        String savedHex = prefs.getString(KEY_BG_HEX, defaultHex);
        applyWindowSurface(savedHex, savedDark, false);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new AndroidPrintBridge(this, webView), "AndroidPrint");
            webView.addJavascriptInterface(new AndroidSystemUIBridge(this), "AndroidSystemUI");

            View contentView = findViewById(android.R.id.content);
            if (contentView != null) {
                ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                    Insets topInsets = windowInsets.getInsets(
                        WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()
                    );
                    Insets navInsets = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars());
                    float density = getResources().getDisplayMetrics().density;
                    if (density <= 0f) density = 1f;
                    safeTopDp = Math.round(topInsets.top / density);
                    safeBottomDp = Math.round(navInsets.bottom / density);
                    view.setPadding(0, 0, 0, 0);
                    injectSafeAreaInsets(webView);
                    return windowInsets;
                });
                ViewCompat.requestApplyInsets(contentView);
            }
            notifyMaterialYouPaletteChanged(webView);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            View contentView = findViewById(android.R.id.content);
            if (contentView != null) {
                ViewCompat.requestApplyInsets(contentView);
            }
            WebView webView = this.bridge.getWebView();
            injectSafeAreaInsets(webView);
            notifyMaterialYouPaletteChanged(webView);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            notifyMaterialYouPaletteChanged(this.bridge.getWebView());
        }
    }

    private void applyStatusBarAppearance(boolean isDark) {
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }
    }

    private void applyWindowSurface(String hexColor, boolean isDark, boolean persist) {
        applyStatusBarAppearance(isDark);
        if (hexColor == null || !hexColor.matches("^#[0-9a-fA-F]{6}$")) {
            return;
        }
        try {
            int color = Color.parseColor(hexColor);
            getWindow().getDecorView().setBackgroundColor(color);
            View contentView = findViewById(android.R.id.content);
            if (contentView != null) {
                contentView.setBackgroundColor(color);
            }
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().setBackgroundColor(color);
            }
            if (persist) {
                getSharedPreferences(THEME_PREFS, MODE_PRIVATE)
                    .edit()
                    .putString(KEY_BG_HEX, hexColor)
                    .putBoolean(KEY_IS_DARK, isDark)
                    .apply();
            }
        } catch (IllegalArgumentException ignored) {
            // Ignore malformed hex colors
        }
    }

    private void injectSafeAreaInsets(WebView webView) {
        final String js = String.format(
            Locale.US,
            "(function(){var r=document.documentElement;if(r){r.style.setProperty('--native-safe-top','%dpx');r.style.setProperty('--native-safe-bottom','%dpx');}})();",
            safeTopDp,
            safeBottomDp
        );
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void notifyMaterialYouPaletteChanged(WebView webView) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return;
        }
        webView.post(() -> webView.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('chematlas:native-palette-change'));",
            null
        ));
    }

    private String readSystemColorHex(int resId) {
        try {
            int color = ContextCompat.getColor(this, resId);
            return String.format(Locale.US, "#%06x", color & 0xFFFFFF);
        } catch (Exception ignored) {
            return null;
        }
    }

    private void appendSystemColor(StringBuilder sb, String key, int resId) {
        String hex = readSystemColorHex(resId);
        if (hex == null) return;
        if (sb.length() > 1) {
            sb.append(',');
        }
        sb.append('"').append(key).append("\":\"").append(hex).append('"');
    }

    private String getMaterialYouColorsJson() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return "";
        }
        StringBuilder sb = new StringBuilder("{");
        appendSystemColor(sb, "a1_100", android.R.color.system_accent1_100);
        appendSystemColor(sb, "a1_200", android.R.color.system_accent1_200);
        appendSystemColor(sb, "a1_500", android.R.color.system_accent1_500);
        appendSystemColor(sb, "a1_600", android.R.color.system_accent1_600);
        appendSystemColor(sb, "a1_700", android.R.color.system_accent1_700);
        appendSystemColor(sb, "a1_900", android.R.color.system_accent1_900);
        appendSystemColor(sb, "a2_100", android.R.color.system_accent2_100);
        appendSystemColor(sb, "a2_200", android.R.color.system_accent2_200);
        appendSystemColor(sb, "a2_500", android.R.color.system_accent2_500);
        appendSystemColor(sb, "a2_700", android.R.color.system_accent2_700);
        appendSystemColor(sb, "a3_200", android.R.color.system_accent3_200);
        appendSystemColor(sb, "a3_400", android.R.color.system_accent3_400);
        appendSystemColor(sb, "a3_600", android.R.color.system_accent3_600);
        appendSystemColor(sb, "n1_10", android.R.color.system_neutral1_10);
        appendSystemColor(sb, "n1_50", android.R.color.system_neutral1_50);
        appendSystemColor(sb, "n1_100", android.R.color.system_neutral1_100);
        appendSystemColor(sb, "n1_200", android.R.color.system_neutral1_200);
        appendSystemColor(sb, "n1_800", android.R.color.system_neutral1_800);
        appendSystemColor(sb, "n1_900", android.R.color.system_neutral1_900);
        appendSystemColor(sb, "n1_1000", android.R.color.system_neutral1_1000);
        appendSystemColor(sb, "n2_50", android.R.color.system_neutral2_50);
        appendSystemColor(sb, "n2_100", android.R.color.system_neutral2_100);
        appendSystemColor(sb, "n2_200", android.R.color.system_neutral2_200);
        appendSystemColor(sb, "n2_700", android.R.color.system_neutral2_700);
        appendSystemColor(sb, "n2_800", android.R.color.system_neutral2_800);
        appendSystemColor(sb, "n2_900", android.R.color.system_neutral2_900);
        sb.append("}");
        return sb.toString();
    }

    private static class AndroidSystemUIBridge {
        private final MainActivity activity;

        AndroidSystemUIBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public void setStatusBarStyle(boolean isDark) {
            activity.runOnUiThread(() -> activity.applyStatusBarAppearance(isDark));
        }

        @JavascriptInterface
        public void setWindowBackgroundColor(String hexColor, boolean isDark) {
            activity.runOnUiThread(() -> activity.applyWindowSurface(hexColor, isDark, true));
        }

        @JavascriptInterface
        public int getSafeAreaTopDp() {
            return activity.safeTopDp;
        }

        @JavascriptInterface
        public int getSafeAreaBottomDp() {
            return activity.safeBottomDp;
        }

        @JavascriptInterface
        public boolean isMaterialYouSupported() {
            return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        }

        @JavascriptInterface
        public String getMaterialYouColorsJson() {
            return activity.getMaterialYouColorsJson();
        }
    }

    private static class AndroidPrintBridge {
        private final Context context;
        private final WebView webView;

        AndroidPrintBridge(Context context, WebView webView) {
            this.context = context;
            this.webView = webView;
        }

        @JavascriptInterface
        public void print() {
            webView.post(() -> {
                PrintManager printManager = (PrintManager) context.getSystemService(Context.PRINT_SERVICE);
                if (printManager != null) {
                    PrintDocumentAdapter printAdapter = webView.createPrintDocumentAdapter("ChemAtlas-Bang-Tuan-Hoan");
                    PrintAttributes attributes = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape())
                        .build();
                    printManager.print("ChemAtlas Document", printAdapter, attributes);
                }
            });
        }
    }
}
```

> Khi bấm nút **In / Xuất PDF** trong ChemAtlas trên điện thoại Android, hộp thoại hệ thống Android sẽ hiện ra với khổ **A4 nằm ngang**, cho phép lưu thành file PDF hoặc gửi thẳng tới máy in.

### C. Quyền Internet trong `AndroidManifest.xml`

Capacitor mặc định đã thêm `<uses-permission android:name="android.permission.INTERNET" />` trong `android/app/src/main/AndroidManifest.xml`.
- Nếu bạn chỉ muốn app chạy **100% offline** (không gọi AI Quiz và không tải Google Fonts), app vẫn hoạt động bình thường với font hệ thống dự phòng.
- Nếu muốn tải Google Fonts đẹp hoặc dùng **Tạo bằng AI**, hãy giữ nguyên quyền `INTERNET`.

---

## 6. Chạy thử trên điện thoại thật hoặc máy ảo

### Cách 1: Mở bằng Android Studio (Khuyên dùng)

```bash
npx cap open android
```

1. Chờ Android Studio tải và đồng bộ Gradle lần đầu xong (mất ~1–3 phút).
2. Bật **Chế độ nhà phát triển (Developer Options) → Gỡ lỗi USB (USB Debugging)** trên điện thoại Android rồi cắm cáp vào máy tính (hoặc chọn máy ảo Emulator trên thanh công cụ).
3. Bấm nút **Run (▶)** để cài đặt và chạy trực tiếp ChemAtlas lên máy.

### Cách 2: Chạy nhanh bằng dòng lệnh

```bash
npx cap run android
```

---

## 7. Kết nối tính năng "Tạo bằng AI" cho bản APK (Tùy chọn)

File APK chạy trực tiếp trên điện thoại người dùng, nên **không bao giờ được nhúng `GEMINI_API_KEY` vào mã nguồn frontend hay file APK** (vì người khác có thể giải nén APK để lấy trộm khóa).

Để tính năng **Tạo bằng AI** hoạt động trong app Android:

1. **Deploy phần backend (`server.ts`)** lên một máy chủ HTTPS (ví dụ: **Google Cloud Run**, **Render**, **Railway**, hoặc VPS riêng) và gắn biến môi trường `GEMINI_API_KEY` trên máy chủ đó.
2. Kiểm tra máy chủ đã chạy ổn chưa bằng cách mở trình duyệt vào:
   `https://ten-mien-server-cua-ban.com/api/health`
   → Trả về `{"ok":true,"service":"chematlas-api"}` là đạt.
3. Khi đóng gói APK trên máy tính, truyền URL máy chủ đó vào `VITE_API_BASE_URL` lúc build:
   - **macOS / Linux:**
     ```bash
     VITE_API_BASE_URL="https://ten-mien-server-cua-ban.com" npm run build:android
     ```
   - **Windows PowerShell:**
     ```powershell
     $env:VITE_API_BASE_URL="https://ten-mien-server-cua-ban.com"
     npm run build:android
     ```
   *(Hoặc tạo file `.env.production.local` chứa dòng `VITE_API_BASE_URL="https://ten-mien-server-cua-ban.com"` trước khi chạy `npm run build:android`).*

> **Mặc định sẵn sàng:** Khi không truyền `VITE_API_BASE_URL`, bản Android APK tự động dùng `https://chematlas.ai.studio` cho các tính năng AI (tóm tắt hợp chất & trắc nghiệm AI) mà không cần cấu hình thủ công trong ứng dụng.

---

## 8. Ký Keystore & Xuất file APK (cài trực tiếp) / AAB (đăng CH Play)

### Bước 1: Tạo khóa ký ứng dụng (Keystore `.jks`) — chỉ làm 1 lần duy nhất

```bash
keytool -genkey -v -keystore chematlas-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias chematlas
```

> **CỰC KỲ QUAN TRỌNG:** Hãy sao lưu file `chematlas-release.jks` cùng mật khẩu ở nơi an toàn (Google Drive cá nhân / USB / password manager). Nếu làm mất file này, bạn sẽ **không thể cập nhật bản mới** cho cùng ứng dụng đó trên Google Play! Tuyệt đối **không đẩy file `.jks` lên GitHub**.

### Bước 2: Xuất nhanh qua Android Studio (Dễ nhất)

1. Trong Android Studio, chọn menu **Build → Generate Signed Bundle / APK...**
2. Chọn:
   - **APK** nếu muốn lấy file `.apk` gửi cho bạn bè/học sinh cài trực tiếp.
   - **Android App Bundle (.aab)** nếu muốn tải lên **Google Play Console**.
3. Chọn file `chematlas-release.jks`, nhập mật khẩu → chọn bản build **`release`** → bấm **Create**.
4. File kết quả sẽ nằm tại:
   - APK: `android/app/release/app-release.apk`
   - AAB: `android/app/release/app-release.aab`

### Bước 3: Hoặc xuất bằng lệnh Gradle (Tự động hóa)

Tạo file `android/key.properties` *(nhớ thêm `key.properties` và `*.jks` vào `.gitignore`)*:

```properties
storePassword=MAT_KHAU_STORE
keyPassword=MAT_KHAU_KEY
keyAlias=chematlas
storeFile=../chematlas-release.jks
```

Trong `android/app/build.gradle`, khai báo `signingConfigs.release` đọc từ `key.properties`, sau đó chạy trong thư mục `android/`:

```bash
# Xuất file APK phát hành trực tiếp
./gradlew assembleRelease

# Hoặc xuất file AAB để đăng lên Google Play
./gradlew bundleRelease
```

---

## 9. Checklist trước khi đưa lên Google Play (CH Play)

Nếu bạn có kế hoạch phát hành lên Google Play Store sau này, hãy chuẩn bị thêm các mục sau trong **Google Play Console**:

1. **Tài khoản Google Play Developer** (phí đăng ký 1 lần $25 của Google).
2. **Target SDK API 35 (Android 15)** — mặc định Capacitor + Android Studio mới đã đáp ứng; kiểm tra `targetSdk = 35` trong `android/variables.gradle` hoặc `android/app/build.gradle`.
3. **Biểu tượng & Ảnh giới thiệu cửa hàng**:
   - App icon `512 × 512 px` (có sẵn `public/pwa-512x512.png`).
   - Feature graphic `1024 × 500 px`.
   - Ít nhất 2–4 ảnh chụp màn hình điện thoại (có thể chụp trực tiếp từ bản Android đang chạy).
4. **Chính sách quyền riêng tư (Privacy Policy URL)**:
   - Bắt buộc phải có link trang web công khai nêu rõ app **ChemAtlas** lưu tiến độ học tập (`localStorage`) cục bộ trên thiết bị, không yêu cầu tài khoản, không bán dữ liệu cá nhân (và nếu có bật AI Quiz thì chỉ gửi nội dung lựa chọn chủ đề câu hỏi lên API để tạo đề).
5. **Mục Data Safety (An toàn dữ liệu)**:
   - Khai báo đúng theo tính năng thực tế bạn đóng gói (bản offline hoàn toàn: không thu thập dữ liệu người dùng; bản có AI Quiz online: chỉ truyền yêu cầu tạo câu hỏi tạm thời qua HTTPS, không lưu hồ sơ cá nhân).
6. **Phân loại nội dung (Content Rating)**: Phù hợp mọi lứa tuổi / Giáo dục (**Everyone / PEGI 3**).

---

## 10. Quy trình cập nhật phiên bản mới sau này

Mỗi lần nâng cấp ChemAtlas và muốn ra bản Android mới:

1. Mở `android/app/build.gradle`, tăng **`versionCode`** lên `+1` (ví dụ `1` → `2`) và cập nhật **`versionName`** (ví dụ `"1.0.0"` → `"1.1.0"`).
2. Chạy `npm run build:android` (nhớ gắn `VITE_API_BASE_URL` nếu dùng AI Quiz online).
3. Xuất lại `app-release.apk` hoặc `app-release.aab` bằng đúng file `chematlas-release.jks` cũ.
