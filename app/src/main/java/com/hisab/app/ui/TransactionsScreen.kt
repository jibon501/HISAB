@file:OptIn(ExperimentalMaterial3Api::class)

package com.hisab.app.ui

import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Category
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.rememberDatePickerState
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.layout.PaddingValues
import com.hisab.app.data.fmtDate
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.hisab.app.HisabViewModel
import com.hisab.app.data.Kind
import androidx.compose.ui.draw.clip
import androidx.compose.material3.Surface
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.clickable
import androidx.compose.foundation.border
import androidx.compose.foundation.background
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material.icons.filled.PictureAsPdf
import com.hisab.app.data.Account
import com.hisab.app.data.Txn
import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.compose.runtime.MutableState
import java.io.File
import java.io.OutputStream
import java.time.LocalTime

private val GREEN = Color(0xFF2E7D32)
private val RED = Color(0xFFC62828)

/** আয়-ব্যয়ের তালিকা, খাত অনুযায়ী ফিল্টার ও ট্রান্সফার */
@Composable
fun TransactionsScreen(vm: HisabViewModel, addTick: Int = 0) {
    var menu by remember { mutableStateOf(false) }
    var showCats by remember { mutableStateOf(false) }
    var toDelete by remember { mutableStateOf<Txn?>(null) }
    var showPdf by remember { mutableStateOf(false) }
    val ctx = LocalContext.current

    Scaffold(
        // উপরের স্ট্যাটাস বারের জায়গা আলাদা করে যোগ করা হয় না (নইলে দ্বিগুণ ফাঁকা হয়)
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        topBar = {
            TopAppBar(
                windowInsets = WindowInsets(0, 0, 0, 0),
                title = { Text(vm.filter ?: "") },
                actions = {
                    // PDF: স্ক্রিনে যেভাবে দেখায় সেভাবে; খাত ও মাস অনুযায়ী
                    IconButton(onClick = { showPdf = true }) {
                        Icon(Icons.Default.PictureAsPdf, contentDescription = "PDF এক্সপোর্ট")
                    }
                    IconButton(onClick = { showCats = true }) {
                        Icon(Icons.Default.Category, contentDescription = "খাত")
                    }
                    Box {
                        IconButton(onClick = { menu = true }) {
                            Icon(
                                Icons.Default.FilterList,
                                contentDescription = "খাত ফিল্টার",
                                tint = if (vm.filter != null) Color(0xFFFB8C00) else MaterialTheme.colorScheme.onSurface,
                            )
                        }
                        DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                            DropdownMenuItem(
                                text = { Text("সব খাত") },
                                onClick = { vm.applyFilter(null); menu = false },
                            )
                            vm.usedCategories.forEach { c ->
                                DropdownMenuItem(
                                    text = { Text(c) },
                                    onClick = { vm.applyFilter(c); menu = false },
                                )
                            }
                        }
                    }
                },
            )
        },
    ) { pad ->
        Box(Modifier.fillMaxSize().padding(pad)) {
            if (vm.txns.isEmpty()) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text("কোনো লেনদেন নেই")
                }
            } else {
                // নিচে একটু ফাঁকা রাখা হয়েছে, যাতে শেষ সারি মোটের নিচে ঢাকা না পড়ে
                val ls = rememberLazyListState()
                LazyColumn(state = ls, userScrollEnabled = ls.overflowing, contentPadding = PaddingValues(bottom = 40.dp)) {
                    itemsIndexed(vm.txns, key = { _, t -> t.id }) { i, t -> TxnRow(t, i) { toDelete = t } }
                }
            }
            // স্ক্রিনে যা দেখা যাচ্ছে তার নিট মোট (জমা − খরচ): নিচে বামে, ছোট ও ধূসর
            val net = vm.txns.sumOf { if (it.type == "credit") it.amount else -it.amount }
            Text(
                "মোট: ${tk(net)}",
                modifier = Modifier.align(Alignment.BottomStart).padding(start = 16.dp, bottom = 16.dp),
                fontSize = 12.sp,
                color = Color.Gray,
            )
        }
    }

    if (showPdf) {
        PdfDialog(
            vm = vm,
            onDismiss = { showPdf = false },
            onExport = { cat, month, gallery ->
                showPdf = false
                // ফাইল বাছাই ছাড়াই সরাসরি Documents/আমার হিসাব ফোল্ডারে সেভ
                val list = vm.txnsFor(cat).filter { month == null || it.date.startsWith(month) }
                // সময়সীমা: তালিকার সবচেয়ে পুরনো লেনদেনের তারিখ থেকে এক্সপোর্টের তারিখ
                val fmt = java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy")
                val today = LocalDate.now()
                val from = list.minOfOrNull { it.date.take(10) }?.let { runCatching { LocalDate.parse(it) }.getOrNull() } ?: today
                val sub = "খাত: ${cat ?: "সব"} • লগবুকের মাস: ${from.format(fmt)} থেকে ${today.format(fmt)}"
                // ফাইলের নাম: dd-mm-yyyy-১, ২, ৩ ... (একই দিনে একাধিকবার করলে নম্বর বাড়ে)
                val day = today.format(fmt)
                if (gallery) {
                    // সব পাতা জুড়ে একটিমাত্র ছবি, গ্যালারির "আমার হিসাব" অ্যালবামে
                    val ok = runCatching {
                        val bmp = TxnPdf.toSingleBitmap(ctx, "লগবুক", sub, list)
                        val n = nextIndex(ctx, Environment.DIRECTORY_PICTURES, day, "png")
                        saveToMedia(ctx, "$day-$n.png", "image/png", Environment.DIRECTORY_PICTURES) {
                            bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
                        }
                        bmp.recycle()
                    }.isSuccess
                    ctx.toast(if (ok) "ছবি গ্যালারিতে সেভ হয়েছে" else "ছবি করা গেল না")
                } else {
                    val ok = runCatching {
                        val n = nextIndex(ctx, Environment.DIRECTORY_DOCUMENTS, day, "pdf")
                        saveToMedia(ctx, "$day-$n.pdf", "application/pdf", Environment.DIRECTORY_DOCUMENTS) {
                            TxnPdf.write(it, "লগবুক", sub, list)
                        }
                    }.isSuccess
                    ctx.toast(if (ok) "PDF সেভ হয়েছে: Documents/আমার হিসাব" else "PDF করা গেল না")
                }
            },
        )
    }
    if (showCats) {
        CategoriesDialog(
            categories = vm.categories,
            onAdd = { name, kind -> vm.addCategory(name, kind) },
            onRename = { id, name -> vm.renameCategory(id, name) },
            onDelete = { id -> vm.deleteCategory(id) },
            onDismiss = { showCats = false },
        )
    }
    toDelete?.let { t ->
        AlertDialog(
            onDismissRequest = { toDelete = null },
            title = { Text("লেনদেন মুছবেন?") },
            text = { Text("${t.category} • ${tk(t.amount)}\nঅ্যাকাউন্টের ব্যালেন্স সেই অনুযায়ী ঠিক হয়ে যাবে।") },
            confirmButton = {
                TextButton(onClick = { vm.deleteTxn(t.id); toDelete = null }) { Text("মুছুন") }
            },
            dismissButton = { TextButton(onClick = { toDelete = null }) { Text("বাতিল") } },
        )
    }
}

