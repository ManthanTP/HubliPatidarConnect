# Android Release & Signing Guide (`Hubli Patidar Connect`)

App ID: `com.hubli.patidarconnect`
Display Name: `Hubli Patidar Connect`

## 1. Prerequisites

- JDK 21 (Temurin / Android Studio JDK)
- Android Studio + Android SDK Platform 35+
- Firebase `google-services.json` placed at `android/app/google-services.json` (for FCM push notifications)

## 2. Generate a Release Keystore (One-Time)

Run outside the repository (NEVER commit `.jks` / passwords to git):

```bash
keytool -genkey -v -keystore ~/hpc-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias hpc-release
```

## 3. Configure Gradle Signing Locally or in CI

In `android/keystore.properties` (gitignored) or Android Studio **Build -> Generate Signed Bundle / APK**:

- `storeFile=/absolute/path/to/hpc-release.jks`
- `storePassword=<your-store-password>`
- `keyAlias=hpc-release`
- `keyPassword=<your-key-password>`

Update `versionCode` and `versionName` inside `android/app/build.gradle` before each release.

## 4. Build & Sync Capacitor

```bash
npm run build:android
cd android
./gradlew assembleRelease
```

The signed APK is output under `android/app/build/outputs/apk/release/`.
Alternatively, run `.github/workflows/android-release.yml` (push tag `v0.2.0` or trigger manually in GitHub Actions) to produce an APK artifact.

## 5. Publish APK URL for Forced Updates (F35)

1. Upload the signed APK to your GitHub Release (or Vercel/storage public URL).
2. Open your hidden Staff Panel (`VITE_STAFF_PATH`, default `/hpc-staff`) -> **Activity & Version**.
3. Update `latest_version`, `apk_url` (exact download URL), `update_message`, and `min_version` (when an older APK must be blocked).
