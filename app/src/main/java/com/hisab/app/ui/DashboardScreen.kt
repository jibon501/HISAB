package com.hisab.app.ui

import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.Lifecycle
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.layout.height
import androidx.compose.animation.core.tween
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.background
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Landscape
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.Savings
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Store
import androidx.compose.material.icons.filled.TrendingDown
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hisab.app.HisabViewModel
import com.hisab.app.data.Kind
import com.hisab.app.data.debtNets
import com.hisab.app.data.OTHER_ACCOUNT
import com.hisab.app.data.fmtDate

/** কোন কার্ডে ট্যাপ করা হয়েছে */
private enum class Detail {
    CASH, LENT, LOAN, EXPENSE, DPS, ASSET, OTHER
}

/** তালিকার একটি সারি। kind থাকলে (দেনা-পাওনা) নামে ট্যাপ করে এডিট করা যায় */
private data class DRow(
    val name: String,
    val value: Double,
    val sub: String? = null,
    val kind: String? = null,
    val payDebtId: Long? = null, // বাকি খরচ: ট্যাপ করলে পরিশোধ
)

/** হোম স্ক্রিন: সারসংক্ষেপ কার্ড। কার্ডে ট্যাপ করলে বিস্তারিত তালিকা */
@Composable
fun DashboardScreen(vm: HisabViewModel, isCurrent: Boolean = true) {
    val s = vm.summary
    var detail by remember { mutableStateOf<Detail?>(null) }
    var history by remember { mutableStateOf<Pair<String, String>?>(null) } // (ধরন, নাম)
    var paying by remember { mutableStateOf<Long?>(null) } // বাকি খরচের debt id

    // স্ক্রল নেই: সব কার্ড স্ক্রিনের উচ্চতা ভাগ করে নেয় (weight)
    Column(
        Modifier.fillMaxSize().padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // বড় সবুজ গ্রেডিয়েন্ট কার্ড (আয়াত / ক্যাশ ব্যালেন্স)
        HeroCashCard(s.cash, isCurrent, Modifier.weight(1.5f))
        // ধার দেওয়া / ধার নেওয়া পাশাপাশি
        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SummaryCard("ধার দেওয়া", s.lent, Emerald600, Emerald50, Icons.Default.TrendingUp, Modifier.weight(1f).fillMaxHeight()) { detail = Detail.LENT }
            SummaryCard("ধার নেওয়া", s.loan, Red600, Red50, Icons.Default.TrendingDown, Modifier.weight(1f).fillMaxHeight()) { detail = Detail.LOAN }
        }
        SummaryCard("এই মাসের খরচ", s.monthExpense, Purple600, Purple50, Icons.Default.ShoppingCart, Modifier.fillMaxWidth().weight(1f)) { detail = Detail.EXPENSE }
        // ডিপিএস / সম্পদ পাশাপাশি
        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SummaryCard("ডিপিএস মোট", s.dps, Indigo600, Indigo50, Icons.Default.Savings, Modifier.weight(1f).fillMaxHeight()) { detail = Detail.DPS }
            SummaryCard("সম্পদ", s.asset, Amber700, Amber50, Icons.Default.Landscape, Modifier.weight(1f).fillMaxHeight()) { detail = Detail.ASSET }
        }
        // "অন্যান্য"-এর ব্যালেন্স ০ হলে কার্ড লুকানো; ০ ছাড়া (ধনাত্মক বা ঋণাত্মক) থাকলে দেখায়
        if (s.other != 0.0) {
            SummaryCard("অন্যান্য", s.other, Slate600, Slate100, Icons.Default.MoreHoriz, Modifier.fillMaxWidth().weight(0.7f)) { detail = Detail.OTHER }
        }
    }

    // "এই মাসের খরচ" বক্সের নিচের "+" চাপলে নতুন লেনদেনের ফর্ম
    var showAdd by remember { mutableStateOf(false) }
    if (showAdd) AddTxnFlow(vm) { showAdd = false }

    detail?.let { d ->
        DetailDialog(
            rows = rowsFor(d, vm),
            // মাসের খরচ কার্ডে ট্যাপ করলে বাকির অংশ আলাদা দেখায়
            baki = if (d == Detail.EXPENSE) s.monthBaki else null,
            onEdit = { kind, person -> history = kind to person },
            onPay = { id -> paying = id },
            // নতুন লেনদেনের "+" শুধু মাসের খরচ বক্সে
            onAdd = if (d == Detail.EXPENSE) ({ showAdd = true }) else null,
            onDismiss = { detail = null },
        )
    }

    history?.let { (kind, person) ->
        DebtHistoryDialog(vm, kind, person) { history = null }
    }

    paying?.let { id ->
        PayBakiDialog(vm, id) { paying = null }
    }
}