/**
 * ফাইলটি "আমার হিসাব" ফোল্ডারে লেখে: dir = Documents (PDF) বা Pictures (গ্যালারির ছবি)।
 * Android ১০+ এ MediaStore, পুরনোতে সরাসরি ফোল্ডার
 */
private fun saveToMedia(ctx: Context, name: String, mime: String, dir: String, write: (OutputStream) -> Unit) {
    val folder = "আমার হিসাব"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$dir/$folder")
        }
        val collection = if (dir == Environment.DIRECTORY_PICTURES) MediaStore.Images.Media.getContentUri("external")
        else MediaStore.Files.getContentUri("external")
        val uri = ctx.contentResolver.insert(collection, values) ?: error("insert failed")
        ctx.contentResolver.openOutputStream(uri)!!.use(write)
    } else {
        val d = File(Environment.getExternalStoragePublicDirectory(dir), folder)
        d.mkdirs()
        val f = File(d, name)
        f.outputStream().use(write)
        // গ্যালারি/ফাইল অ্যাপে যেন দেখা যায়
        android.media.MediaScannerConnection.scanFile(ctx, arrayOf(f.absolutePath), arrayOf(mime), null)
    }
}

/** "আমার হিসাব" ফোল্ডারে সেই দিনের (dd-MM-yyyy) ফাইলগুলোর পরের নম্বর: প্রথমটা ১, তারপর ২, ৩... */
private fun nextIndex(ctx: Context, dir: String, day: String, ext: String): Int = runCatching {
    val folder = "আমার হিসাব"
    val re = Regex("^" + Regex.escape(day) + "-(\\d+)\\." + ext + "$")
    val names = mutableListOf<String>()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val collection = if (dir == Environment.DIRECTORY_PICTURES) MediaStore.Images.Media.getContentUri("external")
        else MediaStore.Files.getContentUri("external")
        ctx.contentResolver.query(
            collection,
            arrayOf(MediaStore.MediaColumns.DISPLAY_NAME),
            "${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ? AND ${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ?",
            arrayOf("$dir/$folder%", "$day-%.$ext"),
            null,
        )?.use { c -> while (c.moveToNext()) names += c.getString(0) }
    } else {
        File(Environment.getExternalStoragePublicDirectory(dir), folder).list()?.let { names += it }
    }
    (names.mapNotNull { re.find(it)?.groupValues?.get(1)?.toIntOrNull() }.maxOrNull() ?: 0) + 1
}.getOrDefault(1)

