package com.hisab.app.ui

import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.TextButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.AlertDialog
import android.content.Context
import android.content.ContextWrapper
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Backspace
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import kotlinx.coroutines.delay

/** "পিন ভুলে গেছেন" চাপলে এই মাস্টার পাসওয়ার্ড দিলে নতুন পিন সেট করা যায় */
private const val MASTER_PASSWORD = "1234"

/** পিন ভুলে যাওয়ার ধাপ */
private enum class ForgotStep { None, Master, NewPin, Confirm }

/** কনটেক্স্ট থেকে অ্যাক্টিভিটি খুঁজে বের করে (বায়োমেট্রিক প্রম্পটের জন্য দরকার) */
fun Context.findFragmentActivity(): FragmentActivity? {
    var c: Context? = this
    while (c is ContextWrapper) {
        if (c is FragmentActivity) return c
        c = c.baseContext
    }
    return null
}

/** এই ফোনে বায়োমেট্রিক (আঙুলের ছাপ/মুখ) সেট করা ও ব্যবহারযোগ্য কি না */
fun biometricAvailable(ctx: Context): Boolean =
    BiometricManager.from(ctx).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) ==
        BiometricManager.BIOMETRIC_SUCCESS

/** বায়োমেট্রিক প্রম্পট দেখায়; সফল হলে [onSuccess]। "পিন দিয়ে খুলুন" চাপলে কিছুই হয় না, পিন প্যাড থাকে */
fun showBiometricPrompt(activity: FragmentActivity, title: String, onSuccess: () -> Unit) {
    val prompt = BiometricPrompt(
        activity,
        ContextCompat.getMainExecutor(activity),
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onSuccess()
        },
    )
    val info = BiometricPrompt.PromptInfo.Builder()
        .setTitle(title)
        .setSubtitle("আঙুলের ছাপ বা মুখ দিয়ে নিশ্চিত করুন")
        .setNegativeButtonText("বাতিল")
        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
        .build()
    prompt.authenticate(info)
}

/**
 * লক স্ক্রিন: ৪ সংখ্যার পিন প্যাড। বায়োমেট্রিক চালু থাকলে খোলার সঙ্গে সঙ্গে সেটা চায়;
 * ব্যর্থ বা বাতিল হলে পিন দিয়েই খোলা যায়
 */
