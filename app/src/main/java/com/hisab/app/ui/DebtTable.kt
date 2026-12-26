package com.hisab.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hisab.app.data.HistoryItem
import com.hisab.app.data.debtTotal
import com.hisab.app.data.fmtDate

/** তারিখ dd-mm-yy আকারে (বাংলা অঙ্কে), যেমন ২৪-১১-২৬ */
fun fmtDateShort(iso: String): String {
    val p = iso.take(10).split("-")
    val text = if (p.size == 3) "${p[2]}-${p[1]}-${p[0].takeLast(2)}" else iso.take(10)
    return text.map { if (it in '0'..'9') '\u09E6' + (it - '0') else it }.joinToString("")
}

/**
 * একজনের ধার-হিসাব: নাম মাঝখানে, তিন কলাম (তারিখ | ধরন: দিছি/নিছি/ফেরত | পরিমাণ),
 * আর পরিমাণ কলামের নিচে "মোট=..."।
 */
@Composable
fun DebtTable(person: String, entries: List<HistoryItem>, onEntryClick: ((HistoryItem) -> Unit)? = null) {
    val total = entries.sumOf { it.delta }
    val dateW = 1.05f
    val typeW = 1.1f
    val amountW = 1f
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            person,
            modifier = Modifier.fillMaxWidth(),
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
        )
        HorizontalDivider()
        Row(Modifier.fillMaxWidth()) {
            Text("তারিখ", Modifier.weight(dateW), fontSize = 12.sp, color = Color.Gray)
            Text("ধরন", Modifier.weight(typeW), fontSize = 12.sp, color = Color.Gray)
            Text("পরিমাণ", Modifier.weight(amountW), fontSize = 12.sp, color = Color.Gray, textAlign = TextAlign.End)
        }
        entries.forEach { h ->
            // ফেরত/পরিশোধের সারিতে তারিখ, ধরন ও পরিমাণ একই (সবুজ) রঙে
            val c = if (h.payment) Color(0xFF2E7D32) else Color.Unspecified
            // লাইনে চাপলে (onEntryClick থাকলে) সেটি এডিট করা যায়
            Row(
                Modifier.fillMaxWidth().then(if (onEntryClick != null) Modifier.clickable { onEntryClick(h) } else Modifier),
            ) {
                Text(fmtDate(h.date), Modifier.weight(dateW), fontSize = 13.sp, color = c)
                Text(h.label, Modifier.weight(typeW), fontSize = 13.sp, color = c)
                Text(
                    tk(h.amount),
                    Modifier.weight(amountW),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.End,
                    color = c,
                )
            }
        }
        HorizontalDivider()
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            // দেওয়া ও নেওয়া মিলিয়ে নিট: নেওয়া বেশি হলে অতিরিক্তটা "মোট নিয়েছি"
            val (label, amount) = debtTotal(total)
            if (kotlin.math.abs(total) <= 0.0001) Text("সমস্ত দেনা-পাওনা ক্লিয়ার", fontWeight = FontWeight.Bold)
            else Text("$label=${tk(amount)}", fontWeight = FontWeight.Bold)
        }
        // কমেন্টস থাকলে মোটের নিচে "লেনদেনের তারিখ - কমেন্টস"
        entries.filter { it.comment.isNotBlank() }.distinctBy { it.date.take(10) to it.comment }.forEach { h ->
            Text("${fmtDateShort(h.date)} - ${h.comment}", fontSize = 12.sp, color = Color.Gray)
        }
    }
}