/** কার্ড অনুযায়ী তালিকার সারি */
private fun rowsFor(d: Detail, vm: HisabViewModel): List<DRow> {
    fun accounts(vararg types: String) =
        // ব্যালেন্স ০ হলে দেখানো হয় না
        vm.accounts.filter { it.type in types && it.balance != 0.0 }.map { DRow(it.name, it.balance) }

    // দেওয়া ও নেওয়া মিলিয়ে প্রতি ব্যক্তির নিট: ধনাত্মক = ধার দেওয়া কার্ডে, ঋণাত্মক (নেওয়া বেশি) = ধার নেওয়া কার্ডে
    val nets = debtNets(vm.debts)
    fun owed(kind: String) = nets
        .filter { (_, n) -> if (kind == Kind.LENT) n > 0.0001 else n < -0.0001 }
        .map { (person, n) -> DRow(person, if (kind == Kind.LENT) n else -n, kind = kind) }
        .sortedByDescending { it.value }

    return when (d) {
        Detail.CASH -> accounts("cash", "mobile", "bank")
        Detail.LOAN -> owed(Kind.LOAN)
        Detail.LENT -> owed(Kind.LENT)
        Detail.DPS -> accounts("dps")
        Detail.ASSET -> vm.accounts
            .filter { it.type !in ASSET_EXCLUDED_TYPES && it.name != OTHER_ACCOUNT && it.type != "other" && it.balance != 0.0 }
            .map { DRow(it.name, it.balance) }
        Detail.OTHER -> vm.accounts
            .filter { (it.name == OTHER_ACCOUNT || it.type == "other") && it.balance != 0.0 }
            .map { DRow(it.name, it.balance) }
        Detail.EXPENSE -> vm.monthExpenses.map {
            DRow(
                it.title, it.amount,
                sub = if (it.remaining > 0) "বাকি ${tk(it.remaining)} • চাপলে পরিশোধ" else null,
                payDebtId = if (it.remaining > 0 && it.debtId > 0) it.debtId else null,
            )
        }
    }
}

