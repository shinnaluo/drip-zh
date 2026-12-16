# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# --- drip 中文化版：R8 保守保留规则（RN + Hermes + Realm） ---
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class io.realm.** { *; }
-keep class com.drip.** { *; }
-keepclassmembers class * {
    @com.facebook.react.bridge.ReactMethod <methods>;
}
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-dontwarn com.facebook.**
-dontwarn io.realm.**
-dontwarn javax.annotation.**

# --- 只做瘦身，不改名：保留可读类名，避免反射类问题 ---
-dontobfuscate
-keepattributes *Annotation*
-keep class com.drip.MainApplication { *; }
-keep class com.drip.MainActivity { *; }
-keep class com.reactnative.** { *; }
-keep class com.notifee.** { *; }
-keep class com.drpogodin.** { *; }
-keep class com.reactnativecommunity.** { *; }
-keep class com.swmansion.** { *; }
-keep class com.horcrux.** { *; }
-keep class com.rnfs.** { *; }
