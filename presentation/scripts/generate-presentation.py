import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# Colors — DokumenAI Enterprise Visual Identity
INDIGO = RGBColor(79, 70, 229)       # #4F46E5
INDIGO_DARK = RGBColor(49, 46, 129)  # #312E81
NAVY = RGBColor(15, 23, 42)          # #0F172A
NAVY_DEEP = RGBColor(17, 24, 39)     # #111827
SLATE = RGBColor(71, 85, 105)        # #475569
MUTED = RGBColor(100, 116, 139)      # #64748B
BG_LIGHT = RGBColor(250, 250, 255)   # #FAFAFF
WHITE = RGBColor(255, 255, 255)
INDIGO_TINT = RGBColor(238, 242, 255)# #EEF2FF
BORDER = RGBColor(203, 213, 225)     # #CBD5E1
EMERALD = RGBColor(5, 150, 105)      # #059669
EMERALD_TINT = RGBColor(236, 253, 245)
AMBER = RGBColor(217, 119, 6)        # #D97706
AMBER_TINT = RGBColor(255, 251, 235)
ROSE = RGBColor(225, 29, 72)         # #E11D48
ROSE_TINT = RGBColor(255, 241, 242)

FONT = "DejaVu Sans"

SS_DIR = "presentation/assets/screenshots"
VID_DIR = "presentation/assets/videos"
LOGO_PATH = "presentation/assets/logos/dokumenai_logo.png"
OUT_PPTX = "presentation/output/Techno_Computer_Business_Presentation.pptx"
FULL_VID = "presentation/output/Techno_Computer_Full_Demo.mp4"


def set_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_notes(slide, text):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text


def add_header(slide, kicker, title, slide_num, dark=False):
    # Top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.08))
    bar.fill.solid()
    bar.fill.fore_color.rgb = INDIGO
    bar.line.fill.background()

    # Kicker
    tb_k = slide.shapes.add_textbox(Inches(0.7), Inches(0.28), Inches(9.5), Inches(0.3))
    tf_k = tb_k.text_frame
    tf_k.word_wrap = True
    tf_k.margin_left = tf_k.margin_top = tf_k.margin_right = tf_k.margin_bottom = 0
    p_k = tf_k.paragraphs[0]
    p_k.text = kicker.upper()
    p_k.font.name = FONT
    p_k.font.size = Pt(10)
    p_k.font.bold = True
    p_k.font.color.rgb = RGBColor(165, 180, 252) if dark else INDIGO

    # Title
    tb_t = slide.shapes.add_textbox(Inches(0.7), Inches(0.55), Inches(11.2), Inches(0.55))
    tf_t = tb_t.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
    p_t = tf_t.paragraphs[0]
    p_t.text = title
    p_t.font.name = FONT
    p_t.font.size = Pt(24)
    p_t.font.bold = True
    p_t.font.color.rgb = WHITE if dark else NAVY

    # Footer
    tb_f = slide.shapes.add_textbox(Inches(0.7), Inches(7.08), Inches(8.0), Inches(0.28))
    tf_f = tb_f.text_frame
    tf_f.margin_left = tf_f.margin_top = tf_f.margin_right = tf_f.margin_bottom = 0
    p_f = tf_f.paragraphs[0]
    p_f.text = "DokumenAI Enterprise  |  Business Presentation & Product Demonstration"
    p_f.font.name = FONT
    p_f.font.size = Pt(9)
    p_f.font.color.rgb = RGBColor(148, 163, 184) if dark else MUTED

    tb_n = slide.shapes.add_textbox(Inches(11.8), Inches(7.08), Inches(0.85), Inches(0.28))
    tf_n = tb_n.text_frame
    tf_n.margin_left = tf_n.margin_top = tf_n.margin_right = tf_n.margin_bottom = 0
    p_n = tf_n.paragraphs[0]
    p_n.text = f"{slide_num} / 22"
    p_n.alignment = PP_ALIGN.RIGHT
    p_n.font.name = FONT
    p_n.font.size = Pt(9)
    p_n.font.bold = True
    p_n.font.color.rgb = RGBColor(148, 163, 184) if dark else MUTED


def add_card(slide, left, top, width, height, fill_color=WHITE, border_color=BORDER, radius=True):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    card = slide.shapes.add_shape(shape_type, Inches(left), Inches(top), Inches(width), Inches(height))
    if radius:
        card.adjustments[0] = 0.04
    card.fill.solid()
    card.fill.fore_color.rgb = fill_color
    if border_color:
        card.line.color.rgb = border_color
        card.line.width = Pt(1)
    else:
        card.line.fill.background()
    return card


