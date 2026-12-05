package com.hisab.app

import android.os.Bundle
import android.os.SystemClock
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.fragment.app.FragmentActivity
import com.hisab.app.ui.AppSettings
import com.hisab.app.ui.BackupStore
import com.hisab.app.ui.HisabApp
import com.hisab.app.ui.HisabTheme
import com.hisab.app.ui.LockScreen

// বায়োমেট্রিক প্রম্পটের জন্য FragmentActivity লাগে (এটা ComponentActivity-রই ছেলে)
class MainActivity : FragmentActivity() {
    // লক স্ক্রিন দেখানো হচ্ছে কি না
    private var locked by mutableStateOf(false)
    private var stoppedAt = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AppSettings.init(applicationContext)
        // স্ক্রিন ঘোরানোয় আবার লক হবে না; নতুন করে অ্যাপ চালু হলে পিন থাকলে লক
        locked = if (savedInstanceState != null && unlockedInProcess) {
            savedInstanceState.getBoolean(KEY_LOCKED, AppSettings.hasPin)
        } else {
            AppSettings.hasPin
        }
        // Documents/আমার হিসাব ফোল্ডার তৈরি (ব্যাকআপ রাখার জায়গা)
        BackupStore.ensureFolder(this)
        setContent {
            HisabTheme {
                if (locked) {
                    LockScreen(onUnlock = { locked = false; unlockedInProcess = true })
                } else {
                    HisabApp()
                }
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean(KEY_LOCKED, locked)
    }

    override fun onStop() {
        super.onStop()
        stoppedAt = SystemClock.elapsedRealtime()
    }

    override fun onStart() {
        super.onStart()
        // ৩০ সেকেন্ডের বেশি ব্যাকগ্রাউন্ডে থাকলে ফিরে এসে আবার লক
        // (ছোট কাজে, যেমন ফাইল বাছতে বা শেয়ারে গেলে বারবার লক হয় না)
        if (stoppedAt != 0L && AppSettings.hasPin && SystemClock.elapsedRealtime() - stoppedAt > LOCK_DELAY_MS) {
            locked = true
        }
    }

    private companion object {
        const val KEY_LOCKED = "locked"
        const val LOCK_DELAY_MS = 30_000L

        // এই প্রসেসে একবার আনলক হয়েছে কি না (প্রসেস মরে গেলে সংরক্ষিত অবস্থা বিশ্বাস না করার জন্য)
        var unlockedInProcess = false
    }
}