/** যে খাতের সারিতে ব্যক্তির নাম (কার থেকে নেওয়া / কাকে দেওয়া) ছোট করে দেখানো হয় */
internal val DEBT_CATS = setOf("ধার নিছি", "ধার দিছি", "লোন পরিশোধ", "ধার ফেরত নিয়েছি", "ধার ফেরত", "দোকান বাকি পরিশোধ")

/** ছোট, কাছাকাছি সারি; একটা পরপর হালকা ধূসর ব্যাকগ্রাউন্ড। অ্যাকাউন্টের নাম দেখানো হয় না */
@Composable
private fun TxnRow(t: Txn, index: Int, onDelete: () -> Unit) {
    val credit = t.type == "credit"
    // ক্লিয়ার (শোধ হওয়া) লেনদেন: ধূসর ও কাটা দাগ
    val color = if (t.cleared) Color.Gray else if (credit) GREEN else RED
    val deco = if (t.cleared) TextDecoration.LineThrough else null
    val base = if (t.cleared) Color.Gray else Color.Unspecified
    Row(
        Modifier
            .fillMaxWidth()
            .background(if (index % 2 == 1) MaterialTheme.colorScheme.onSurface.copy(alpha = 0.06f) else Color.Transparent)
            .padding(start = 12.dp, end = 4.dp, top = 2.dp, bottom = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            if (credit) Icons.Default.ArrowDownward else Icons.Default.ArrowUpward,
            contentDescription = null,
            tint = color,
            modifier = Modifier.size(18.dp),
        )
        Column(Modifier.weight(1f).padding(start = 10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(t.category, fontSize = 14.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium, color = base, textDecoration = deco)
                if (t.baki) {
                    Text("  বাকি", fontSize = 11.sp, lineHeight = 16.sp, color = if (t.cleared) Color.Gray else Color(0xFFFB8C00), fontWeight = FontWeight.Bold, textDecoration = deco)
                } else if (t.category in DEBT_CATS && t.note.isNotBlank()) {
                    Text("  ${t.note}", fontSize = 11.sp, lineHeight = 16.sp, color = Color.Gray, textDecoration = deco)
                }
            }
            val note = if (t.note.isNotBlank() && !t.baki && t.category !in DEBT_CATS) " • ${t.note}" else ""
            val bakiNote = if (t.baki && t.note.isNotBlank()) " • ${t.note}" else ""
            // খাতের নামের ঠিক নিচে, কোনো ফাঁকা ছাড়া
            Text("${fmtDate(t.date)}$note$bakiNote", fontSize = 11.sp, lineHeight = 12.sp, color = Color.Gray, textDecoration = deco)
        }
        Text(
            (if (credit) "+" else "-") + tk(t.amount),
            color = color,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            textDecoration = deco,
        )
        IconButton(onClick = onDelete, modifier = Modifier.size(36.dp)) {
            Icon(Icons.Default.Delete, contentDescription = "মুছুন", modifier = Modifier.size(18.dp))
        }
    }
}

/** নতুন লেনদেনের ফর্ম থেকে যা সেভ হবে। type: debit (খরচ) / credit (আয়) / lent (ধার দেওয়া) / loan (ধার নেওয়া) */
private class NewTxn(
    val type: String,
    val splits: List<Pair<Long?, Double>>,
    val category: String,
    val note: String,
    val baki: Boolean,
    val date: LocalDate,
    val person: String,
)