/** তালিকা। কার্ডের নাম এখানে দেখানো হয় না; নিচে "বন্ধ করুন" বাটন */
@Composable
private fun DetailDialog(
    rows: List<DRow>,
    baki: Double?,
    onEdit: (kind: String, person: String) -> Unit,
    onPay: (debtId: Long) -> Unit,
    onAdd: (() -> Unit)?,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        text = {
            Box {
            Column(Modifier.padding(bottom = if (onAdd != null) 48.dp else 0.dp)) {
                Text(
                    "মোট: ${tk(rows.sumOf { it.value })}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                )
                if (baki != null) {
                    Text(
                        "বাকি: ${tk(baki)}",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFE53935),
                    )
                }
                HorizontalDivider(Modifier.padding(vertical = 8.dp))
                if (rows.isNotEmpty()) {
                    val ls = rememberLazyListState()
                    LazyColumn(Modifier.heightIn(max = 360.dp), state = ls, userScrollEnabled = ls.overflowing) {
                        items(rows) { row ->
                            val tap = row.kind
                            val pay = row.payDebtId
                            Row(
                                Modifier
                                    .fillMaxWidth()
                                    .then(
                                        when {
                                            tap != null -> Modifier.clickable { onEdit(tap, row.name) }
                                            pay != null -> Modifier.clickable { onPay(pay) }
                                            else -> Modifier
                                        }
                                    )
                                    .padding(vertical = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(
                                        row.name,
                                        color = if (tap != null) MaterialTheme.colorScheme.primary else Color.Unspecified,
                                    )
                                    if (row.sub != null) {
                                        Text(row.sub, fontSize = 12.sp, color = Color(0xFFE53935))
                                    }
                                }
                                Text(tk(row.value), fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
            // বক্সের নিচে একদম ডানে হালকা ভাসমান "+": নতুন লেনদেন
            if (onAdd != null) {
                FilledTonalIconButton(
                    onClick = onAdd,
                    modifier = Modifier.align(Alignment.BottomEnd),
                ) {
                    Icon(Icons.Default.Add, contentDescription = "নতুন লেনদেন")
                }
            }
            }
        },
        // বক্সের বাইরে চাপলে বা ব্যাক দিলে বন্ধ হয়, আলাদা বাটন নেই
        confirmButton = {},
    )
}

/** একজনের ধার-হিসাব: কবে কত ধার নেওয়া/দেওয়া, কবে কত ফেরত (শুধু দেখার জন্য, এডিট বা শেয়ার নেই) */
@Composable
private fun DebtHistoryDialog(vm: HisabViewModel, kind: String, person: String, onDismiss: () -> Unit) {
    val items = remember(person, vm.debts) { vm.personHistory(person) }
    AlertDialog(
        onDismissRequest = onDismiss,
        text = {
            Column(Modifier.autoVerticalScroll()) {
                DebtTable(person, items)
            }
        },
        // বক্সের বাইরে চাপলে বা ব্যাক দিলে বন্ধ হয়, আলাদা বাটন নেই
        confirmButton = {},
    )
}

/** বাকি খরচ পরিশোধ: অ্যাকাউন্ট বেছে টাকা দিলে সেই অ্যাকাউন্ট থেকে কাটবে, বাকি কমবে */
@Composable
private fun PayBakiDialog(vm: HisabViewModel, debtId: Long, onDone: () -> Unit) {
    val ctx = LocalContext.current
    val debt = vm.debts[Kind.SHOP].orEmpty().firstOrNull { it.id == debtId }
    if (debt == null) {
        LaunchedEffect(Unit) { onDone() }
        return
    }
    var amount by remember(debtId) {
        mutableStateOf(debt.remaining.let { r -> if (r % 1.0 == 0.0) r.toLong().toString() else r.toString() })
    }
    var acc by remember(debtId) { mutableStateOf<com.hisab.app.data.Account?>(null) }

    var confirmDelete by remember(debtId) { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDone,
        title = { Text("বাকি পরিশোধ") },
        text = {
            Column(
                modifier = Modifier.autoVerticalScroll(),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("${debt.person} • বাকি ${tk(debt.remaining)}")
                MoneyField(amount, { amount = it }, "কত টাকা দিচ্ছেন")
                Picker(
                    label = "অ্যাকাউন্ট থেকে কাটবে",
                    options = vm.accounts.withMoney(),
                    selected = acc,
                    text = { "${it.name} (${tk(it.balance)})" },
                ) { acc = it }
            }
        },
        // বাটন: পরিশোধ, বাতিল, মুছুন (ভুল বা পুরনো বাকি খরচ মুছে ফেলার জন্য)
        confirmButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                TextButton(onClick = {
                    val a = amount.toDoubleOrNull()
                    val ac = acc
                    when {
                        a == null || a <= 0 -> ctx.toast("সঠিক পরিমাণ দিন")
                        a > debt.remaining -> ctx.toast("বাকির চেয়ে বেশি দেওয়া যাবে না")
                        ac == null -> ctx.toast("অ্যাকাউন্ট সিলেক্ট করুন")
                        else -> {
                            vm.pay(debt, a, ac.id)
                            onDone()
                        }
                    }
                }) { Text("পরিশোধ") }
                TextButton(onClick = onDone) { Text("বাতিল") }
                TextButton(onClick = { confirmDelete = true }) {
                    Text("মুছুন", color = MaterialTheme.colorScheme.error)
                }
            }
        },
    )

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("\"${debt.person}\" মুছবেন?") },
            text = { Text("এই বাকি খরচ মাসের খরচ থেকে বাদ যাবে এবং এর আগের পরিশোধের লেনদেনও মুছে অ্যাকাউন্টের ব্যালেন্স আগের অবস্থায় ফিরবে।") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    vm.deleteDebt(debt.id)
                    onDone()
                }) { Text("মুছুন", color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("বাতিল") } },
        )
    }
}

/**
 * ক্যাশের বড় কার্ড (পান্না → টিল গ্রেডিয়েন্ট)। সবসময় প্রথমে আয়াত দেখায়;
 * চাপলে কার্ড ঘুরে ক্যাশ ব্যালেন্স দেখায়, আবার চাপলে আয়াতে ফেরে।
 * ব্যালেন্স লুকানো থাকে, চাপলেই দেখা যায় (কোনো বাটন নেই)।
 */
