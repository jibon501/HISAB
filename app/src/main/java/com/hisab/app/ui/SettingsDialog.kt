package com.hisab.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardOptions

/** পিন সেট/যাচাইয়ের ধাপ */
private sealed interface PinStep {
    data object None : PinStep
    data object NewPin : PinStep // নতুন পিন লিখুন
    data class Confirm(val first: String) : PinStep // একই পিন আবার লিখুন
    data object VerifyToDisable : PinStep // বন্ধ করতে বর্তমান পিন
    data object VerifyToChange : PinStep // বদলাতে বর্তমান পিন
}

/** সেটিং: দিন/রাত থিম, ৪ সংখ্যার পিন, বায়োমেট্রিক লক ও ভার্সন */
@Composable
fun SettingsDialog(onDismiss: () -> Unit) {
    val ctx = LocalContext.current
    var step by remember { mutableStateOf<PinStep>(PinStep.None) }
    var wrongPin by remember { mutableStateOf(false) }
    val bioAvailable = remember { biometricAvailable(ctx) }
    val version = remember {
        try { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "" } catch (_: Exception) { "" }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("সেটিং") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                // ---- থিম ----
                Text("থিম", fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = !AppSettings.dark,
                        onClick = { AppSettings.updateDark(false) },
                        label = { Text("দিন") },
                        leadingIcon = { Icon(Icons.Default.LightMode, null) },
                    )
                    FilterChip(
                        selected = AppSettings.dark,
                        onClick = { AppSettings.updateDark(true) },
                        label = { Text("রাত") },
                        leadingIcon = { Icon(Icons.Default.DarkMode, null) },
                    )
                }
                HorizontalDivider()

                // ---- পিন ----
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("৪ সংখ্যার পিন লক", fontWeight = FontWeight.Bold)
                        Text("অ্যাপ খুলতে পিন লাগবে", fontSize = 12.sp, color = Slate500)
                    }
                    Switch(
                        checked = AppSettings.hasPin,
                        onCheckedChange = { on ->
                            wrongPin = false
                            step = if (on) PinStep.NewPin else PinStep.VerifyToDisable
                        },
                    )
                }
                if (AppSettings.hasPin) {
                    TextButton(onClick = { wrongPin = false; step = PinStep.VerifyToChange }) { Text("পিন বদলান") }
                }
                HorizontalDivider()

                // ---- বায়োমেট্রিক ----
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("বায়োমেট্রিক লক", fontWeight = FontWeight.Bold)
                        Text(
                            when {
                                !AppSettings.hasPin -> "আগে পিন সেট করুন"
                                !bioAvailable -> "এই ফোনে আঙুলের ছাপ/মুখ সেট করা নেই"
                                else -> "আঙুলের ছাপ বা মুখ দিয়ে খুলুন"
                            },
                            fontSize = 12.sp,
                            color = Slate500,
                        )
                    }
                    Switch(
                        checked = AppSettings.biometric,
                        enabled = AppSettings.hasPin && bioAvailable,
                        onCheckedChange = { on ->
                            if (!on) {
                                AppSettings.updateBiometric(false)
                            } else {
                                // চালুর আগে একবার যাচাই, যাতে সত্যিই কাজ করে নিশ্চিত হওয়া যায়
                                val act = ctx.findFragmentActivity()
                                if (act != null) showBiometricPrompt(act, "বায়োমেট্রিক চালু করুন") { AppSettings.updateBiometric(true) }
                            }
                        },
                    )
                }
                HorizontalDivider()
                Text(
                    if (version.isEmpty()) "ভার্সন" else "ভার্সন $version",
                    fontSize = 12.sp,
                    color = Slate500,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("ঠিক আছে") } },
    )

    // ---- পিন ডায়ালগ (ধাপ অনুযায়ী) ----
    when (val s = step) {
        PinStep.None -> {}
        PinStep.NewPin -> PinPrompt(
            "নতুন ৪ সংখ্যার পিন",
            if (wrongPin) "দুটি পিন মেলেনি, আবার লিখুন" else null,
            { step = PinStep.None },
        ) { wrongPin = false; step = PinStep.Confirm(it) }
        is PinStep.Confirm -> PinPrompt(
            "পিনটি আবার লিখুন",
            null,
            { step = PinStep.None },
        ) { again ->
            if (again == s.first) {
                AppSettings.setPin(again)
                wrongPin = false
                step = PinStep.None
            } else {
                wrongPin = true
                step = PinStep.NewPin
            }
        }
        PinStep.VerifyToDisable -> PinPrompt(
            "বর্তমান পিন দিন",
            if (wrongPin) "ভুল পিন" else null,
            { step = PinStep.None },
        ) { pin ->
            if (AppSettings.checkPin(pin)) { AppSettings.clearPin(); wrongPin = false; step = PinStep.None }
            else wrongPin = true
        }
        PinStep.VerifyToChange -> PinPrompt(
            "বর্তমান পিন দিন",
            if (wrongPin) "ভুল পিন" else null,
            { step = PinStep.None },
        ) { pin ->
            if (AppSettings.checkPin(pin)) { wrongPin = false; step = PinStep.NewPin } else wrongPin = true
        }
    }
}

/** ৪ সংখ্যা লিখলেই নিজে থেকে [onComplete] ডাকে; লেখা বিন্দু আকারে ঢাকা থাকে */
@Composable
internal fun PinPrompt(title: String, error: String?, onCancel: () -> Unit, onComplete: (String) -> Unit) {
    var value by remember(title, error) { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onCancel,
        title = { Text(title) },
        text = {
            Column {
                OutlinedTextField(
                    value = value,
                    onValueChange = {
                        if (it.length <= 4 && it.all { c -> c.isDigit() }) {
                            value = it
                            if (it.length == 4) onComplete(it)
                        }
                    },
                    singleLine = true,
                    isError = error != null,
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                )
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error, fontSize = 12.sp)
            }
        },
        confirmButton = {},
        dismissButton = { TextButton(onClick = onCancel) { Text("বাতিল") } },
    )
}
