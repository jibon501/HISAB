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

    fun write(out: OutputStream, title: String, subtitle: String, txns: List<Txn>) {
        val doc = PdfDocument()
        try {
            var pageNo = 1
            var page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
            var c = page.canvas

            // শিরোনাম
            c.drawText(title, M, M + 16f, paint(18f, bold = true))
            c.drawText(subtitle, M, M + 34f, paint(10f, color = Color.GRAY))
            var y = M + 46f
            c.drawLine(M, y, W - M, y, paint(1f, color = Color.LTGRAY))
            y += 6f

            if (txns.isEmpty()) {
                c.drawText("কোনো লেনদেন নেই", M, y + 24f, paint(12f))
            }

            txns.forEachIndexed { i, t ->
                if (y + ROW > H - M - 24f) {
                    doc.finishPage(page)
                    pageNo++
                    page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
                    c = page.canvas
                    y = M
                }
                val credit = t.type == "credit"
                val tint = if (t.cleared) Color.GRAY else if (credit) GREEN else RED
                val strike = t.cleared

                if (i % 2 == 1) c.drawRect(M - 6f, y, W - M + 6f, y + ROW, Paint().apply { color = Color.argb(18, 0, 0, 0) })

                val cat = paint(12f, bold = true, color = if (strike) Color.GRAY else Color.BLACK).apply { isStrikeThruText = strike }
                c.drawText(t.category, M, y + 14f, cat)
                var x = M + cat.measureText(t.category)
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
                y += ROW
            }

            // মোট (জমা − খরচ), স্ক্রিনের নিচের "মোট" এর মতো
            if (txns.isNotEmpty()) {
                if (y + 30f > H - M) {
                    doc.finishPage(page)
                    pageNo++
                    page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
                    c = page.canvas
                    y = M
                }
                c.drawLine(M, y + 4f, W - M, y + 4f, paint(1f, color = Color.LTGRAY))
                val net = txns.sumOf { if (it.type == "credit") it.amount else -it.amount }
                c.drawText("মোট: ${tk(net)}", W - M, y + 22f, paint(12f, bold = true, right = true))
            }
            doc.finishPage(page)
            // সবশেষে সামারি পাতা: খাত-ভিত্তিক মোট, বৃত্ত চার্ট, মোট আয়-ব্যয়
            writeSummary(doc, pageNo + 1, txns)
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
    private fun writeSummary(doc: PdfDocument, startNo: Int, all: List<Txn>) {
        val txns = all.filter { it.category != "ট্রান্সফার" }
        if (txns.isEmpty()) return
        val income = txns.filter { it.type == "credit" }.groupBy { it.category }.mapValues { e -> e.value.sumOf { it.amount } }
        val expense = txns.filter { it.type != "credit" }.groupBy { it.category }.mapValues { e -> e.value.sumOf { it.amount } }
        val totalIn = income.values.sum()
        val totalOut = expense.values.sum()

        var pageNo = startNo
        var page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
        var c = page.canvas
        fun newPage() {
            doc.finishPage(page)
            pageNo++
            page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
            c = page.canvas
        }

        c.drawText("সামারি", M, M + 16f, paint(18f, bold = true))
        c.drawText("ট্রান্সফার বাদে", M, M + 34f, paint(10f, color = Color.GRAY))
        var y = M + 46f
        c.drawLine(M, y, W - M, y, paint(1f, color = Color.LTGRAY))
        y += 16f

        // বৃত্ত চার্ট: খরচের খাত অনুযায়ী (বড় ৮টি, বাকিগুলো "অন্যান্য খাত")
        if (totalOut > 0) {
            c.drawText("খরচের খাত অনুযায়ী ভাগ", M, y + 12f, paint(12f, bold = true))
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
                c.drawArc(oval, start, sweep, true, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = PALETTE[i % PALETTE.size] })
                start += sweep
            }
            // ডানে ব্যাখ্যা: রঙ, খাত, শতাংশ
            var ly = y + 8f
            top.forEachIndexed { i, (name, v) ->
                c.drawRect(cx + r + 24f, ly - 9f, cx + r + 34f, ly + 1f, Paint().apply { color = PALETTE[i % PALETTE.size] })
                c.drawText("$name  ${"%.1f".format(v / totalOut * 100)}%", cx + r + 40f, ly, paint(10.5f))
                c.drawText(tk(v), W - M, ly, paint(10.5f, color = Color.GRAY, right = true))
                ly += 16f
            }
            y += maxOf(r * 2, top.size * 16f) + 20f
        }

        // খাত-ভিত্তিক মোট সারণি: খাত | আয় | ব্যয়
        if (y + 60f > H - M) { newPage(); y = M }
        c.drawText("সব খাতের মোট", M, y + 12f, paint(12f, bold = true))
        y += 20f
        c.drawText("আয়", W - M - 110f, y + 4f, paint(10f, bold = true, color = GREEN, right = true))
        c.drawText("ব্যয়", W - M, y + 4f, paint(10f, bold = true, color = RED, right = true))
        y += 10f
        c.drawLine(M, y, W - M, y, paint(1f, color = Color.LTGRAY))
        val cats = (income.keys + expense.keys).distinct().sortedByDescending { (income[it] ?: 0.0) + (expense[it] ?: 0.0) }
        cats.forEachIndexed { i, cat ->
            if (y + 22f > H - M - 90f) { newPage(); y = M }
            if (i % 2 == 1) c.drawRect(M - 6f, y, W - M + 6f, y + 22f, Paint().apply { color = Color.argb(18, 0, 0, 0) })
            c.drawText(cat, M, y + 15f, paint(11f))
            income[cat]?.let { c.drawText(tk(it), W - M - 110f, y + 15f, paint(11f, color = GREEN, right = true)) }
            expense[cat]?.let { c.drawText(tk(it), W - M, y + 15f, paint(11f, color = RED, right = true)) }
            y += 22f
        }

        // সবশেষে: মোট আয়, মোট ব্যয়, নিট (আয় − ব্যয়)
        if (y + 90f > H - M) { newPage(); y = M }
        c.drawLine(M, y + 4f, W - M, y + 4f, paint(1f, color = Color.LTGRAY))
        y += 24f
        c.drawText("মোট আয়", M, y, paint(12f, bold = true))
        c.drawText("+" + tk(totalIn), W - M, y, paint(12f, bold = true, color = GREEN, right = true))
        y += 20f
        c.drawText("মোট ব্যয়", M, y, paint(12f, bold = true))
        c.drawText("-" + tk(totalOut), W - M, y, paint(12f, bold = true, color = RED, right = true))
        y += 20f
        c.drawLine(M, y - 12f, W - M, y - 12f, paint(1f, color = Color.LTGRAY))
        val net = totalIn - totalOut
        c.drawText("নিট (আয় − ব্যয়)", M, y + 4f, paint(13f, bold = true))
        c.drawText(tk(net), W - M, y + 4f, paint(13f, bold = true, color = if (net >= 0) GREEN else RED, right = true))
        doc.finishPage(page)
    }

    /** গ্যালারির জন্য: PDF-এর প্রতিটি পাতা একটি ছবি (সাদা ব্যাকগ্রাউন্ড, ২ গুণ রেজোলিউশন) */
    fun toBitmaps(ctx: Context, title: String, subtitle: String, txns: List<Txn>): List<Bitmap> {
        val tmp = File.createTempFile("txn", ".pdf", ctx.cacheDir)
        try {
            tmp.outputStream().use { write(it, title, subtitle, txns) }
            val result = mutableListOf<Bitmap>()
            ParcelFileDescriptor.open(tmp, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
                PdfRenderer(fd).use { r ->
                    for (i in 0 until r.pageCount) {
                        r.openPage(i).use { pg ->
                            val bmp = Bitmap.createBitmap(pg.width * 2, pg.height * 2, Bitmap.Config.ARGB_8888)
                            Canvas(bmp).drawColor(Color.WHITE)
                            pg.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                            result += bmp
                        }
                    }
                }
            }
            return result
        } finally {
            tmp.delete()
        }
    }
}