/** চারটি ধরনের একটি বাটন: বাছা থাকলে #191970 রঙের বক্স */
@Composable
private fun TypeButton(label: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val navy = Color(0xFF191970)
    val shape = RoundedCornerShape(8.dp)
    Box(
        modifier
            .height(42.dp)
            .clip(shape)
            .background(if (selected) navy else Color.Transparent)
            .border(1.dp, if (selected) navy else MaterialTheme.colorScheme.outline, shape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            label,
            fontSize = 12.sp,
            maxLines = 1,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            color = if (selected) Color.White else MaterialTheme.colorScheme.onSurface,
        )
    }
}

/**
 * নতুন লেনদেনের ফর্ম ও সেভের কাজ। ড্যাশবোর্ডের "এই মাসের খরচ" বক্সের নিচের "+" থেকে খোলে।
 * সেভ হলে বা বাতিলে [onDismiss] ডাকে
 */
@Composable
fun AddTxnFlow(vm: HisabViewModel, onDismiss: () -> Unit) {
    AddTxnDialog(
        accounts = vm.accounts,
        expenseCats = vm.categories.filter { it.kind == "expense" }.map { it.name },
        incomeCats = vm.categories.filter { it.kind == "income" }.map { it.name },
        // আগে সেভ করা ধারের নাম (সাম্প্রতিক আগে), সাজেশনের জন্য
        personSuggestions = vm.debts.values.flatten().sortedByDescending { it.id }.map { it.person }.distinct(),
        onDismiss = onDismiss,
        onSave = { n ->
            when (n.type) {
                "lent" -> vm.addDebt(Kind.LENT, n.person, n.note, n.splits, n.date)
                "loan" -> vm.addDebt(Kind.LOAN, n.person, n.note, n.splits, n.date)
                else -> {
                    // তালিকায় না থাকা নতুন খাত লিখলে নিজে থেকে সেভ হয়ে যায়
                    vm.addCategory(n.category, if (n.type == "debit") "expense" else "income")
                    if (n.baki) vm.addBakiExpense(n.splits.sumOf { it.second }, n.category, n.note, n.date)
                    else vm.addTxns(n.type, n.splits, n.category, n.note, n.date)
                }
            }
            onDismiss()
        },
    )
}

