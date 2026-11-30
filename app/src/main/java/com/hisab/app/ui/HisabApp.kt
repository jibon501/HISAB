package com.hisab.app.ui

import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.material3.FloatingActionButton
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.BoxWithConstraints
import com.hisab.app.data.Kind
import androidx.compose.foundation.pager.PagerDefaults
import androidx.compose.foundation.gestures.ScrollScope
import androidx.compose.foundation.gestures.TargetedFlingBehavior
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.SwapVert
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.hisab.app.HisabViewModel
import kotlinx.coroutines.launch

private data class NavTab(val label: String, val icon: ImageVector)

/** পেজার-এ মোট ৬টি পেজ: ড্যাশবোর্ড, দিছি, নিছি, লগবুক, নোট, অ্যাকাউন্ট ("ধার" ট্যাব = দিছি + নিছি) */
private const val PAGE_COUNT = 6

/** পেজের নম্বর → নিচের ৫টি ট্যাবের কোনটি */
private fun pageToTab(page: Int) = when (page) { 0 -> 0; 1, 2 -> 1; 3 -> 2; 4 -> 3; else -> 4 }

private val TABS = listOf(
    NavTab("ড্যাশবোর্ড", Icons.Default.Dashboard),
    NavTab("ধার", Icons.Default.SwapVert), // ভেতরে দিছি / নিছি বাছাই
    NavTab("লগবুক", Icons.Default.Receipt),
    NavTab("নোট", Icons.Default.Description),
    NavTab("অ্যাকাউন্ট", Icons.Default.AccountBalanceWallet),
)

/**
 * অ্যাপের মূল কাঠামো: নিচে ৫টি ট্যাব।
 * স্ক্রিন ধরে ডানে-বামে টানলেও ট্যাব বদলায়
 */
