package com.hisab.app.ui

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

/** দিন বা রাত থিম অনুযায়ী রঙ বেছে নেয় (থিম বদলালে এগুলো পড়া সব স্ক্রিন নিজে আপডেট হয়) */
private fun pick(light: Long, dark: Long) = Color(if (AppSettings.dark) dark else light)

// ---------- রঙের পাতা (স্লেট + পান্না সবুজ ডিজাইন), দিন / রাত দুই রকম ----------
val Slate50: Color get() = pick(0xFFF8FAFC, 0xFF0F172A)
val Slate100: Color get() = pick(0xFFF1F5F9, 0xFF1E293B)
val Slate200: Color get() = pick(0xFFE2E8F0, 0xFF334155)
val Slate300: Color get() = pick(0xFFCBD5E1, 0xFF475569)
val Slate400: Color get() = pick(0xFF94A3B8, 0xFF64748B)
val Slate500: Color get() = pick(0xFF64748B, 0xFF94A3B8)
val Slate600: Color get() = pick(0xFF475569, 0xFFCBD5E1)
val Slate700: Color get() = pick(0xFF334155, 0xFFE2E8F0)
val Slate900: Color get() = pick(0xFF0F172A, 0xFFF1F5F9)

/** কার্ড ও নিচের বারের পিছনের রঙ (দিনে সাদা) */
val CardSurface: Color get() = pick(0xFFFFFFFF, 0xFF1E293B)

val Emerald50: Color get() = pick(0xFFECFDF5, 0xFF0B3B2E)
val Emerald100 = Color(0xFFD1FAE5)
val Emerald200 = Color(0xFFA7F3D0)
val Emerald600 = Color(0xFF059669)
val Emerald700: Color get() = pick(0xFF047857, 0xFF34D399)
val Emerald800 = Color(0xFF065F46)
val Teal700 = Color(0xFF0F766E)

val Red50: Color get() = pick(0xFFFEF2F2, 0xFF3B1313)
val Red100: Color get() = pick(0xFFFEE2E2, 0xFF4C1D1D)
val Red600: Color get() = pick(0xFFDC2626, 0xFFF87171)
val Red700: Color get() = pick(0xFFB91C1C, 0xFFFCA5A5)

val Purple50: Color get() = pick(0xFFFAF5FF, 0xFF2A1740)
val Purple100: Color get() = pick(0xFFF3E8FF, 0xFF3B2160)
val Purple600: Color get() = pick(0xFF9333EA, 0xFFC084FC)
val Purple700: Color get() = pick(0xFF7E22CE, 0xFFD8B4FE)

val Indigo50: Color get() = pick(0xFFEEF2FF, 0xFF1B1F4A)
val Indigo100: Color get() = pick(0xFFE0E7FF, 0xFF272D66)
val Indigo600: Color get() = pick(0xFF4F46E5, 0xFF818CF8)

val Amber50: Color get() = pick(0xFFFFFBEB, 0xFF3B2A0A)
val Amber100: Color get() = pick(0xFFFEF3C7, 0xFF4A3510)
val Amber200 = Color(0xFFFDE68A)
val Amber700: Color get() = pick(0xFFB45309, 0xFFFBBF24)
val Amber800 = Color(0xFF92400E)
val Amber900 = Color(0xFF78350F)

val Blue50 = Color(0xFFEFF6FF)
val Blue600 = Color(0xFF2563EB)
val Blue700 = Color(0xFF1D4ED8)

private val LightScheme = lightColorScheme(
    primary = Color(0xFF059669),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFECFDF5),
    onPrimaryContainer = Color(0xFF065F46),
    secondary = Color(0xFF2563EB),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFEFF6FF),
    onSecondaryContainer = Color(0xFF1D4ED8),
    tertiary = Color(0xFFD97706),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFFBEB),
    onTertiaryContainer = Color(0xFF78350F),
    background = Color(0xFFF8FAFC),
    onBackground = Color(0xFF0F172A),
    surface = Color.White,
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFF1F5F9),
    onSurfaceVariant = Color(0xFF475569),
    outline = Color(0xFFCBD5E1),
    outlineVariant = Color(0xFFE2E8F0),
    error = Color(0xFFDC2626),
    onError = Color.White,
    errorContainer = Color(0xFFFEF2F2),
    onErrorContainer = Color(0xFFB91C1C),
    // ডায়ালগ ও ফর্মের ব্যাকগ্রাউন্ড সাদা
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF8FAFC),
    surfaceContainer = Color(0xFFF1F5F9),
    surfaceContainerHigh = Color.White,
    surfaceContainerHighest = Color(0xFFF1F5F9),
)

private val DarkScheme = darkColorScheme(
    primary = Color(0xFF059669),
    onPrimary = Color.White,
    primaryContainer = Color(0xFF0B3B2E),
    onPrimaryContainer = Color(0xFFD1FAE5),
    secondary = Color(0xFF60A5FA),
    onSecondary = Color(0xFF0F172A),
    secondaryContainer = Color(0xFF1E3A5F),
    onSecondaryContainer = Color(0xFFBFDBFE),
    tertiary = Color(0xFFFBBF24),
    onTertiary = Color(0xFF0F172A),
    tertiaryContainer = Color(0xFF3B2A0A),
    onTertiaryContainer = Color(0xFFFDE68A),
    background = Color(0xFF0F172A),
    onBackground = Color(0xFFF1F5F9),
    surface = Color(0xFF1E293B),
    onSurface = Color(0xFFF1F5F9),
    surfaceVariant = Color(0xFF273449),
    onSurfaceVariant = Color(0xFFCBD5E1),
    outline = Color(0xFF475569),
    outlineVariant = Color(0xFF334155),
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A),
    errorContainer = Color(0xFF3B1313),
    onErrorContainer = Color(0xFFFECACA),
    surfaceContainerLowest = Color(0xFF0B1220),
    surfaceContainerLow = Color(0xFF111B2E),
    surfaceContainer = Color(0xFF1E293B),
    surfaceContainerHigh = Color(0xFF243247),
    surfaceContainerHighest = Color(0xFF2B3A52),
)

/** স্লেট-পান্না রঙের থিম: সেটিং থেকে দিন বা রাত বদলানো যায় (ফন্ট সিস্টেমের ডিফল্ট) */
@Composable
fun HisabTheme(content: @Composable () -> Unit) {
    val dark = AppSettings.dark
    val scheme = if (dark) DarkScheme else LightScheme
    // স্ট্যাটাস ও নেভিগেশন বারের রঙ থিমের সঙ্গে মেলানো
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window ?: return@SideEffect
            window.statusBarColor = scheme.background.toArgb()
            window.navigationBarColor = scheme.background.toArgb()
            val controller = WindowCompat.getInsetsController(window, view)
            controller.isAppearanceLightStatusBars = !dark
            controller.isAppearanceLightNavigationBars = !dark
        }
    }
    MaterialTheme(colorScheme = scheme, content = content)
}