def add_text(slide, left, top, width, height, text, size=12, bold=False, color=NAVY, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = text
    p.alignment = align
    p.font.name = FONT
    p.font.size = Pt(size)
    p.font.bold = bold
    p.font.color.rgb = color
    return tb


def add_bullets(slide, left, top, width, height, items, size=11.5, color=SLATE, space_after=6):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.text = f"•  {item}"
        p.space_after = Pt(space_after)
        p.font.name = FONT
        p.font.size = Pt(size)
        p.font.color.rgb = color
    return tb


def add_badge(slide, left, top, width, height, text, bg_color=INDIGO_TINT, text_color=INDIGO):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    b.adjustments[0] = 0.5
    b.fill.solid()
    b.fill.fore_color.rgb = bg_color
    b.line.fill.background()
    tf = b.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = text
    p.alignment = PP_ALIGN.CENTER
    p.font.name = FONT
    p.font.size = Pt(9.5)
    p.font.bold = True
    p.font.color.rgb = text_color
    return b


def add_screenshot(slide, img_name, left, top, width, height):
    path = os.path.join(SS_DIR, img_name)
    # Frame
    add_card(slide, left - 0.05, top - 0.05, width + 0.1, height + 0.1, WHITE, BORDER, radius=False)
    if os.path.exists(path):
        slide.shapes.add_picture(path, Inches(left), Inches(top), width=Inches(width), height=Inches(height))


def build():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1: COVER
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, NAVY)
    # Decorative geometric accent
    accent1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(0.22), Inches(7.5))
    accent1.fill.solid()
    accent1.fill.fore_color.rgb = INDIGO
    accent1.line.fill.background()

    accent2 = s1.shapes.add_shape(MSO_SHAPE.OVAL, Inches(9.2), Inches(-1.2), Inches(5.5), Inches(5.5))
    accent2.fill.solid()
    accent2.fill.fore_color.rgb = RGBColor(30, 27, 75)
    accent2.line.fill.background()

    if os.path.exists(LOGO_PATH):
        s1.shapes.add_picture(LOGO_PATH, Inches(1.0), Inches(1.3), width=Inches(0.85), height=Inches(0.85))
    add_text(s1, 2.0, 1.4, 5.0, 0.4, "DOKUMENAI ENTERPRISE", size=16, bold=True, color=RGBColor(165, 180, 252))
    add_text(s1, 2.0, 1.8, 5.0, 0.3, "PT Nusantara Teknologi Cipta Tbk", size=11, color=RGBColor(148, 163, 184))

    add_text(s1, 1.0, 2.6, 8.8, 1.5, "Intelligent Document Processing\n& Rekonsiliasi Pajak Enterprise", size=38, bold=True, color=WHITE)
    add_text(s1, 1.0, 4.3, 8.2, 0.9, "Otomasi ekstraksi e-Faktur DJP, Invoice Komersial, Purchase Order, dan Bukti Potong PPh dengan verifikasi Human-in-the-Loop, Audit Trail Forensik, dan Ekspor ERP.", size=14, color=RGBColor(203, 213, 225))

    add_badge(s1, 1.0, 5.65, 2.9, 0.42, "Business Presentation & Live Demo", INDIGO, WHITE)
    add_text(s1, 1.0, 6.4, 8.0, 0.4, "Project: prohject_technocomputer  •  Next.js 15 + Bun 1.4  •  2026", size=10.5, color=RGBColor(148, 163, 184))
    add_notes(s1, "Selamat datang pada presentasi bisnis dan demonstrasi produk DokumenAI Enterprise. Aplikasi ini merupakan platform Intelligent Document Processing kelas enterprise yang dirancang untuk menjawab tantangan operasional departemen keuangan dan perpajakan di Indonesia. Pada sesi ini, kita akan membahas latar belakang bisnis, permasalahan yang diselesaikan, arsitektur solusi, serta demonstrasi langsung aplikasi yang berjalan. Mari kita mulai dengan ringkasan eksekutif pada slide berikutnya.")

    # =========================================================================
    # SLIDE 2: EXECUTIVE SUMMARY
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    set_bg(s2, BG_LIGHT)
    add_header(s2, "Executive Summary", "Ringkasan Eksekutif DokumenAI Enterprise", 2)

    cards_s2 = [
        ("Apa yang Dibangun?", "Platform B2B SaaS Intelligent Document Processing (IDP) untuk mengekstrak, memvalidasi, dan menyalurkan data dokumen finansial & pajak Indonesia ke sistem ERP.", INDIGO),
        ("Tujuan Pembangunan", "Mengeliminasi entri data manual berulang, mencegah kesalahan aritmatika DPP/PPN, serta menyediakan jejak audit forensik yang siap diperiksa auditor.", EMERALD),
        ("Target Pengguna", "Finance & Tax Supervisor, Document Verification Specialist, CISO / Super Admin, dan External Compliance Auditor pada perusahaan multi-cabang.", AMBER),
        ("Nilai Bisnis Utama", "Standardisasi alur kerja Human-in-the-Loop (HITL), penguncian dokumen final, isolasi multi-entitas, dan kesiapan ekspor SAP, Oracle, serta DJP e-Faktur.", INDIGO_DARK),
    ]
    positions_2x2 = [(0.7, 1.45), (6.8, 1.45), (0.7, 4.15), (6.8, 4.15)]
    for (title, desc, col), (x, y) in zip(cards_s2, positions_2x2):
        add_card(s2, x, y, 5.8, 2.4, WHITE, BORDER)
        bar = s2.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(0.1), Inches(2.4))
        bar.fill.solid()
        bar.fill.fore_color.rgb = col
        bar.line.fill.background()
        add_text(s2, x + 0.35, y + 0.25, 5.1, 0.4, title, size=15, bold=True, color=NAVY)
        add_text(s2, x + 0.35, y + 0.78, 5.1, 1.4, desc, size=12, color=SLATE)
    add_notes(s2, "Slide ini merangkum gambaran besar DokumenAI Enterprise dalam empat pilar utama. Pertama, platform ini dibangun khusus untuk menangani dokumen komersial dan fiskal Indonesia seperti e-Faktur Pajak DJP, Invoice, Purchase Order, dan Bukti Potong PPh. Kedua, tujuan utamanya adalah menggantikan proses pengetikan manual dengan validasi terstruktur yang diawasi manusia. Ketiga, sistem dirancang untuk empat peran kunci di perusahaan multi-cabang. Keempat, nilai bisnis langsung terlihat pada konsistensi data, audit trail forensik, dan kesiapan integrasi ERP. Selanjutnya, mari kita lihat latar belakang bisnis yang mendorong lahirnya platform ini.")

    # =========================================================================
    # SLIDE 3: BUSINESS BACKGROUND
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    set_bg(s3, BG_LIGHT)
    add_header(s3, "Business Background", "Mengapa Pengelolaan Dokumen Finansial Perlu Transformasi?", 3)

    add_card(s3, 0.7, 1.45, 5.7, 5.2, WHITE, BORDER)
    add_text(s3, 1.0, 1.75, 5.1, 0.45, "Realitas Operasional Departemen Keuangan", size=16, bold=True, color=NAVY)
    add_bullets(s3, 1.0, 2.35, 5.1, 3.8, [
        "Departemen Accounts Payable (AP) & Pajak menerima ratusan hingga ribuan dokumen setiap bulan dari berbagai pemasok.",
        "Dokumen hadir dalam format tidak terstruktur: PDF digital, hasil pindaian buram, hingga kuitansi fisik.",
        "Regulasi perpajakan Indonesia menuntut akurasi tinggi pada NPWP, 16-digit NSFP, DPP, dan tarif PPN adaptif (11% / 12%).",
        "ERP korporat (SAP, Oracle, Dynamics) membutuhkan data terstruktur yang bersih sebelum jurnal hutang usaha dapat diposting."
    ], size=12, space_after=12)

    add_card(s3, 6.7, 1.45, 5.9, 5.2, INDIGO_TINT, INDIGO)
    add_text(s3, 7.05, 1.75, 5.2, 0.45, "Kesenjangan Alat Konvensional", size=16, bold=True, color=INDIGO_DARK)
    add_bullets(s3, 7.05, 2.35, 5.2, 3.8, [
        "PDF Reader & Cloud Storage biasa hanya menyimpan arsip pasif tanpa memahami isi transaksi.",
        "OCR berbasis template kaku mudah gagal ketika tata letak faktur vendor sedikit bergeser.",
        "Spreadsheet manual (Excel) tidak memiliki kontrol akses granular maupun rekam jejak perubahan nilai.",
        "Dibutuhkan mesin kognitif IDP dengan pengawasan Human-in-the-Loop agar kecepatan AI tetap terjaga akurasinya oleh akuntan."
    ], size=12, color=NAVY, space_after=12)
    add_notes(s3, "Latar belakang pembangunan DokumenAI Enterprise berangkat dari realitas operasional departemen keuangan dan perpajakan di Indonesia. Setiap bulan, tim AP harus memproses volume dokumen yang besar dengan format yang berbeda-beda dari tiap vendor. Di sisi lain, alat konvensional seperti penyimpanan cloud biasa atau spreadsheet tidak mampu memvalidasi aturan pajak Indonesia maupun mencatat jejak audit perubahan nominal. Oleh karena itu, diperlukan platform IDP terpadu yang menggabungkan otomatisasi ekstraksi dan validasi manusia. Pada slide berikutnya, kita akan membedah lima permasalahan bisnis utama yang diselesaikan aplikasi.")

    # =========================================================================
    # SLIDE 4: BUSINESS PROBLEMS
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    set_bg(s4, BG_LIGHT)
    add_header(s4, "Business Problems", "5 Permasalahan Kritis dalam Proses Manual", 4)

    problems = [
        ("01", "Entri Data Manual Lambat", "Staf AP mengetik ulang nomor faktur, DPP, PPN, dan puluhan baris item satu per satu ke sistem."),
        ("02", "Variasi Format Vendor", "Setiap pemasok memiliki tata letak faktur dan posisi kolom berbeda sehingga template kaku sering gagal."),
        ("03", "Selisih Aritmatika & Pajak", "Salah ketik NPWP, NSFP, atau selisih pembulatan PPN memicu koreksi fiskal dan gagal rekonsiliasi."),
        ("04", "Jejak Audit Lemah", "Koreksi nominal di spreadsheet terpisah tidak mencatat siapa pengubahnya, kapan, dan nilai sebelumnya."),
        ("05", "Fragmentasi Aplikasi", "Data harus disalin bolak-balik antara email vendor, portal DJP e-Faktur, dan sistem ERP korporat."),
    ]
    for i, (num, title, desc) in enumerate(problems):
        col = i % 3
        row = i // 3
        w = 3.8 if row == 0 else 5.8
        x = 0.7 + col * 4.05 if row == 0 else 0.7 + col * 6.05
        y = 1.45 + row * 2.7
        add_card(s4, x, y, w, 2.45, WHITE, BORDER)
        add_badge(s4, x + 0.25, y + 0.25, 0.55, 0.35, num, ROSE_TINT, ROSE)
        add_text(s4, x + 0.92, y + 0.26, w - 1.15, 0.4, title, size=14, bold=True, color=NAVY)
        add_text(s4, x + 0.25, y + 0.8, w - 0.5, 1.4, desc, size=11.5, color=SLATE)
    add_notes(s4, "Berdasarkan analisis repository dan kebutuhan operasional, terdapat lima permasalahan bisnis kritis yang ingin diselesaikan oleh DokumenAI Enterprise. Pertama, pengetikan manual yang menyita waktu kerja staf AP. Kedua, variasi tata letak faktur antar vendor yang menyulitkan pembacaan seragam. Ketiga, risiko kesalahan aritmatika DPP dan PPN serta salah ketik NPWP atau NSFP. Keempat, tidak adanya jejak audit yang jelas saat terjadi koreksi nominal. Kelima, fragmentasi antar sistem yang membuka celah duplikasi pembayaran. Selanjutnya, mari kita tinjau dampak operasional dari permasalahan tersebut sebelum aplikasi diimplementasikan.")

    # =========================================================================
    # SLIDE 5: BUSINESS IMPACT BEFORE IMPLEMENTATION
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    set_bg(s5, BG_LIGHT)
    add_header(s5, "Business Impact", "Dampak Operasional Sebelum Implementasi Sistem", 5)

    impacts = [
        ("Operasional & Siklus", AMBER, [
            "Siklus persetujuan faktur tertunda karena antrean verifikasi fisik dan manual.",
            "Potensi dokumen terselip antar cabang sebelum sampai ke tim keuangan pusat.",
            "Kesulitan melacak status dokumen yang sedang direview."
        ]),
        ("Produktivitas Tim", ROSE, [
            "Staf akuntansi tersita waktunya untuk pekerjaan repetitif mengetik ulang nota.",
            "Beban lembur meningkat tajam menjelang penutupan buku akhir bulan (closing).",
            "Tim ahli terpaksa memeriksa semua dokumen, bukan hanya dokumen anomali."
        ]),
        ("Kualitas & Kepatuhan", INDIGO, [
            "Risiko kesalahan input NPWP, NSFP, atau selisih pembulatan PPN sebelum masuk buku besar.",
            "Temuan audit internal/eksternal akibat tidak adanya log histori revisi nilai.",
            "Risiko duplikasi pembayaran faktur antar sistem."
        ]),
        ("Pengalaman Pengguna", EMERALD, [
            "Kelelahan mata verifikator saat mencocokkan angka kecil pada hasil scan buram.",
            "Keluhan vendor akibat keterlambatan konfirmasi dan pembayaran tagihan.",
            "Koordinasi antar-cabang dan tim audit berjalan lambat via email."
        ]),
    ]
    for i, (title, col, items) in enumerate(impacts):
        x = 0.7 + i * 3.05
        add_card(s5, x, 1.45, 2.85, 5.2, WHITE, BORDER)
        top_b = s5.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(1.45), Inches(2.85), Inches(0.12))
        top_b.fill.solid()
        top_b.fill.fore_color.rgb = col
        top_b.line.fill.background()
        add_text(s5, x + 0.22, 1.75, 2.4, 0.4, title, size=14, bold=True, color=NAVY)
        add_bullets(s5, x + 0.22, 2.3, 2.4, 4.1, items, size=10.8, space_after=10)
    add_notes(s5, "Permasalahan yang telah kita bahas sebelumnya berdampak langsung pada empat dimensi bisnis perusahaan. Dari sisi operasional, siklus persetujuan faktur menjadi lambat dan sulit dilacak lintas cabang. Dari sisi produktivitas, tim akuntansi menghabiskan waktu pada input repetitif terutama saat month-end closing. Dari sisi kepatuhan, ketiadaan jejak audit dan validasi pajak meningkatkan risiko temuan auditor. Sementara dari sisi pengalaman pengguna, verifikator mengalami kelelahan dan vendor mengeluhkan keterlambatan pembayaran. Mari kita lihat mengapa DokumenAI Enterprise merupakan solusi yang tepat pada slide berikutnya.")

    # =========================================================================
    # SLIDE 6: WHY THIS APPLICATION?
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    set_bg(s6, BG_LIGHT)
    add_header(s6, "Strategic Rationale", "Mengapa DokumenAI Enterprise Perlu Dibangun?", 6)

    add_card(s6, 0.7, 1.45, 6.2, 5.2, WHITE, BORDER)
    add_text(s6, 1.0, 1.75, 5.6, 0.45, "Relevansi Solusi Terhadap Kebutuhan Bisnis", size=16, bold=True, color=NAVY)
    add_bullets(s6, 1.0, 2.35, 5.6, 4.0, [
        "Dirancang spesifik untuk struktur dokumen fiskal Indonesia (e-Faktur NSFP 16-digit, NPWP, PPN 11%/12%, PPh 23/26).",
        "Menggabungkan kecepatan ekstraksi terstruktur dengan kepastian Human-in-the-Loop (HITL) — bukan sekadar OCR buta.",
        "Menyediakan pemisahan lingkungan Sandbox Demo (/demo/*) dan Enterprise Console (/dashboard/*) untuk evaluasi aman.",
        "Menerapkan aturan integritas pembukuan: dokumen yang sudah Approved/Rejected terkunci dari modifikasi."
    ], size=12, space_after=14)

    add_card(s6, 7.2, 1.45, 5.4, 2.45, INDIGO, None)
    add_text(s6, 7.55, 1.75, 4.7, 0.4, "Prinsip Desain Utama", size=15, bold=True, color=WHITE)
    add_text(s6, 7.55, 2.25, 4.7, 1.4, "“Zero AI-Slop UI” — Antarmuka enterprise yang tenang, padat informasi, dengan sorotan koordinat visual (bounding box) untuk mempercepat keputusan verifikator.", size=12, color=RGBColor(224, 231, 255))

    add_card(s6, 7.2, 4.2, 5.4, 2.45, WHITE, BORDER)
    add_text(s6, 7.55, 4.48, 4.7, 0.4, "Kesiapan Integrasi Ekosistem", size=15, bold=True, color=NAVY)
    add_text(s6, 7.55, 4.95, 4.7, 1.4, "Mendukung pemetaan skema ekspor standar ke SAP S/4HANA, Oracle Financials, Microsoft Dynamics, dan CSV SPT Pajak DJP serta konfigurasi Webhook REST API.", size=12, color=SLATE)
    add_notes(s6, "Mengapa aplikasi ini perlu dibangun? Karena solusi OCR generik tidak memahami konteks perpajakan Indonesia maupun tata kelola audit korporasi. DokumenAI Enterprise hadir dengan dukungan spesifik format e-Faktur, tarif PPN adaptif 11 dan 12 persen, serta mekanisme penguncian dokumen final agar integritas pembukuan terjaga. Selain itu, prinsip desain antarmuka yang tenang memudahkan verifikator bekerja cepat tanpa distraksi. Selanjutnya, kita akan merumuskan tujuan bisnis utama dari pembangunan aplikasi ini.")

    # =========================================================================
    # SLIDE 7: BUSINESS OBJECTIVES
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    set_bg(s7, BG_LIGHT)
    add_header(s7, "Business Objectives", "Tujuan Utama Pembangunan Aplikasi", 7)

    objs = [
        ("1. Otomasi Ekstraksi & Batch Ingestion", "Mempercepat proses penerimaan dokumen finansial dari unggahan massal menjadi data key-value pairs terstruktur lengkap dengan confidence score.", INDIGO),
        ("2. Akurasi & Kepatuhan Fiskal", "Menjamin validasi aritmatika DPP + PPN (11%/12%) dan format NPWP/NSFP melalui antrean verifikasi Human-in-the-Loop sebelum posting.", EMERALD),
        ("3. Tata Kelola & Audit Forensik", "Mencatat seluruh aktivitas pengguna secara append-only (aktor, peran, IP, timestamp ISO, dan nilai sebelum-sesudah) serta isolasi RBAC.", AMBER),
        ("4. Interoperabilitas Sistem ERP", "Menyediakan ekspor terpetakan (CSV, JSON, Excel) dan manajemen konektor Webhook/API agar data siap dikirim ke SAP, Oracle, dan DJP.", INDIGO_DARK),
    ]
    for i, (t, d, c) in enumerate(objs):
        y = 1.45 + i * 1.35
        add_card(s7, 0.7, y, 11.9, 1.15, WHITE, BORDER)
        bar = s7.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.7), Inches(y), Inches(0.12), Inches(1.15))
        bar.fill.solid()
        bar.fill.fore_color.rgb = c
        bar.line.fill.background()
        add_text(s7, 1.05, y + 0.16, 11.2, 0.35, t, size=14, bold=True, color=NAVY)
        add_text(s7, 1.05, y + 0.55, 11.2, 0.48, d, size=11.5, color=SLATE)
    add_notes(s7, "Ada empat tujuan bisnis utama yang mendasari pengembangan DokumenAI Enterprise. Pertama, mengotomasi proses ekstraksi dokumen melalui fitur batch upload dan profiling. Kedua, menjaga akurasi akuntansi dan kepatuhan pajak Indonesia lewat verifikasi Human-in-the-Loop. Ketiga, membangun tata kelola perusahaan yang transparan melalui audit trail forensik dan kontrol akses berbasis peran. Keempat, menjembatani data dokumen menuju sistem ERP korporat melalui ekspor terpetakan dan webhook. Pada slide berikutnya, kita akan melihat siapa saja target pengguna dan stakeholder yang menggunakan sistem ini.")

    # =========================================================================
    # SLIDE 8: TARGET USERS & STAKEHOLDERS
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    set_bg(s8, BG_LIGHT)
    add_header(s8, "Target Users & Personas", "Peran Pengguna & Stakeholder dalam Sistem", 8)

    personas = [
        ("Dewi Lestari, S.E., Ak., CA", "Finance & Tax Supervisor", "Approval & Tax", INDIGO, [
            "Mengawasi validitas faktur vendor & kepatuhan PPN/PPh.",
            "Memberikan persetujuan akhir (Approve/Reject) dan mengekspor rekonsiliasi ke SAP/Oracle."
        ]),
        ("Budi Santoso, S.Kom., M.T.", "Super Admin / CISO", "Full Control", INDIGO_DARK, [
            "Mengelola keamanan data, matriks 16 izin RBAC, dan isolasi entitas perusahaan.",
            "Mengatur parameter threshold AI, tarif PPN, dan konektor Webhook/API."
        ]),
        ("Rizky Pratama", "Document Verification Specialist", "HITL Operator", EMERALD, [
            "Mengunggah batch dokumen masuk dan memantau antrean ekstraksi.",
            "Memeriksa field berisiko di Workspace HITL dengan bantuan sorotan bounding box."
        ]),
        ("Siti Rahmawati, S.Ak., CISA", "External Compliance Auditor", "Read & Audit", AMBER, [
            "Menguji kepatuhan pembukuan dan menelusuri histori koreksi nilai transaksi.",
            "Mengekspor log audit forensik (CSV/Excel) untuk kebutuhan pemeriksaan."
        ]),
    ]
    for i, (name, role, badge_txt, col, pts) in enumerate(personas):
        x = 0.7 + (i % 2) * 6.1
        y = 1.45 + (i // 2) * 2.7
        add_card(s8, x, y, 5.8, 2.45, WHITE, BORDER)
        add_badge(s8, x + 4.15, y + 0.22, 1.4, 0.32, badge_txt, INDIGO_TINT, col)
        add_text(s8, x + 0.3, y + 0.2, 3.7, 0.38, name, size=14, bold=True, color=NAVY)
        add_text(s8, x + 0.3, y + 0.58, 4.0, 0.3, role, size=11, bold=True, color=col)
        add_bullets(s8, x + 0.3, y + 1.0, 5.2, 1.3, pts, size=11, space_after=6)
    add_notes(s8, "Berdasarkan implementasi RBAC dan persona di dalam repository, terdapat empat kelompok pengguna utama. Finance & Tax Supervisor bertanggung jawab atas persetujuan akhir dan ekspor ERP. CISO atau Super Admin memegang kendali atas hak akses tim, isolasi multi-entitas, serta konfigurasi webhook. Document Verification Specialist fokus pada unggah batch dan koreksi field di workspace Human-in-the-Loop. Terakhir, Compliance Auditor memiliki akses baca dan ekspor log audit forensik. Selanjutnya, mari kita lihat bagaimana setiap masalah bisnis dipetakan ke fitur aplikasi.")

    # =========================================================================
    # SLIDE 9: PROPOSED SOLUTION (Problem -> Feature -> Outcome)
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    set_bg(s9, BG_LIGHT)
    add_header(s9, "Proposed Solution", "Pemetaan Solusi: Problem → Feature → Business Outcome", 9)

    rows_s9 = [
        ("Entri manual berulang & lambat", "Batch Upload & Ingestion Queue", "Dokumen masuk terproses terstruktur ke antrean verifikasi."),
        ("Kesalahan baca & selisih PPN", "HITL Verification + Bounding Box", "Verifikator fokus pada field bertanda warning dengan validasi cepat."),
        ("Dokumen hilang / sulit dicari", "Unified Document Repository", "Arsip terpusat dengan filter multi-dimensi & penguncian dokumen final."),
        ("Revisi nilai tidak terlacak", "Forensic Audit Trail (Append-Only)", "Setiap aksi tercatat permanen dengan aktor, IP, timestamp, & diff nilai."),
        ("Format antar-ERP berbeda", "ERP Export & Webhook Connectors", "Data approved siap diunduh dalam format SAP, Oracle, & DJP e-Faktur."),
    ]
    # Column headers
    add_badge(s9, 0.7, 1.35, 3.6, 0.4, "BUSINESS PROBLEM", ROSE_TINT, ROSE)
    add_badge(s9, 4.85, 1.35, 3.6, 0.4, "APPLICATION FEATURE", INDIGO_TINT, INDIGO)
    add_badge(s9, 9.0, 1.35, 3.6, 0.4, "BUSINESS OUTCOME", EMERALD_TINT, EMERALD)

    for i, (prob, feat, outc) in enumerate(rows_s9):
        y = 1.92 + i * 0.98
        add_card(s9, 0.7, y, 3.6, 0.82, WHITE, BORDER)
        add_text(s9, 0.88, y + 0.18, 3.25, 0.5, prob, size=11, color=SLATE)

        add_text(s9, 4.35, y + 0.2, 0.45, 0.4, "→", size=18, bold=True, color=INDIGO, align=PP_ALIGN.CENTER)

        add_card(s9, 4.85, y, 3.6, 0.82, INDIGO_TINT, INDIGO)
        add_text(s9, 5.03, y + 0.18, 3.25, 0.5, feat, size=11.5, bold=True, color=INDIGO_DARK)

        add_text(s9, 8.5, y + 0.2, 0.45, 0.4, "→", size=18, bold=True, color=EMERALD, align=PP_ALIGN.CENTER)

        add_card(s9, 9.0, y, 3.6, 0.82, EMERALD_TINT, EMERALD)
        add_text(s9, 9.18, y + 0.18, 3.25, 0.5, outc, size=11, color=NAVY)
    add_notes(s9, "Diagram ini menunjukkan hubungan langsung antara masalah bisnis, fitur aplikasi yang dibangun, dan hasil operasional yang dicapai. Masalah entri manual dijawab oleh fitur Batch Upload. Risiko selisih pajak dan salah baca dijawab oleh HITL Verification Workspace dengan sorotan bounding box. Kebutuhan arsip dijawab oleh Unified Repository, transparansi dijawab oleh Forensic Audit Trail, dan integrasi dijawab oleh modul Ekspor ERP. Pada slide selanjutnya, mari kita bandingkan alur kerja sebelum dan sesudah menggunakan aplikasi.")

    # =========================================================================
    # SLIDE 10: BUSINESS PROCESS BEFORE & AFTER
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    set_bg(s10, BG_LIGHT)
    add_header(s10, "Process Comparison", "Perbandingan Alur Bisnis: Sebelum vs. Sesudah", 10)

    add_card(s10, 0.7, 1.45, 5.8, 5.2, WHITE, ROSE)
    add_badge(s10, 1.0, 1.72, 3.1, 0.36, "SEBELUM (Business Inference)", ROSE_TINT, ROSE)
    add_bullets(s10, 1.0, 2.3, 5.2, 4.0, [
        "Faktur diterima tersebar via email cabang atau berkas fisik.",
        "Staf AP membaca visual dan mengetik ulang seluruh angka ke Excel / ERP.",
        "Pengecekan NPWP, NSFP, dan perhitungan PPN dilakukan manual tanpa sistem peringatan.",
        "Perubahan nominal dilakukan tanpa log histori siapa pengubahnya.",
        "Rekonsiliasi akhir bulan memakan waktu lama dan rawan selisih."
    ], size=12, space_after=12)

    add_card(s10, 6.8, 1.45, 5.8, 5.2, WHITE, EMERALD)
    add_badge(s10, 7.1, 1.72, 3.2, 0.36, "SESUDAH (DokumenAI Enterprise)", EMERALD_TINT, EMERALD)
    add_bullets(s10, 7.1, 2.3, 5.2, 4.0, [
        "Dokumen diunggah terpusat via Batch Upload dengan profil tipe dokumen.",
        "Sistem mengekstrak field kunci dan menandai skor keyakinan otomatis.",
        "Verifikator memeriksa field berisiko di Workspace HITL dengan sorotan bounding box.",
        "Dokumen Approved/Rejected terkunci permanen & tercatat di Audit Trail Forensik.",
        "Data terverifikasi langsung siap diekspor ke format SAP, Oracle, atau DJP."
    ], size=12, color=NAVY, space_after=12)
    add_notes(s10, "Slide ini membandingkan proses bisnis konvensional dengan alur kerja baru di DokumenAI Enterprise. Sebagai catatan transparansi, kondisi sebelum implementasi disusun sebagai business inference berdasarkan latar belakang pada dokumentasi proyek, sedangkan kondisi sesudah mencerminkan alur aktual yang berjalan di aplikasi. Perubahan paling mendasar adalah pergeseran dari pengetikan ulang seluruh data menjadi verifikasi terfokus berbasis pengecualian serta penguncian status dokumen final. Berikutnya, mari kita lihat tampilan dashboard utama aplikasi.")

    # =========================================================================
    # SLIDE 11: APPLICATION OVERVIEW (Real Screenshot)
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    set_bg(s11, BG_LIGHT)
    add_header(s11, "Application Overview", "Gambaran Umum Konsol Operasional DokumenAI", 11)

    add_screenshot(s11, "03_dashboard_overview.png", 0.7, 1.4, 7.8, 4.4)
    add_card(s11, 8.75, 1.4, 3.85, 5.3, WHITE, BORDER)
    add_text(s11, 9.0, 1.65, 3.35, 0.4, "8 Modul Terintegrasi", size=15, bold=True, color=NAVY)
    add_bullets(s11, 9.0, 2.15, 3.35, 4.3, [
        "Ringkasan Utama: KPI real-time & 4 grafik analitik operasional.",
        "Unggah Batch: Ingestion massal & draf antrean.",
        "Antrean Verifikasi: Split-view HITL + bounding box.",
        "Repositori Dokumen: Arsip terfilter & kunci metadata.",
        "Ekspor & Integrasi: SAP, Oracle, DJP & konektor API.",
        "Audit Trail Forensik: Log aktivitas append-only.",
        "Tim & Hak Akses: Matriks RBAC 16 izin.",
        "Pengaturan Workspace: Threshold AI, PPN, Webhook."
    ], size=10.5, space_after=7)
    add_text(s11, 0.7, 5.95, 7.8, 0.65, "Tangkapan layar asli dari /demo/dashboard (1920×1080) menampilkan metrik total dokumen, antrean HITL, rata-rata skor keyakinan AI, serta isolasi scope perusahaan & departemen.", size=10.5, color=SLATE)
    add_notes(s11, "Ini adalah tampilan asli Dashboard Operasional Utama DokumenAI Enterprise yang diambil langsung dari aplikasi berjalan. Di sisi kiri terdapat navigasi delapan modul utama yang mencakup seluruh siklus hidup dokumen. Di bagian tengah tersedia kartu KPI real-time, filter periode, filter status, serta pemilih entitas perusahaan dan departemen. Visualisasi ini membantu supervisor memantau bottleneck antrean verifikasi secara langsung. Mari kita telusuri alur kerja end-to-end aplikasi pada slide berikutnya.")

    # =========================================================================
    # SLIDE 12: APPLICATION WORKFLOW
    # =========================================================================
    s12 = prs.slides.add_slide(blank)
    set_bg(s12, BG_LIGHT)
    add_header(s12, "Application Workflow", "Alur Kerja End-to-End di dalam Aplikasi", 12)

    steps_wf = [
        ("1. Login & Scope", "Pilih persona demo atau akun enterprise; sistem terapkan isolasi perusahaan & departemen."),
        ("2. Batch Upload", "Unggah file PDF/gambar atau proses draf batch; hitung DPP & PPN otomatis."),
        ("3. AI Profiling", "Ekstraksi key-value pairs, line items, koordinat bounding box, & confidence score."),
        ("4. HITL Review", "Periksa dokumen di split-screen workspace; koreksi field warning & isi catatan."),
        ("5. Finalisasi", "Approve atau Reject dokumen; status terkunci permanen & dicatat ke Audit Trail."),
        ("6. ERP Export", "Agregasi dokumen Approved ke skema SAP, Oracle, DJP e-Faktur, atau Webhook."),
    ]
    for i, (st, sd) in enumerate(steps_wf):
        col = i % 3
        row = i // 3
        x = 0.7 + col * 4.15
        y = 1.55 + row * 2.6
        add_card(s12, x, y, 3.65, 2.15, WHITE, INDIGO if i in (2, 3) else BORDER)
        add_badge(s12, x + 0.25, y + 0.22, 1.55, 0.34, st, INDIGO if i in (2, 3) else INDIGO_TINT, WHITE if i in (2, 3) else INDIGO)
        add_text(s12, x + 0.25, y + 0.75, 3.15, 1.2, sd, size=11.5, color=SLATE)
        if col < 2:
            add_text(s12, x + 3.72, y + 0.85, 0.38, 0.4, "→", size=20, bold=True, color=INDIGO, align=PP_ALIGN.CENTER)
    add_notes(s12, "Diagram ini menggambarkan enam tahapan alur kerja yang benar-benar diimplementasikan di dalam kode sumber aplikasi. Proses dimulai dari autentikasi dan penentuan scope entitas, dilanjutkan dengan unggah batch yang menghasilkan draf dokumen berstatus needs_review. Selanjutnya mesin simulasi deterministik memetakan field dan bounding box agar siap ditinjau pada tahap HITL Review. Setelah supervisor menyetujui atau menolak dokumen, statusnya terkunci dan tercatat permanen di Audit Trail sebelum masuk ke tahap ekspor ERP. Mari kita lihat demonstrasi fitur-fitur utama tersebut secara mendetail.")

    # =========================================================================
    # SLIDE 13: FEATURE SHOWCASE 1 — BATCH UPLOAD & INGESTION
    # =========================================================================
    s13 = prs.slides.add_slide(blank)
    set_bg(s13, BG_LIGHT)
    add_header(s13, "Feature Showcase 1", "Batch Upload & Deterministic Ingestion Pipeline", 13)

    add_card(s13, 0.7, 1.4, 4.5, 5.25, WHITE, BORDER)
    add_text(s13, 0.95, 1.65, 4.0, 0.4, "Unggah Massal & Profiling Cepat", size=15, bold=True, color=NAVY)
    add_bullets(s13, 0.95, 2.15, 4.0, 3.5, [
        "Masalah: Input faktur satu per satu memperlambat operasional harian tim AP.",
        "Solusi: Drag-and-drop file PDF/gambar beserta pengelolaan antrean draf batch (BatchService).",
        "Cara Kerja: Pilih jenis dokumen (e-Faktur, PO, Invoice, PPh), isi vendor & nominal DPP, sistem otomatis menghitung PPN 11% dan membuat DocumentRecord.",
        "Manfaat: Mempercepat intake dokumen dan langsung mencatat event BATCH_INGESTION_COMPLETED ke Audit Trail."
    ], size=10.8, space_after=9)
    add_badge(s13, 0.95, 5.95, 3.9, 0.4, "▶ Video Demo: 02_batch_upload_workflow.mp4", INDIGO_TINT, INDIGO)

    add_screenshot(s13, "04_batch_upload.png", 5.45, 1.4, 7.15, 4.1)
    add_text(s13, 5.45, 5.65, 7.15, 0.8, "Tampilan asli halaman /demo/dashboard/upload menampilkan daftar draf batch, filter status (Draft/Siap), serta tombol aksi tambah dan proses batch ke antrean verifikasi.", size=10.5, color=SLATE)
    add_notes(s13, "Fitur unggulan pertama adalah Batch Upload dan Ingestion Pipeline. Fitur ini menyelesaikan masalah lambatnya pemasukan dokumen satu per satu dengan menyediakan antrean draf batch yang terstruktur. Operator dapat mengunggah berkas, memilih tipe dokumen fiskal maupun komersial, dan sistem secara otomatis menghitung komponen PPN sebelum mengirimnya ke antrean verifikasi. Di sisi kanan terlihat tangkapan layar asli halaman Unggah Batch, dan tersedia pula video demonstrasi terpisah untuk alur ini. Selanjutnya, kita masuk ke fitur inti aplikasi yaitu Human-in-the-Loop Verification Workspace.")

    # =========================================================================
    # SLIDE 14: FEATURE SHOWCASE 2 — HITL VERIFICATION WORKSPACE
    # =========================================================================
    s14 = prs.slides.add_slide(blank)
    set_bg(s14, BG_LIGHT)
    add_header(s14, "Feature Showcase 2", "Human-in-the-Loop (HITL) Verification Workspace", 14)

    add_screenshot(s14, "05_hitl_verification.png", 0.7, 1.4, 7.35, 4.2)
    add_text(s14, 0.7, 5.75, 7.35, 0.8, "Tampilan asli /demo/dashboard/verification: antrean kiri, pratinjau dokumen + sorotan bounding box tengah, dan editor field terstruktur kanan.", size=10.5, color=SLATE)

    add_card(s14, 8.3, 1.4, 4.3, 5.25, WHITE, BORDER)
    add_text(s14, 8.55, 1.65, 3.8, 0.4, "Verifikasi Presisi Dua Arah", size=15, bold=True, color=NAVY)
    add_bullets(s14, 8.55, 2.15, 3.8, 3.5, [
        "Masalah: Dokumen buram atau selisih pembulatan PPN berisiko lolos ke buku besar.",
        "Solusi: Antarmuka 3-kolom yang menyandingkan dokumen asli dengan formulir koreksi nilai.",
        "Cara Kerja: Klik field memicu sorotan bounding box pada dokumen; reviewer dapat Edit, beri catatan, lalu Approve/Reject.",
        "Manfaat: Akurasi terjaga dan dokumen berstatus final otomatis terkunci dari perubahan."
    ], size=10.8, space_after=9)
    add_badge(s14, 8.55, 5.95, 3.8, 0.4, "▶ Video Demo: 03_hitl_verification_workflow.mp4", EMERALD_TINT, EMERALD)
    add_notes(s14, "Slide ini menampilkan fitur paling krusial di DokumenAI Enterprise, yaitu Human-in-the-Loop Verification Workspace. Dengan tata letak tiga kolom, verifikator dapat melihat antrean dokumen di kiri, pratinjau dokumen lengkap dengan sorotan bounding box di tengah, dan formulir field hasil ekstraksi di kanan. Ketika sistem mendeteksi confidence score rendah atau selisih toleransi PPN, field ditandai peringatan sehingga reviewer dapat langsung mengoreksi atau menolak berkas yang buram. Setelah disetujui atau ditolak, status dokumen terkunci demi kepatuhan akuntansi. Berikutnya, kita lihat manajemen repositori dan ekspor ERP.")

    # =========================================================================
    # SLIDE 15: FEATURE SHOWCASE 3 — REPOSITORY & ERP EXPORT
    # =========================================================================
    s15 = prs.slides.add_slide(blank)
    set_bg(s15, BG_LIGHT)
    add_header(s15, "Feature Showcase 3", "Unified Document Repository & ERP Export", 15)

    add_screenshot(s15, "06_document_repository.png", 0.7, 1.4, 5.8, 3.3)
    add_screenshot(s15, "07_export_integrations.png", 6.8, 1.4, 5.8, 3.3)

    add_card(s15, 0.7, 4.95, 5.8, 1.85, WHITE, BORDER)
    add_text(s15, 0.95, 5.1, 5.3, 0.35, "Repositori Dokumen Terpadu (/documents)", size=13, bold=True, color=NAVY)
    add_bullets(s15, 0.95, 5.48, 5.3, 1.2, [
        "Pencarian global, filter status, tipe, skor AI, & rentang tanggal.",
        "Aturan forensik: dokumen Approved dilarang dihapus atau diedit metadatanya."
    ], size=10.5, space_after=5)

    add_card(s15, 6.8, 4.95, 5.8, 1.85, WHITE, BORDER)
    add_text(s15, 7.05, 5.1, 5.3, 0.35, "Ekspor Terpetakan & Konektor ERP (/export)", size=13, bold=True, color=NAVY)
    add_bullets(s15, 7.05, 5.48, 5.3, 1.2, [
        "Hanya dokumen Approved yang masuk agregasi ekspor ke SAP, Oracle, & DJP.",
        "Mendukung manajemen endpoint API (Bearer, API Key, Basic Auth)."
    ], size=10.5, space_after=5)
    add_notes(s15, "Setelah dokumen diverifikasi, seluruh arsip tersimpan rapi di Unified Document Repository seperti tampak di sebelah kiri. Pengguna dapat menyaring dokumen berdasarkan status, jenis dokumen, skor akurasi, hingga rentang waktu, sementara dokumen yang sudah disetujui terlindungi dari penghapusan. Di sebelah kanan adalah modul Ekspor dan Integrasi ERP yang hanya mengagregasi dokumen berstatus Approved untuk diekspor ke skema SAP S/4HANA, Oracle Financials, maupun CSV SPT Pajak DJP. Selain itu, admin dapat mengelola konfigurasi endpoint konektor API pada halaman yang sama. Mari kita lanjutkan ke fitur tata kelola dan audit pada slide berikutnya.")

    # =========================================================================
    # SLIDE 16: FEATURE SHOWCASE 4 — FORENSIC AUDIT TRAIL & RBAC
    # =========================================================================
    s16 = prs.slides.add_slide(blank)
    set_bg(s16, BG_LIGHT)
    add_header(s16, "Feature Showcase 4", "Forensic Audit Trail & Role-Based Access Control (RBAC)", 16)

    add_screenshot(s16, "08_forensic_audit_trail.png", 0.7, 1.4, 5.8, 3.3)
    add_screenshot(s16, "09_rbac_team_access.png", 6.8, 1.4, 5.8, 3.3)

    add_card(s16, 0.7, 4.95, 5.8, 1.85, WHITE, BORDER)
    add_text(s16, 0.95, 5.1, 5.3, 0.35, "Audit Trail Forensik (/audit)", size=13, bold=True, color=NAVY)
    add_bullets(s16, 0.95, 5.48, 5.3, 1.2, [
        "Append-only logging: mencatat aktor, peran, aksi, IP address, & nilai sebelum-sesudah.",
        "Mendukung ekspor laporan audit langsung ke format CSV dan Excel (.xls)."
    ], size=10.5, space_after=5)

    add_card(s16, 6.8, 4.95, 5.8, 1.85, WHITE, BORDER)
    add_text(s16, 7.05, 5.1, 5.3, 0.35, "Tim & Hak Akses Granular (/users)", size=13, bold=True, color=NAVY)
    add_bullets(s16, 7.05, 5.48, 5.3, 1.2, [
        "Matriks 16 permission dalam 5 kategori (Admin, Operasional, Approval, Pelaporan, Audit).",
        "Mendukung isolasi akses multi-perusahaan (HQ & Cabang) serta multi-departemen."
    ], size=10.5, space_after=5)
    add_notes(s16, "Untuk memenuhi standar kepatuhan korporasi, DokumenAI Enterprise dilengkapi modul Forensic Audit Trail dan RBAC. Pada tangkapan layar sebelah kiri, setiap aktivitas mulai dari unggah berkas, koreksi metadata, hingga persetujuan dicatat secara append-only lengkap dengan stempel waktu ISO, alamat IP, dan perbandingan nilai sebelum dan sesudah. Di sebelah kanan, modul Tim dan Hak Akses memungkinkan CISO mengatur 16 izin granular dan memisahkan wewenang antar peran serta antar cabang perusahaan. Selanjutnya, mari kita rangkum proposisi nilai bisnis dari keseluruhan fitur ini.")

    # =========================================================================
    # SLIDE 17: BUSINESS VALUE PROPOSITION
    # =========================================================================
    s17 = prs.slides.add_slide(blank)
    set_bg(s17, BG_LIGHT)
    add_header(s17, "Value Proposition", "Nilai Tambah Bisnis: Terbukti vs. Potensi", 17)

    vals = [
        ("Efisiensi Operasional", "TERBUKTI (Fungsional)", EMERALD, EMERALD_TINT, "Batch upload & antrean HITL mempercepat alur penyaluran dokumen hingga siap ekspor."),
        ("Pengelolaan Informasi", "TERBUKTI (Fungsional)", EMERALD, EMERALD_TINT, "Repositori terpusat dengan filter multi-dimensi & penguncian metadata dokumen final."),
        ("Tata Kelola & Kepatuhan", "TERBUKTI (Fungsional)", EMERALD, EMERALD_TINT, "Audit trail append-only, RBAC 16 izin, & isolasi scope perusahaan/departemen."),
        ("Pengalaman Pengguna", "TERBUKTI (Fungsional)", EMERALD, EMERALD_TINT, "Split-view workspace dengan bounding box mengurangi beban visual verifikator."),
        ("Produktivitas & Closing", "POTENSI BISNIS", AMBER, AMBER_TINT, "Berpotensi memangkas waktu input berulang dan mempercepat siklus month-end closing."),
        ("Skalabilitas Enterprise", "POTENSI BISNIS", AMBER, AMBER_TINT, "Siap dikembangkan menuju multi-tenant cloud, SSO korporat, & konektor SAP RFC langsung."),
    ]
    for i, (t, tag, col, tint, d) in enumerate(vals):
        x = 0.7 + (i % 3) * 4.05
        y = 1.45 + (i // 3) * 2.7
        add_card(s17, x, y, 3.8, 2.45, WHITE, BORDER)
        add_badge(s17, x + 0.25, y + 0.25, 2.1, 0.32, tag, tint, col)
        add_text(s17, x + 0.25, y + 0.72, 3.3, 0.38, t, size=14, bold=True, color=NAVY)
        add_text(s17, x + 0.25, y + 1.15, 3.3, 1.1, d, size=11, color=SLATE)
    add_notes(s17, "Pada slide ini, kami membedakan secara jujur antara nilai bisnis yang sudah terbukti berjalan di aplikasi saat ini dengan manfaat yang masih berupa potensi. Empat aspek pertama—efisiensi alur operasional, pengelolaan informasi terpusat, tata kelola audit forensik, dan pengalaman verifikasi HITL—telah terimplementasi dan diverifikasi pada runtime aplikasi. Sementara itu, percepatan closing finansial berskala besar dan skalabilitas multi-tenant server-side merupakan potensi bisnis yang akan terealisasi penuh pada fase produksi dengan backend database dan model AI live. Mari kita lihat aspek keamanan dan keandalan pada slide berikutnya.")

    # =========================================================================
    # SLIDE 18: SECURITY, RELIABILITY & SCALABILITY
    # =========================================================================
    s18 = prs.slides.add_slide(blank)
    set_bg(s18, BG_LIGHT)
    add_header(s18, "Enterprise Readiness", "Keamanan, Keandalan & Skalabilitas Sistem", 18)

    add_card(s18, 0.7, 1.4, 5.7, 5.25, WHITE, BORDER)
    add_text(s18, 1.0, 1.68, 5.1, 0.4, "Fondasi Tata Kelola & Konfigurasi", size=15, bold=True, color=NAVY)
    add_bullets(s18, 1.0, 2.22, 5.1, 4.2, [
        "Segregation of Duties (RBAC): Pemisahan tegas antara operator unggah, supervisor persetujuan, admin sistem, dan auditor eksternal.",
        "Immutability Rules: Dokumen berstatus Approved/Rejected terkunci dari edit metadata; dokumen Approved dilarang dihapus.",
        "Multi-Entity Scope Isolation: Pembatasan visibilitas data per perusahaan (HQ vs Cabang) dan departemen.",
        "Konfigurasi Adaptif: Pengaturan ambang batas auto-approval (50–100%), tarif PPN adaptif (11%/12%), serta validasi protokol Webhook.",
        "Transparansi Simulasi: Saat ini berjalan dengan simulasi deterministik & localStorage tanpa mengekspos kredensial produksi."
    ], size=11, space_after=10)

    add_screenshot(s18, "10_workspace_settings.png", 6.65, 1.4, 5.95, 3.55)
    add_text(s18, 6.65, 5.1, 5.95, 1.2, "Tampilan asli /demo/dashboard/settings: pengaturan identitas PKP, NPWP perusahaan, ambang batas auto-approval AI, tarif PPN default, dan konfigurasi Webhook integrasi.", size=10.5, color=SLATE)
    add_notes(s18, "Keamanan dan keandalan pada DokumenAI Enterprise dibangun melalui aturan bisnis yang ketat di level aplikasi. Pemisahan tugas dijamin oleh matriks RBAC dan isolasi scope antar entitas perusahaan, sedangkan integritas data dijaga dengan penguncian dokumen final dan log audit append-only. Di sebelah kanan terlihat halaman Pengaturan Workspace tempat administrator menyesuaikan tarif PPN, ambang batas auto-approval, dan endpoint webhook secara tervalidasi. Selanjutnya, mari kita saksikan demonstrasi aplikasi secara menyeluruh.")

    # =========================================================================
    # SLIDE 19: APPLICATION DEMONSTRATION (VIDEO SHOWCASE)
    # =========================================================================
    s19 = prs.slides.add_slide(blank)
    set_bg(s19, NAVY)
    add_header(s19, "Live Product Demonstration", "Demonstrasi Menyeluruh Alur Bisnis DokumenAI", 19, dark=True)

    poster_path = os.path.join(SS_DIR, "03_dashboard_overview.png")
    if os.path.exists(FULL_VID):
        try:
            s19.shapes.add_movie(
                FULL_VID,
                Inches(0.8), Inches(1.35), Inches(8.1), Inches(4.56),
                poster_frame_image=poster_path if os.path.exists(poster_path) else None,
                mime_type="video/mp4"
            )
        except Exception:
            add_screenshot(s19, "03_dashboard_overview.png", 0.8, 1.35, 8.1, 4.56)
    else:
        add_screenshot(s19, "03_dashboard_overview.png", 0.8, 1.35, 8.1, 4.56)

    # Play indicator & relative link fallback
    play_badge = add_badge(s19, 0.8, 6.08, 4.2, 0.42, "▶ Putar Video Utama: Techno_Computer_Full_Demo.mp4", INDIGO, WHITE)
    play_badge.click_action.hyperlink.address = "Techno_Computer_Full_Demo.mp4"

    add_card(s19, 9.2, 1.35, 3.45, 5.15, RGBColor(30, 41, 59), RGBColor(71, 85, 105))
    add_text(s19, 9.45, 1.6, 2.95, 0.4, "Alur Video Demonstrasi", size=14, bold=True, color=WHITE)
    add_bullets(s19, 9.45, 2.1, 2.95, 2.8, [
        "01. Portal Demo & Dashboard KPI",
        "02. Batch Upload & Repositori",
        "03. HITL Verification Workspace",
        "04. Ekspor ERP, Audit & RBAC"
    ], size=11, color=RGBColor(226, 232, 240), space_after=10)
    add_text(s19, 9.45, 5.1, 2.95, 1.2, "Seluruh video direkam langsung dari aplikasi berjalan (1920×1080 MP4) menggunakan Playwright automation tanpa mockup palsu.", size=10, color=RGBColor(148, 163, 184))
    add_notes(s19, "Pada slide ini, kita dapat menyaksikan video demonstrasi menyeluruh yang memperlihatkan perjalanan pengguna dari awal hingga akhir di DokumenAI Enterprise. Video berdurasi sekitar satu menit ini menampilkan halaman beranda, pemilihan peran demo, pemantauan dashboard analitik, unggah batch, verifikasi Human-in-the-Loop, hingga audit trail dan pengaturan sistem. File video disematkan langsung di dalam slide dan juga tersedia tautan lokal relatif apabila diputar di lingkungan presentasi terpisah. Setelah melihat demonstrasi produk, mari kita tinjau peta jalan pengembangan aplikasi ke depannya.")

    # =========================================================================
    # SLIDE 20: FUTURE DEVELOPMENT ROADMAP
    # =========================================================================
    s20 = prs.slides.add_slide(blank)
    set_bg(s20, BG_LIGHT)
    add_header(s20, "Future Roadmap", "Peluang Pengembangan DokumenAI Enterprise", 20)

    roadmap = [
        ("Saat Ini (v2.4)", "Tersedia", EMERALD, "Frontend lengkap 8 modul, simulasi OCR deterministik, HITL workspace, audit trail, & ekspor format ERP."),
        ("Fase 1 (AI Engine)", "Direncanakan", INDIGO, "Integrasi model AI Neural nyata (Google Cloud Document AI / LayoutLMv3) untuk ekstraksi multimodal live."),
        ("Fase 2 (Data & Storage)", "Direncanakan", INDIGO, "Migrasi persistensi ke PostgreSQL + Prisma ORM multi-tenant & penyimpanan berkas terenkripsi AWS S3 / R2."),
        ("Fase 3 (Enterprise Auth)", "Direncanakan", INDIGO, "Implementasi Single Sign-On (SSO) korporat menggunakan OAuth2 dan SAML 2.0 (Azure AD, Google, Okta)."),
        ("Fase 4 (Direct ERP)", "Direncanakan", INDIGO, "Konektor langsung SAP RFC / BAPI dan webhook real-time untuk auto-posting jurnal tanpa unduhan manual."),
    ]
    for i, (phase, status, col, desc) in enumerate(roadmap):
        y = 1.4 + i * 1.08
        add_card(s20, 0.7, y, 11.9, 0.92, WHITE, BORDER)
        add_badge(s20, 0.9, y + 0.24, 2.1, 0.42, phase, INDIGO_TINT if col == INDIGO else EMERALD_TINT, col)
        add_badge(s20, 3.15, y + 0.28, 1.35, 0.34, status, BG_LIGHT, SLATE)
        add_text(s20, 4.7, y + 0.2, 7.6, 0.55, desc, size=11.5, color=NAVY)
    add_notes(s20, "Slide ini memaparkan peta jalan pengembangan DokumenAI Enterprise dengan memisahkan secara tegas fitur yang sudah tersedia dan yang masih direncanakan. Pada versi saat ini, seluruh alur antarmuka dan aturan bisnis telah siap digunakan sebagai fondasi. Ke depannya, pengembangan diarahkan pada integrasi mesin OCR neural live, migrasi ke database relasional multi-tenant dengan penyimpanan objek terenkripsi, autentikasi SSO korporat, serta konektor langsung SAP RFC/BAPI. Mari kita masuk ke kesimpulan pada slide berikutnya.")

    # =========================================================================
    # SLIDE 21: CONCLUSION
    # =========================================================================
    s21 = prs.slides.add_slide(blank)
    set_bg(s21, BG_LIGHT)
    add_header(s21, "Conclusion", "Kesimpulan Utama Presentasi Bisnis", 21)

    concl = [
        ("Permasalahan Bisnis", "Entri data faktur manual lambat, rawan kesalahan aritmatika DPP/PPN, dan lemah jejak audit."),
        ("Solusi Aplikasi", "Platform IDP terpadu dengan Batch Upload, HITL Verification Workspace, & Forensic Audit Trail."),
        ("Tujuan Pembangunan", "Mempercepat pemrosesan dokumen finansial Indonesia sekaligus menjamin kepatuhan & akurasi."),
        ("Nilai Bisnis Utama", "Standarisasi alur kerja, penguncian dokumen final, RBAC granular, dan ekspor siap-impor ERP."),
        ("Potensi Pengembangan", "Siap ditingkatkan dengan AI Neural live, PostgreSQL multi-tenant, SSO, dan konektor SAP langsung."),
    ]
    for i, (t, d) in enumerate(concl):
        y = 1.4 + i * 1.08
        add_card(s21, 0.7, y, 11.9, 0.92, WHITE, BORDER)
        add_text(s21, 1.0, y + 0.25, 3.2, 0.4, t, size=13, bold=True, color=INDIGO)
        add_text(s21, 4.3, y + 0.25, 8.0, 0.45, d, size=12, color=NAVY)
    add_notes(s21, "Sebagai kesimpulan, DokumenAI Enterprise hadir untuk menjembatani kesenjangan antara dokumen finansial tidak terstruktur dan kebutuhan akurasi sistem ERP perusahaan. Aplikasi ini menyatukan kecepatan otomatisasi dengan ketelitian verifikasi Human-in-the-Loop serta transparansi audit trail forensik. Seluruh fitur inti telah diverifikasi berjalan stabil pada lingkungan aplikasi nyata, dan memiliki jalur ekspansi yang jelas menuju skala produksi penuh. Mari kita tutup sesi ini dengan slide penutup dan tanya jawab.")

    # =========================================================================
    # SLIDE 22: CLOSING & Q&A
    # =========================================================================
    s22 = prs.slides.add_slide(blank)
    set_bg(s22, NAVY)
    accent_c = s22.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.12))
    accent_c.fill.solid()
    accent_c.fill.fore_color.rgb = INDIGO
    accent_c.line.fill.background()

    if os.path.exists(LOGO_PATH):
        s22.shapes.add_picture(LOGO_PATH, Inches(6.16), Inches(1.45), width=Inches(1.0), height=Inches(1.0))

    add_text(s22, 1.5, 2.75, 10.333, 0.9, "Terima Kasih & Sesi Tanya Jawab", size=36, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
    add_text(s22, 2.2, 3.75, 8.933, 0.9, "DokumenAI Enterprise — Otomasi Cerdas Dokumen Finansial & Perpajakan Indonesia dengan Rekonsiliasi Human-in-the-Loop", size=14, color=RGBColor(203, 213, 225), align=PP_ALIGN.CENTER)

    add_badge(s22, 4.9, 5.05, 3.533, 0.48, "PT Nusantara Teknologi Cipta Tbk  •  Q&A", INDIGO, WHITE)
    add_text(s22, 1.5, 6.2, 10.333, 0.4, "enterprise@dokumenai.id  |  prohject_technocomputer", size=11, color=RGBColor(148, 163, 184), align=PP_ALIGN.CENTER)
    add_notes(s22, "Terima kasih atas perhatian Bapak dan Ibu sekalian dalam sesi presentasi dan demonstrasi DokumenAI Enterprise. Kami berharap pemaparan mengenai permasalahan bisnis, solusi Human-in-the-Loop, tata kelola audit forensik, serta potensi pengembangannya dapat memberikan gambaran menyeluruh bagi keputusan strategis perusahaan. Seluruh materi presentasi, tangkapan layar, dan video demonstrasi tersedia dalam paket deliverables untuk ditinjau lebih lanjut. Sekarang kami membuka sesi tanya jawab dan diskusi.")

    os.makedirs(os.path.dirname(OUT_PPTX), exist_ok=True)
    prs.save(OUT_PPTX)
    print(f"Saved {OUT_PPTX} with {len(prs.slides)} slides.")


if __name__ == "__main__":
    build()