@Composable
private fun AddTxnDialog(
    accounts: List<Account>,
    expenseCats: List<String>,
    incomeCats: List<String>,
    personSuggestions: List<String>,
    onDismiss: () -> Unit,
    onSave: (NewTxn) -> Unit,
) {
    val ctx = LocalContext.current
    var type by remember { mutableStateOf("debit") }
    var lines by remember { mutableStateOf(listOf(SplitLine())) }
    var cat by remember { mutableStateOf("") }
    var person by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var baki by remember { mutableStateOf(false) }
    var date by remember { mutableStateOf(LocalDate.now()) }
    var pickDate by remember { mutableStateOf(false) }

    val isDebt = type == "lent" || type == "loan"

    // ধরন বদলালে অ্যাকাউন্ট বাছাই ও খাত আবার শুরু থেকে (টাকার পরিমাণ থাকে)
    fun pick(t: String) {
        type = t
        cat = ""
        if (t != "debit") baki = false
        lines = lines.map { it.copy(acc = null) }
    }

    FormDialog(
        title = "নতুন লেনদেন",
        centerTitle = true,
        confirmText = "সংরক্ষণ",
        onDismiss = onDismiss,
        onConfirm = {
            val splits = lines.splits()
            val c = cat.trim()
            val isBaki = type == "debit" && baki
            when {
                isDebt && person.isBlank() -> ctx.toast("নাম দিন")
                splits.isEmpty() -> ctx.toast("টাকার পরিমাণ দিন")
                isDebt && splits.any { it.first == null } -> ctx.toast("প্রতিটি টাকার জন্য অ্যাকাউন্ট সিলেক্ট করুন")
                !isDebt && c.isEmpty() -> ctx.toast("খাত দিন")
                // অ্যাকাউন্ট না বাছলে খরচ/আয় "অন্যান্য" অ্যাকাউন্টে যায়
                else -> onSave(
                    NewTxn(type, splits.map { it.first?.id to it.second }, c, note.trim(), isBaki, date, person.trim()),
                )
            }
        },
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            TypeButton("খরচ", type == "debit", Modifier.weight(1f)) { pick("debit") }
            TypeButton("আয়", type == "credit", Modifier.weight(1f)) { pick("credit") }
        }

        if (isDebt) {
            TextInput(person, { person = it }, if (type == "loan") "কার কাছ থেকে নিলেন" else "কাকে দিলেন")
            // নামের অক্ষর লিখলেই মিলে যাওয়া আগের নাম দেখায় (শুরুতে মিললে আগে), ট্যাপ করলে নাম বসে যায়
            val q = person.trim()
            val shown = if (q.isEmpty()) {
                emptyList()
            } else {
                personSuggestions
                    .filter { it.contains(q, ignoreCase = true) && !it.equals(q, ignoreCase = true) }
                    .sortedByDescending { it.startsWith(q, ignoreCase = true) }
                    .take(5)
            }
            if (shown.isNotEmpty()) {
                Surface(
                    tonalElevation = 3.dp,
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column {
                        shown.forEach { n ->
                            Text(
                                n,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { person = n }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                            )
                        }
                    }
                }
            }
        }

        if (type == "debit" && baki) {
            // বাকি খরচে অ্যাকাউন্ট থেকে টাকা কাটে না, তাই শুধু পরিমাণ
            MoneyField(lines.first().amount) { v -> lines = listOf(lines.first().copy(acc = null, amount = v)) }
        } else {
            SplitLines(
                // টাকা বেরিয়ে গেলে (খরচ / ধার দেওয়া) ০ ব্যালেন্সের অ্যাকাউন্ট দেখানো হয় না
                accounts = if (type == "debit" || type == "lent") accounts.withMoney() else accounts,
                lines = lines,
                onChange = { lines = it },
                accountLabel = when (type) {
                    "debit", "lent" -> "অ্যাকাউন্ট থেকে কাটবে"
                    else -> "অ্যাকাউন্টে জমা হবে"
                },
            )
        }

        if (!isDebt) {
            CategoryField(if (type == "debit") expenseCats else incomeCats, cat) { cat = it }
        }
        if (type == "debit") {
            Row(
                Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text("বাকি (এখনো টাকা দিইনি)")
                Switch(checked = baki, onCheckedChange = { baki = it })
            }
        }
        TextInput(note, { note = it }, "নোট")
        // সবার নিচে: আজকের তারিখ দেখায়, চাপলে আগের তারিখ বাছা যায়
        OutlinedButton(onClick = { pickDate = true }, modifier = Modifier.fillMaxWidth()) {
            Text("তারিখ: ${fmtDate(date.toString())}")
        }
    }

    if (pickDate) {
        // আজকের পরের তারিখ বাছা যায় না
        val todayUtc = LocalDate.now().atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        val state = rememberDatePickerState(
            initialSelectedDateMillis = date.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
            selectableDates = object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long): Boolean = utcTimeMillis <= todayUtc
                override fun isSelectableYear(year: Int): Boolean = year <= LocalDate.now().year
            },
        )
        DatePickerDialog(
            onDismissRequest = { pickDate = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { ms ->
                        date = Instant.ofEpochMilli(ms).atZone(ZoneOffset.UTC).toLocalDate()
                    }
                    pickDate = false
                }) { Text("ঠিক আছে") }
            },
            dismissButton = { TextButton(onClick = { pickDate = false }) { Text("বাতিল") } },
        ) {
            DatePicker(state = state)
        }
    }
}