@Composable
fun LockScreen(onUnlock: () -> Unit) {
    val ctx = LocalContext.current
    val activity = remember { ctx.findFragmentActivity() }
    var entered by remember { mutableStateOf("") }
    var error by remember { mutableStateOf(false) }
    var forgot by remember { mutableStateOf(ForgotStep.None) }
    var firstPin by remember { mutableStateOf("") }
    var resetError by remember { mutableStateOf<String?>(null) }
    val bioReady = AppSettings.biometric && remember { biometricAvailable(ctx) }

    fun askBiometric() {
        if (activity != null) showBiometricPrompt(activity, "হিসাব আনলক", onUnlock)
    }
    // স্ক্রিন খোলার একটু পর বায়োমেট্রিক চাওয়া হয় (অ্যাক্টিভিটি তৈরি শেষ হওয়ার জন্য)
    LaunchedEffect(bioReady) {
        if (bioReady) {
            delay(350)
            askBiometric()
        }
    }

    fun press(d: String) {
        if (entered.length >= 4) return
        error = false
        entered += d
        if (entered.length == 4) {
            if (AppSettings.checkPin(entered)) onUnlock() else { error = true; entered = "" }
        }
    }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Box(
                Modifier.size(56.dp).clip(CircleShape).background(Emerald600),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Default.Lock, contentDescription = null, tint = androidx.compose.ui.graphics.Color.White) }
            Spacer(Modifier.height(12.dp))
            Text("হিসাব", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
            Text(
                if (error) "ভুল পিন, আবার চেষ্টা করুন" else "পিন দিন",
                color = if (error) MaterialTheme.colorScheme.error else Slate500,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(20.dp))
            // ৪টি বিন্দু: ভরা = দেওয়া হয়েছে
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                repeat(4) { i ->
                    Box(
                        Modifier.size(14.dp).clip(CircleShape)
                            .background(if (i < entered.length) Emerald600 else Slate300),
                    )
                }
            }
            Spacer(Modifier.height(28.dp))
            // পিন প্যাড: ১-৯, নিচের সারিতে (বায়োমেট্রিক) ০ (মুছুন)
            val rows = listOf(listOf("1", "2", "3"), listOf("4", "5", "6"), listOf("7", "8", "9"))
            rows.forEach { r ->
                Row(horizontalArrangement = Arrangement.spacedBy(20.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                    r.forEach { d -> Key(label = d) { press(d) } }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(20.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                if (bioReady) {
                    Key(icon = Icons.Default.Fingerprint) { askBiometric() }
                } else {
                    Spacer(Modifier.size(68.dp))
                }
                Key(label = "0") { press("0") }
                Key(icon = Icons.Default.Backspace) {
                    if (entered.isNotEmpty()) entered = entered.dropLast(1)
                }
            }
            // পিনের নিচে ছোট লিংক
            TextButton(
                onClick = { resetError = null; forgot = ForgotStep.Master },
                modifier = Modifier.padding(top = 8.dp),
            ) { Text("পিন ভুলে গেছেন", fontSize = 12.sp, color = Slate500) }

            // ---- পিন রিসেট: মাস্টার পাসওয়ার্ড → নতুন পিন → আবার নতুন পিন ----
            when (forgot) {
                ForgotStep.None -> {}
                ForgotStep.Master -> MasterPasswordDialog(resetError, { forgot = ForgotStep.None }) { pw ->
                    if (pw == MASTER_PASSWORD) { resetError = null; forgot = ForgotStep.NewPin }
                    else resetError = "ভুল মাস্টার পাসওয়ার্ড"
                }
                ForgotStep.NewPin -> PinPrompt(
                    "নতুন ৪ সংখ্যার পিন",
                    resetError,
                    { forgot = ForgotStep.None },
                ) { pin -> resetError = null; firstPin = pin; forgot = ForgotStep.Confirm }
                ForgotStep.Confirm -> PinPrompt(
                    "পিনটি আবার লিখুন",
                    null,
                    { forgot = ForgotStep.None },
                ) { again ->
                    if (again == firstPin) {
                        AppSettings.setPin(again) // নতুন পিন সেট হয়ে অ্যাপ খুলে যায়
                        forgot = ForgotStep.None
                        onUnlock()
                    } else {
                        resetError = "দুটি পিন মেলেনি, আবার লিখুন"
                        forgot = ForgotStep.NewPin
                    }
                }
            }
        }
    }
}

/** মাস্টার পাসওয়ার্ডের বক্স: ঠিক হলে নতুন পিনের ধাপে যায় */
@Composable
private fun MasterPasswordDialog(error: String?, onCancel: () -> Unit, onSubmit: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onCancel,
        title = { Text("পিন রিসেট") },
        text = {
            Column {
                OutlinedTextField(
                    value = text,
                    onValueChange = { text = it; },
                    singleLine = true,
                    label = { Text("মাস্টার পাসওয়ার্ড") },
                    isError = error != null,
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                )
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error, fontSize = 12.sp)
            }
        },
        confirmButton = { TextButton(onClick = { onSubmit(text) }) { Text("ঠিক আছে") } },
        dismissButton = { TextButton(onClick = onCancel) { Text("বাতিল") } },
    )
}

/** পিন প্যাডের একটি গোল বোতাম: সংখ্যা বা আইকন */
@Composable
private fun Key(
    label: String? = null,
    icon: androidx.compose.ui.graphics.vector.ImageVector? = null,
    onClick: () -> Unit,
) {
    Box(
        Modifier.size(68.dp).clip(CircleShape).background(Slate100).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        if (label != null) Text(label, fontSize = 26.sp, fontWeight = FontWeight.Medium)
        if (icon != null) Icon(icon, contentDescription = null, tint = Slate600)
    }
}
