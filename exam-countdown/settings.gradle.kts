plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "app.masar.examcountdown"
    compileSdk = 34

    defaultConfig {
        applicationId = "app.masar.examcountdown"
        minSdk = 26
        targetSdk = 33
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release { isMinifyEnabled = false }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
}plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/widget_description"
    android:initialLayout="@layout/widget_exam"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:minResizeWidth="180dp"
    android:minResizeHeight="70dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="3600000"
    android:widgetCategory="home_screen" /><?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:name=".SettingsActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:name=".ExamWidgetProvider"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/exam_widget_info" />
        </receiver>

        <receiver
            android:name=".RefreshReceiver"
            android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.DATE_CHANGED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="app.masar.examcountdown.ACTION_MIDNIGHT" />
            </intent-filter>
        </receiver>
    </application>
</manifest>name: Build APK
on:
  workflow_dispatch:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.7

      - name: Fetch fonts (OFL) if missing
        run: |
          mkdir -p app/src/main/assets/fonts
          cd app/src/main/assets/fonts
          base=https://github.com/google/fonts/raw/main/ofl
          get() { [ -f "$1" ] || curl -fsSL -o "$1" "$2" || { rm -f "$1"; echo "::warning::could not download $1"; }; }
          get Amiri-Bold.ttf "$base/amiri/Amiri-Bold.ttf"
          get IBMPlexSansArabic-Regular.ttf "$base/ibmplexsansarabic/IBMPlexSansArabic-Regular.ttf"
          get IBMPlexSansArabic-Medium.ttf "$base/ibmplexsansarabic/IBMPlexSansArabic-Medium.ttf"

      - name: Build debug APK
        run: gradle assembleDebug --no-daemon

      - uses: actions/upload-artifact@v4
        with:
          name: exam-countdown-apk
          path: app/build/outputs/apk/debug/*.apk<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="paper">#F9F7F1</color>
    <color name="surface">#FFFFFF</color>
    <color name="ink">#1E2530</color>
    <color name="line">#E6DECD</color>
    <color name="navy">#1B2A4A</color>
    <color name="brass">#A6732B</color>
    <color name="brass_ink">#8A5B1E</color>
</resources><?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent">

    <ImageView
        android:id="@+id/widget_image"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:scaleType="fitXY" />
</FrameLayout><?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">عدّاد الاختبار</string>
    <string name="widget_description">عدّ تنازلي لموعد الاختبار بالأسابيع والأيام</string>
    <string name="settings_title">موعد الاختبار</string>
    <string name="settings_current">الموعد الحالي: %1$s</string>
    <string name="settings_save">حفظ الموعد</string>
    <string name="settings_saved">تم حفظ الموعد</string>
    <string name="settings_hint">اختر التاريخ الميلادي، ثم اضغط حفظ. تتحدث الأداة تلقائيًا.</string>
</resources><?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="android:Theme.Material.Light.NoActionBar">
        <item name="android:windowBackground">@color/paper</item>
        <item name="android:colorAccent">@color/navy</item>
        <item name="android:statusBarColor">@color/paper</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources><?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/navy" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon><?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#00000000"
        android:pathData="M54,28a26,26 0 1,0 0.01,0z"
        android:strokeColor="#D9B47A"
        android:strokeWidth="4" />
    <path
        android:pathData="M54,54L54,38M54,54L65,60"
        android:strokeColor="#D9B47A"
        android:strokeLineCap="round"
        android:strokeWidth="4" />
</vector>