@Composable
fun HisabApp(vm: HisabViewModel = viewModel()) {
    val pager = rememberPagerState(pageCount = { PAGE_COUNT })
    val scope = rememberCoroutineScope()
    // ধার ট্যাবে সবশেষ কোন পেজে (দিছি=১ / নিছি=২) ছিলাম; ট্যাবে আবার চাপলে সেখানেই ফেরে
    var lastDebtPage by remember { mutableIntStateOf(1) }
    if (pager.currentPage in 1..2) lastDebtPage = pager.currentPage
    val currentTab = pageToTab(pager.currentPage)
    // উপরের "+" চাপলে সংশ্লিষ্ট পেজ (দিছি / নিছি) নতুন ধারের ফর্ম খোলে
    var addTickLent by remember { mutableIntStateOf(0) }
    var addTickLoan by remember { mutableIntStateOf(0) }

    // পেজ বদলাতে স্ক্রিনের ৩০% টানতে হবে; ঝটকার গতিবেগ ধরা হয় না, তাই হালকা টানে পেজ বদলায় না
    val baseFling = PagerDefaults.flingBehavior(state = pager, snapPositionalThreshold = 0.20f)
    val fling = remember(baseFling) {
        object : TargetedFlingBehavior {
            override suspend fun ScrollScope.performFling(
                initialVelocity: Float,
                onRemainingDistanceUpdated: (Float) -> Unit,
            ): Float = with(baseFling) { performFling(0f, onRemainingDistanceUpdated) }

            override suspend fun ScrollScope.performFling(initialVelocity: Float): Float =
                with(baseFling) { performFling(0f) }
        }
    }
    // ব্যাক চাপলে আগে ড্যাশবোর্ডে ফিরবে, ড্যাশবোর্ডে থাকলে তবেই অ্যাপ বন্ধ হবে
    BackHandler(enabled = pager.currentPage != 0) {
        scope.launch { pager.animateScrollToPage(0) }
    }

    Scaffold(
        containerColor = Slate50,
        // ফোনের স্ট্যাটাস বারের জায়গা সিস্টেম নিজেই ছাড়ে; এখানে আবার যোগ করলে উপরে দ্বিগুণ ফাঁকা হয়
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = {
            // ছোট নিচের বার: নিজের তৈরি (সিস্টেমের NavigationBar-এর উচ্চতা ৮০dp, সেটা বেশি বড়)
            Surface(color = Color.White, shadowElevation = 6.dp) {
                Column {
                    HorizontalDivider(color = Slate200)
                    Row(Modifier.fillMaxWidth().height(52.dp)) {
                        TABS.forEachIndexed { i, t ->
                            val selected = currentTab == i
                            val tint = if (selected) Emerald700 else Slate500
                            Column(
                                Modifier
                                    .weight(1f)
                                    .fillMaxHeight()
                                    .clickable(
                                        interactionSource = remember { MutableInteractionSource() },
                                        indication = null,
                                    ) {
                                        // ট্যাব → পেজ: ধার = সবশেষ দেখা দিছি/নিছি, বাকিগুলো ক্রমানুযায়ী
                                        val target = when (i) { 0 -> 0; 1 -> lastDebtPage; 2 -> 3; 3 -> 4; else -> 5 }
                                        if (pager.currentPage != target) scope.launch { pager.animateScrollToPage(target) }
                                    },
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center,
                            ) {
                                // আইকনের চারপাশের বক্স: আইকনের চেয়ে একটু বড়, নির্বাচিত হলে হালকা সবুজ
                                Box(
                                    Modifier
                                        .size(width = 36.dp, height = 26.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(if (selected) Emerald50 else Color.Transparent),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(t.icon, contentDescription = t.label, tint = tint, modifier = Modifier.size(22.dp))
                                }
                                Text(
                                    t.label,
                                    fontSize = 10.sp,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    color = tint,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }
        },
    ) { pad ->
        // দিছি | নিছি বাছাই বক্স ও ভাসমান "+" পেজের বাইরে স্থির: দিছি ↔ নিছি স্লাইডে এরা নড়ে না;
        // শুধু বাছাই-সবুজ অংশটা সরে। ধার ট্যাব ছেড়ে অন্য ট্যাবে গেলে এরা পেজের সঙ্গে সরে বেরিয়ে যায়
        val screenWidthPx = LocalConfiguration.current.screenWidthDp * LocalDensity.current.density
        // ধার ট্যাব = পজিশন ১ থেকে ২; তার বাইরে গেলে কতটা সরে যাবে (পর্দার প্রস্থের ভগ্নাংশ)
        fun shift(): Float {
            val pos = pager.currentPage + pager.currentPageOffsetFraction
            return when { pos < 1f -> 1f - pos; pos > 2f -> -(pos - 2f); else -> 0f }
        }
        Box(Modifier.padding(pad).fillMaxSize()) {
            // সব পেজ সবসময় আঁকা থাকে, তাই ট্যাব বদলালে ড্যাশবোর্ড নতুন করে আঁকা হয়ে লাফায় না
            HorizontalPager(
                state = pager,
                modifier = Modifier.fillMaxSize(),
                beyondViewportPageCount = PAGE_COUNT,
                flingBehavior = fling,
                // পেজ ছোট হলে পেজার ডিফল্টভাবে মাঝখানে বসায়; তাই উপরে বসাতে হয়
                verticalAlignment = Alignment.Top,
            ) { page ->
                Box(Modifier.fillMaxSize()) {
                    when (page) {
                        0 -> DashboardScreen(vm, isCurrent = pager.currentPage == 0)
                        1 -> DebtsScreen(vm, Kind.LENT, addTickLent)
                        2 -> DebtsScreen(vm, Kind.LOAN, addTickLoan)
                        3 -> TransactionsScreen(vm)
                        4 -> NotesScreen(vm)
                        else -> AccountsScreen(vm)
                    }
                }
            }
            DebtToggle(
                position = { pager.currentPage + pager.currentPageOffsetFraction },
                onSelect = { idx -> scope.launch { pager.animateScrollToPage(1 + idx) } },
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(horizontal = 12.dp, vertical = 6.dp)
                    .graphicsLayer { translationX = shift() * screenWidthPx },
            )
            FloatingActionButton(
                onClick = {
                    // এখন যে পেজ দেখা যাচ্ছে (দিছি / নিছি) সেটার ফর্ম খোলে
                    if (pager.currentPage == 2) addTickLoan++ else addTickLent++
                },
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp)
                    .graphicsLayer { translationX = shift() * screenWidthPx },
            ) {
                Icon(Icons.Default.Add, contentDescription = "নতুন যোগ")
            }
        }
    }
}

/** উপরের "দিছি | নিছি" বাছাই বক্স। সবুজ অংশটা পেজ-স্লাইডের সঙ্গে সঙ্গে সরে (position = পেজ + আংশিক টান) */
@Composable
private fun DebtToggle(position: () -> Float, onSelect: (Int) -> Unit, modifier: Modifier = Modifier) {
    // ধার ট্যাবের মধ্যে ০ (দিছি) থেকে ১ (নিছি)
    val fraction = (position() - 1f).coerceIn(0f, 1f)
    BoxWithConstraints(
        modifier
            .fillMaxWidth()
            .height(40.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(Slate100),
    ) {
        val half = maxWidth / 2
        Box(
            Modifier
                .offset(x = half * fraction)
                .width(half)
                .fillMaxHeight()
                .padding(3.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Emerald100),
        )
        Row(Modifier.fillMaxSize()) {
            listOf("দিছি", "নিছি").forEachIndexed { i, label ->
                Box(
                    Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .clickable(
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                        ) { onSelect(i) },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        label,
                        fontWeight = FontWeight.Bold,
                        color = if ((fraction < 0.5f) == (i == 0)) Emerald800 else Slate500,
                    )
                }
            }
        }
    }
}
