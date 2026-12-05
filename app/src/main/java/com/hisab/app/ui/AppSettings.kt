package com.hisab.app.ui

import android.content.Context
import android.content.SharedPreferences
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.security.MessageDigest
import java.security.SecureRandom

/**
 * অ্যাপের সেটিং: দিন/রাত থিম, ৪ সংখ্যার পিন ও বায়োমেট্রিক লক।
 * পিন সরাসরি রাখা হয় না; র‍্যান্ডম সল্টসহ হ্যাশ করে রাখা হয়।
 * মানগুলো Compose স্টেট, তাই বদলালেই স্ক্রিন নিজে আপডেট হয়।
 */
object AppSettings {
    private const val FILE = "hisab_settings"
    private lateinit var prefs: SharedPreferences

    /** রাত (ডার্ক) থিম চালু আছে কি না */
    var dark by mutableStateOf(false)
        private set

    /** পিন সেট করা আছে কি না (থাকলেই অ্যাপ লক হয়) */
    var hasPin by mutableStateOf(false)
        private set

    /** বায়োমেট্রিক দিয়ে খোলা চালু আছে কি না (পিন থাকলেই কেবল) */
    var biometric by mutableStateOf(false)
        private set

    /** অ্যাপ চালুর সময় একবার ডাকতে হয় */
    fun init(ctx: Context) {
        prefs = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        dark = prefs.getBoolean("dark", false)
        hasPin = prefs.contains("pin_hash")
        biometric = hasPin && prefs.getBoolean("bio", false)
    }

    fun updateDark(value: Boolean) {
        dark = value
        prefs.edit().putBoolean("dark", value).apply()
    }

    /** নতুন পিন সেট (আগেরটা থাকলে বদলে যায়) */
    fun setPin(pin: String) {
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val saltText = Base64.encodeToString(salt, Base64.NO_WRAP)
        prefs.edit().putString("pin_salt", saltText).putString("pin_hash", hash(saltText, pin)).apply()
        hasPin = true
    }

    /** দেওয়া পিন ঠিক কি না */
    fun checkPin(pin: String): Boolean {
        val salt = prefs.getString("pin_salt", null) ?: return false
        return hash(salt, pin) == prefs.getString("pin_hash", null)
    }

    /** পিন মুছে লক বন্ধ (বায়োমেট্রিকও বন্ধ হয়) */
    fun clearPin() {
        prefs.edit().remove("pin_salt").remove("pin_hash").putBoolean("bio", false).apply()
        hasPin = false
        biometric = false
    }

    fun updateBiometric(value: Boolean) {
        biometric = value && hasPin
        prefs.edit().putBoolean("bio", biometric).apply()
    }

    private fun hash(salt: String, pin: String): String {
        val bytes = MessageDigest.getInstance("SHA-256").digest((salt + pin).toByteArray())
        return Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
}