/** একটি লাইনের তারিখ ও টাকার পরিমাণ এডিট (আজকের পরের তারিখ বাছা যায় না); ধার-খাতা থেকে ব্যবহার হয় */
@Composable
internal fun EditEntryDialog(
    title: String,
    initialAmount: Double,
    initialDate: String,
    onDismiss: () -> Unit,
    accounts: List<Account> = emptyList(),
    initialAccountId: Long? = null, // null হলে (একাধিক ভাগ) অ্যাকাউন্ট বদলানো যায় না
    accountLabel: String = "অ্যাকাউন্ট",
    onDelete: (() -> Unit)? = null, // দিলে "বাতিল"-এর জায়গায় "মুছুন" বাটন আসে (চাপলে আগে নিশ্চিত করে)
    note: MutableState<String>? = null, // দিলে "নোট (কমেন্টস)" ঘর দেখায়; সংরক্ষণে এই মানই নেওয়া হয়
    onSave: (amount: Double, date: LocalDate, accountId: Long?) -> Unit,
) {
    val ctx = LocalContext.current
    var confirmDelete by remember { mutableStateOf(false) }
    var account by remember(initialAccountId) { mutableStateOf(accounts.firstOrNull { it.id == initialAccountId }) }
    var amount by remember(initialAmount, initialDate) {
        mutableStateOf(initialAmount.let { if (it % 1.0 == 0.0) it.toLong().toString() else it.toString() })
    }
    var date by remember(initialAmount, initialDate) {
        mutableStateOf(runCatching { LocalDate.parse(initialDate.take(10)) }.getOrDefault(LocalDate.now()))
    }
    var pickDate by remember { mutableStateOf(false) }

    FormDialog(
        title = title,
        centerTitle = true,
        confirmText = "সংরক্ষণ",
        onDismiss = onDismiss,
        onDelete = if (onDelete != null) ({ confirmDelete = true }) else null,
        onConfirm = {
            val a = amount.toDoubleOrNull()
            if (a == null || a <= 0) ctx.toast("সঠিক পরিমাণ দিন") else onSave(a, date, account?.id)
        },
    ) {
        MoneyField(amount) { amount = it }
        if (account != null) {
            Picker(
                label = accountLabel,
                options = accounts,
                selected = account,
                text = { "${it.name} (${tk(it.balance)})" },
                fieldText = { it.name },
            ) { account = it }
        }
        if (note != null) TextInput(note.value, { note.value = it }, "নোট (কমেন্টস)")
        OutlinedButton(onClick = { pickDate = true }, modifier = Modifier.fillMaxWidth()) {
            Text("তারিখ: ${fmtDate(date.toString())}")
        }
    }

    if (confirmDelete && onDelete != null) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("এই লাইনটি মুছবেন?") },
            text = { Text("মুছলে অ্যাকাউন্টের ব্যালেন্স আগের অবস্থায় ফিরবে। প্রথম এন্ট্রি (ধার দেওয়া/নেওয়া) মুছলে সেই ধারের সব ফেরতও মুছে যাবে।") },
            confirmButton = {
                TextButton(onClick = { confirmDelete = false; onDelete() }) {
                    Text("মুছুন", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("বাতিল") } },
        )
    }

    if (pickDate) {
        val todayUtc = LocalDate.now().atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        val state = rememberDatePickerState(
            initialSelectedDateMillis = date.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
            selectableDates = object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long): Boolean = utcTimeMillis <= todayUtc
                override fun isSelectableYear(year: Int): Boolean = year <= LocalDate.now().year
            },
        )
        DatePickerDialog(
            onDismissRequest = { pickDate = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { ms ->
                        date = Instant.ofEpochMilli(ms).atZone(ZoneOffset.UTC).toLocalDate()
                    }
                    pickDate = false
                }) { Text("ঠিক আছে") }
            },
            dismissButton = { TextButton(onClick = { pickDate = false }) { Text("বাতিল") } },
        ) {
            DatePicker(state = state)
        }
    }
}

private val MONTHS_BN = listOf(
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
)

/** "2026-11" → "নভেম্বর ২০২৬" */
private fun monthLabel(ym: String): String {
    val p = ym.split("-")
    val m = p.getOrNull(1)?.toIntOrNull() ?: return ym
    val year = p[0].map { if (it in '0'..'9') '\u09E6' + (it - '0') else it }.joinToString("")
    return "${MONTHS_BN[(m - 1).coerceIn(0, 11)]} $year"
}

/** PDF এক্সপোর্টের অপশন: খাত ও মাস (দুটোই "সব" রাখা যায়) */
@Composable
private fun PdfDialog(vm: HisabViewModel, onDismiss: () -> Unit, onExport: (category: String?, month: String?, gallery: Boolean) -> Unit) {
    val allCat = "সব খাত"
    val allMonth = "সব মাস"
    val months = remember { vm.txnsFor(null).map { it.date.take(7) }.distinct().sortedDescending() }
    var cat by remember { mutableStateOf(vm.filter ?: allCat) }
    var month by remember { mutableStateOf(allMonth) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("PDF এক্সপোর্ট") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Picker(
                    label = "খাত",
                    options = listOf(allCat) + vm.usedCategories,
                    selected = cat,
                    text = { it },
                ) { cat = it }
                Picker(
                    label = "মাস",
                    options = listOf(allMonth) + months.map { monthLabel(it) },
                    selected = month,
                    text = { it },
                ) { month = it }
            }
        },
        // বাটন: PDF (Documents-এ) | GALLERY (ছবি হয়ে গ্যালারিতে) | বাতিল
        confirmButton = {
            val go = { gallery: Boolean ->
                val key = months.firstOrNull { monthLabel(it) == month }
                onExport(if (cat == allCat) null else cat, key, gallery)
            }
            Row {
                TextButton(onClick = { go(false) }) { Text("PDF") }
                TextButton(onClick = { go(true) }) { Text("GALLERY") }
                TextButton(onClick = onDismiss) { Text("বাতিল") }
            }
        },
    )
}
