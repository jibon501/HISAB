package com.hisab.app.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import java.io.File
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import com.hisab.app.data.Txn
import com.hisab.app.data.fmtDate
import java.io.OutputStream

/**
 * লগবুকের তালিকা PDF করে, স্ক্রিনে যেভাবে দেখায় সেভাবেই:
 * খাত (ও নোট/বাকি), নিচে তারিখ, ডানে জমা (সবুজ +) বা খরচ (লাল -); ক্লিয়ার লেনদেন ধূসর ও কাটা দাগে।
 * একটা পরপর হালকা ধূসর ব্যাকগ্রাউন্ড। বাংলা লেখা ফোনের সিস্টেম ফন্টে আঁকা হয়।
 */
object TxnPdf {
    private const val W = 595 // A4 (পয়েন্ট)
    private const val H = 842
    private const val M = 32f
    private const val ROW = 34f
    private val GREEN = Color.rgb(0x2E, 0x7D, 0x32)
    private val RED = Color.rgb(0xC6, 0x28, 0x28)
    private val ORANGE = Color.rgb(0xFB, 0x8C, 0x00)

    private fun paint(size: Float, bold: Boolean = false, color: Int = Color.BLACK, right: Boolean = false) =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textSize = size
            this.color = color
            typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
            if (right) textAlign = Paint.Align.RIGHT
        }

    /** পাতা ভাঙার হিসাব রাখে: বর্তমান পাতা, ক্যানভাস ও y */
    private class Pg(val doc: PdfDocument) {
        var no = 1
        var page: PdfDocument.Page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, no).create())
        var c: Canvas = page.canvas
        var y = M
        fun newPage() {
            doc.finishPage(page)
            no++
            page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, no).create())
            c = page.canvas
            y = M
        }
        /** দরকারি জায়গা না থাকলে নতুন পাতা */
        fun need(h: Float) { if (y + h > H - M - 24f) newPage() }
        fun finish() = doc.finishPage(page)
    }

    /** একটি লেনদেনের সারি (স্ক্রিনের মতো) */
    private fun drawRow(g: Pg, t: Txn, i: Int) {
        val c = g.c
        val y = g.y
        val credit = t.type == "credit"
        val tint = if (t.cleared) Color.GRAY else if (credit) GREEN else RED
        val strike = t.cleared
        if (i % 2 == 1) c.drawRect(M - 6f, y, W - M + 6f, y + ROW, Paint().apply { color = Color.argb(18, 0, 0, 0) })
        val cat = paint(12f, bold = true, color = if (strike) Color.GRAY else Color.BLACK).apply { isStrikeThruText = strike }
        c.drawText(t.category, M, y + 14f, cat)
        val x = M + cat.measureText(t.category)
        if (t.baki) {
            val p = paint(10f, bold = true, color = if (strike) Color.GRAY else ORANGE).apply { isStrikeThruText = strike }
            c.drawText("  বাকি", x, y + 14f, p)
        } else if (t.category in DEBT_CATS && t.note.isNotBlank()) {
            val p = paint(10f, color = Color.GRAY).apply { isStrikeThruText = strike }
            c.drawText("  ${t.note}", x, y + 14f, p)
        }
        val note = if (t.note.isNotBlank() && !t.baki && t.category !in DEBT_CATS) " • ${t.note}" else ""
        val bakiNote = if (t.baki && t.note.isNotBlank()) " • ${t.note}" else ""
        c.drawText(
            "${fmtDate(t.date)}$note$bakiNote",
            M, y + 27f,
            paint(9.5f, color = Color.GRAY).apply { isStrikeThruText = strike },
        )
        c.drawText(
            (if (credit) "+" else "-") + tk(t.amount),
            W - M, y + 20f,
            paint(12f, bold = true, color = tint, right = true).apply { isStrikeThruText = strike },
        )
        g.y += ROW
    }

    /** সারিগুলো আঁকে, শেষে "মোট" (জমা − খরচ) */
    private fun drawSection(g: Pg, rows: List<Txn>) {
        rows.forEachIndexed { i, t ->
            g.need(ROW)
            drawRow(g, t, i)
        }
        g.need(30f)
        g.c.drawLine(M, g.y + 4f, W - M, g.y + 4f, paint(1f, color = Color.LTGRAY))
        val net = rows.sumOf { if (it.type == "credit") it.amount else -it.amount }
        g.c.drawText("মোট: ${tk(net)}", W - M, g.y + 22f, paint(12f, bold = true, right = true))
        g.y += 34f
    }

    /**
     * ক্রম: শিরোনাম → সব খাত একসাথে → প্রতিটি খাত আলাদা (উপমোটসহ) → সামারি।
     * subtitle-এ খাত ও সময়সীমা (শুরুর তারিখ থেকে এক্সপোর্টের তারিখ) থাকে।
     */
    fun write(out: OutputStream, title: String, subtitle: String, txns: List<Txn>) {
        val doc = PdfDocument()
        try {
            val g = Pg(doc)
            g.c.drawText(title, M, M + 16f, paint(18f, bold = true))
            g.c.drawText(subtitle, M, M + 34f, paint(10f, color = Color.GRAY))
            g.y = M + 46f
            g.c.drawLine(M, g.y, W - M, g.y, paint(1f, color = Color.LTGRAY))
            g.y += 10f

            if (txns.isEmpty()) {
                g.c.drawText("কোনো লেনদেন নেই", M, g.y + 24f, paint(12f))
            } else {
                // ১) সব খাত
                g.c.drawText("সব খাত", M, g.y + 12f, paint(13f, bold = true, color = Color.rgb(0x19, 0x19, 0x70)))
                g.y += 20f
                drawSection(g, txns)

                // ২) খাত অনুযায়ী আলাদা আলাদা (একটিমাত্র খাত হলে আর দরকার নেই)
                val groups = txns.groupBy { it.category }
                if (groups.size > 1) {
                    groups.entries
                        .sortedByDescending { e -> e.value.sumOf { it.amount } }
                        .forEach { (cat, rows) ->
                            g.need(ROW + 40f)
                            g.y += 8f
                            g.c.drawRect(M - 6f, g.y, W - M + 6f, g.y + 22f, Paint().apply { color = Color.argb(30, 25, 25, 112) })
                            g.c.drawText("খাত: $cat", M, g.y + 15f, paint(12f, bold = true, color = Color.rgb(0x19, 0x19, 0x70)))
                            g.y += 26f
                            drawSection(g, rows)
                        }
                }
                // ৩) সামারি (নতুন পাতায়)
                if (txns.any { it.category != "ট্রান্সফার" }) {
                    g.newPage()
                    writeSummary(g, txns)
                }
            }
            g.finish()
            doc.writeTo(out)
        } finally {
            doc.close()
        }
    }

    // বৃত্ত চার্টের রঙ
    private val PALETTE = intArrayOf(
        Color.rgb(0x2E, 0x7D, 0x32), Color.rgb(0x15, 0x65, 0xC0), Color.rgb(0xFB, 0x8C, 0x00),
        Color.rgb(0x8E, 0x24, 0xAA), Color.rgb(0xC6, 0x28, 0x28), Color.rgb(0x00, 0x83, 0x8F),
        Color.rgb(0x6D, 0x4C, 0x41), Color.rgb(0x54, 0x6E, 0x7A), Color.rgb(0x9E, 0x9D, 0x24),
    )

    /** সামারি: ট্রান্সফার বাদে (ট্রান্সফার একই টাকার আসা-যাওয়া, আয়-ব্যয় নয়) */
    private fun writeSummary(g: Pg, all: List<Txn>) {
        val txns = all.filter { it.category != "ট্রান্সফার" }
        if (txns.isEmpty()) return
        val income = txns.filter { it.type == "credit" }.groupBy { it.category }.mapValues { e -> e.value.sumOf { it.amount } }
        val expense = txns.filter { it.type != "credit" }.groupBy { it.category }.mapValues { e -> e.value.sumOf { it.amount } }
        val totalIn = income.values.sum()
        val totalOut = expense.values.sum()

        fun newPage() = g.newPage()
        var y = g.y
        g.c.drawText("সামারি", M, M + 16f, paint(18f, bold = true))
        g.c.drawText("ট্রান্সফার বাদে", M, M + 34f, paint(10f, color = Color.GRAY))
        y = M + 46f
        g.c.drawLine(M, y, W - M, y, paint(1f, color = Color.LTGRAY))
        y += 16f

        // বৃত্ত চার্ট: খরচের খাত অনুযায়ী (বড় ৮টি, বাকিগুলো "অন্যান্য খাত")
        if (totalOut > 0) {
            g.c.drawText("খরচের খাত অনুযায়ী ভাগ", M, y + 12f, paint(12f, bold = true))
            y += 22f
            val sorted = expense.entries.sortedByDescending { it.value }
            val top = sorted.take(8).map { it.key to it.value }.toMutableList()
            val rest = sorted.drop(8).sumOf { it.value }
            if (rest > 0) top += "অন্যান্য খাত" to rest
            val r = 70f
            val cx = M + r + 4f
            val cy = y + r
            val oval = RectF(cx - r, cy - r, cx + r, cy + r)
            var start = -90f
            top.forEachIndexed { i, (_, v) ->
                val sweep = (v / totalOut * 360.0).toFloat()
                g.c.drawArc(oval, start, sweep, true, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = PALETTE[i % PALETTE.size] })
                start += sweep
            }
            // ডানে ব্যাখ্যা: রঙ, খাত, শতাংশ
            var ly = y + 8f
            top.forEachIndexed { i, (name, v) ->
                g.c.drawRect(cx + r + 24f, ly - 9f, cx + r + 34f, ly + 1f, Paint().apply { color = PALETTE[i % PALETTE.size] })
                g.c.drawText("$name  ${"%.1f".format(v / totalOut * 100)}%", cx + r + 40f, ly, paint(10.5f))
                g.c.drawText(tk(v), W - M, ly, paint(10.5f, color = Color.GRAY, right = true))
                ly += 16f
            }
            y += maxOf(r * 2, top.size * 16f) + 20f
        }

        // খাত-ভিত্তিক মোট সারণি: খাত | আয় | ব্যয়
        if (y + 60f > H - M) { newPage(); y = g.y }
        g.c.drawText("সব খাতের মোট", M, y + 12f, paint(12f, bold = true))
        y += 20f
        g.c.drawText("আয়", W - M - 110f, y + 4f, paint(10f, bold = true, color = GREEN, right = true))
        g.c.drawText("ব্যয়", W - M, y + 4f, paint(10f, bold = true, color = RED, right = true))
        y += 10f
        g.c.drawLine(M, y, W - M, y, paint(1f, color = Color.LTGRAY))
        val cats = (income.keys + expense.keys).distinct().sortedByDescending { (income[it] ?: 0.0) + (expense[it] ?: 0.0) }
        cats.forEachIndexed { i, cat ->
            if (y + 22f > H - M - 90f) { newPage(); y = g.y }
            if (i % 2 == 1) g.c.drawRect(M - 6f, y, W - M + 6f, y + 22f, Paint().apply { color = Color.argb(18, 0, 0, 0) })
            g.c.drawText(cat, M, y + 15f, paint(11f))
            income[cat]?.let { g.c.drawText(tk(it), W - M - 110f, y + 15f, paint(11f, color = GREEN, right = true)) }
            expense[cat]?.let { g.c.drawText(tk(it), W - M, y + 15f, paint(11f, color = RED, right = true)) }
            y += 22f
        }

        // সবশেষে: মোট আয়, মোট ব্যয়, নিট (আয় − ব্যয়)
        if (y + 90f > H - M) { newPage(); y = g.y }
        g.c.drawLine(M, y + 4f, W - M, y + 4f, paint(1f, color = Color.LTGRAY))
        y += 24f
        g.c.drawText("মোট আয়", M, y, paint(12f, bold = true))
        g.c.drawText("+" + tk(totalIn), W - M, y, paint(12f, bold = true, color = GREEN, right = true))
        y += 20f
        g.c.drawText("মোট ব্যয়", M, y, paint(12f, bold = true))
        g.c.drawText("-" + tk(totalOut), W - M, y, paint(12f, bold = true, color = RED, right = true))
        y += 20f
        g.c.drawLine(M, y - 12f, W - M, y - 12f, paint(1f, color = Color.LTGRAY))
        val net = totalIn - totalOut
        g.c.drawText("নিট (আয় − ব্যয়)", M, y + 4f, paint(13f, bold = true))
        g.c.drawText(tk(net), W - M, y + 4f, paint(13f, bold = true, color = if (net >= 0) GREEN else RED, right = true))
    }

    /**
     * গ্যালারির জন্য: PDF-এর সব পাতা উপর-নিচ জুড়ে একটিমাত্র লম্বা ছবি (সাদা ব্যাকগ্রাউন্ড)।
     * পাতা বেশি হলে মেমোরি বাঁচাতে রেজোলিউশন নিজে থেকে কমে (সর্বোচ্চ ২ গুণ)
     */
    fun toSingleBitmap(ctx: Context, title: String, subtitle: String, txns: List<Txn>): Bitmap {
        val tmp = File.createTempFile("txn", ".pdf", ctx.cacheDir)
        try {
            tmp.outputStream().use { write(it, title, subtitle, txns) }
            ParcelFileDescriptor.open(tmp, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
                PdfRenderer(fd).use { r ->
                    val n = r.pageCount
                    val maxPixels = 24_000_000.0
                    val scale = minOf(2.0, Math.sqrt(maxPixels / (W.toDouble() * H * n))).toFloat().coerceAtLeast(0.6f)
                    val pw = (W * scale).toInt()
                    val ph = (H * scale).toInt()
                    val out = Bitmap.createBitmap(pw, ph * n, Bitmap.Config.ARGB_8888)
                    val canvas = Canvas(out)
                    canvas.drawColor(Color.WHITE)
                    for (i in 0 until n) {
                        r.openPage(i).use { pg ->
                            val bmp = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
                            Canvas(bmp).drawColor(Color.WHITE)
                            pg.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                            canvas.drawBitmap(bmp, 0f, (i * ph).toFloat(), null)
                            bmp.recycle()
                        }
                    }
                    return out
                }
            }
        } finally {
            tmp.delete()
        }
    }
}