@Composable
private fun HeroCashCard(value: Double, isCurrent: Boolean, modifier: Modifier = Modifier) {
    // অ্যাপ খুললে সবসময় আয়াতের পিঠ উপরে থাকে
    var flipped by remember { mutableStateOf(false) }
    // অন্য ট্যাবে গেলে (বা ব্যাক চাপলে) কার্ড নিজে থেকে আয়াতের পিঠে ফেরে
    LaunchedEffect(isCurrent) { if (!isCurrent) flipped = false }
    // অ্যাপ ব্যাকগ্রাউন্ডে গেলেও ব্যালেন্স আবার লুকিয়ে যায়
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val obs = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_STOP) flipped = false }
        lifecycleOwner.lifecycle.addObserver(obs)
        onDispose { lifecycleOwner.lifecycle.removeObserver(obs) }
    }
    val rotation by animateFloatAsState(
        targetValue = if (flipped) 180f else 0f,
        animationSpec = tween(durationMillis = 600),
        label = "cashFlip",
    )
    val density = LocalDensity.current.density
    Box(
        modifier
            .fillMaxWidth()
            .graphicsLayer {
                rotationY = rotation
                cameraDistance = 14f * density // ঘোরার সময় পার্স্পেক্টিভ, যাতে কার্ড কাটা না পড়ে
            }
            .clip(RoundedCornerShape(20.dp))
            .background(Brush.linearGradient(listOf(Emerald800, Teal700)))
            .clickable { flipped = !flipped }
            .padding(horizontal = 12.dp, vertical = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        if (rotation <= 90f) {
            // সামনের পিঠ: আরবি আয়াত (একটু বড়) ও নিচে বাংলা অর্থ (ছোট)
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "ٱلْمَالُ وَٱلْبَنُونَ زِينَةُ ٱلْحَيَوٰةِ ٱلدُّنْيَا ۖ\nوَٱلْبَـٰقِيَـٰتُ ٱلصَّـٰلِحَـٰتُ خَيْرٌ عِندَ رَبِّكَ ثَوَابًا وَخَيْرٌ أَمَلًا",
                    fontSize = 15.sp,
                    lineHeight = 28.sp, // হরকত কাটা না পড়তে লাইনের উচ্চতা বেশি
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    textAlign = TextAlign.Center,
                    maxLines = 2, // ঠিক দুই লাইন
                )
                Text(
                    "সম্পদ ও সন্তান-সন্ততি দুনিয়ার জীবনের শোভা। আর স্থায়ী সৎকাজ তোমার রবের নিকট প্রতিদানে উত্তম এবং প্রত্যাশাতেও উত্তম। (আল-কাহফ ১৮:৪৬)",
                    fontSize = 11.sp,
                    lineHeight = 16.sp,
                    color = Emerald100,
                    textAlign = TextAlign.Center,
                    maxLines = 3,
                )
            }
        } else {
            // পেছনের পিঠ: ঘোরানো অবস্থায় লেখা উল্টে না যেতে আবার ১৮০° ঘোরানো
            Row(
                Modifier.fillMaxWidth().graphicsLayer { rotationY = 180f },
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("ক্যাশ ব্যালেন্স", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Emerald100)
                    Text(tk(value), fontSize = 32.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
                }
                Box(
                    Modifier.size(52.dp).clip(RoundedCornerShape(16.dp)).background(Color.White.copy(alpha = 0.18f)),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Default.Payments, contentDescription = null, tint = Color.White, modifier = Modifier.size(28.dp)) }
            }
        }
    }
}

/** সাদা ঘেরা কার্ড: নরম রঙের আইকন বক্স, শিরোনাম ও রঙিন অঙ্ক */
@Composable
private fun SummaryCard(
    title: String,
    value: Double,
    color: Color,
    soft: Color,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Card(
        modifier = modifier.clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, Slate200),
    ) {
        Column(
            Modifier.fillMaxSize().padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
        ) {
            Box(
                Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)).background(soft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(20.dp)) }
            Column {
                Text(title, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = Slate500)
                Text(tk(value), fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = color, maxLines = 1)
            }
        }
    }
}
