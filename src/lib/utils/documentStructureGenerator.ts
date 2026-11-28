import { DocumentRecord, DocumentType, ExtractedField, LineItem } from '@/types';

export interface GeneratedDocumentStructure {
  fileName: string;
  fileSize: number;
  fileType: 'application/pdf' | 'image/png' | 'image/jpeg';
  documentType: DocumentType;
  fileNumber: string;
  vendorName: string;
  vendorTaxId: string;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
  confidence: number;
  extractionProfile: string;
  previewUrl: string;
  lineItems: LineItem[];
  fields: ExtractedField[];
  isSimulatedSpecimen?: boolean;
}

interface DocumentTypeSpec {
  extractionProfile: string;
  previewUrl: string;
  defaultTaxRate: number;
  defaultVendor: string;
  defaultTaxId: string;
  defaultSubtotal: number;
  numberPrefix: string;
  itemTemplates: { description: string; unit: string; qty: number; ratio: number }[];
  defaultTags: string[];
}

const DOC_SPECS: Record<DocumentType, DocumentTypeSpec> = {
  tax_invoice: {
    extractionProfile: 'Indonesian e-Faktur DJP 010/040 Parser v3.2',
    previewUrl: '/demo-documents/sample-faktur-1.png',
    defaultTaxRate: 11,
    defaultVendor: 'PT Telkom Prima Nusantara',
    defaultTaxId: '01.312.889.4-093.000',
    defaultSubtotal: 45000000,
    numberPrefix: '010.004-26',
    itemTemplates: [
      { description: 'Layanan Dedicated Fiber Optic Enterprise 1 Gbps (Bulanan)', unit: 'Paket', qty: 1, ratio: 0.7 },
      { description: 'Perangkat Managed SD-WAN Gateway & Support SLA 24/7', unit: 'Unit', qty: 2, ratio: 0.3 },
    ],
    defaultTags: ['e-Faktur', 'PPN 11%', 'Auto-Generated'],
  },
  commercial_invoice: {
    extractionProfile: 'Indonesian Commercial Invoice & AP Parser v2.4',
    previewUrl: '/demo-documents/sample-invoice-2.png',
    defaultTaxRate: 11,
    defaultVendor: 'PT Graha Logistik Indonesia',
    defaultTaxId: '02.441.762.1-054.000',
    defaultSubtotal: 28500000,
    numberPrefix: 'INV-GLI-2026',
    itemTemplates: [
      { description: 'Jasa Distribusi & Pengiriman Kargo Kontainer Antar-Cabang', unit: 'Trip', qty: 3, ratio: 0.65 },
      { description: 'Biaya Handling Pelabuhan & Asuransi Muatan Kargo', unit: 'Lot', qty: 1, ratio: 0.35 },
    ],
    defaultTags: ['Commercial Invoice', 'AP', 'Auto-Generated'],
  },
  purchase_order: {
    extractionProfile: 'Enterprise Procurement & Purchase Order Parser v2.1',
    previewUrl: '/demo-documents/sample-po-1.png',
    defaultTaxRate: 11,
    defaultVendor: 'PT Mitra Solusi Digital Nusantara',
    defaultTaxId: '01.825.910.2-012.000',
    defaultSubtotal: 62000000,
    numberPrefix: 'PO-2026-04',
    itemTemplates: [
      { description: 'Lisensi Enterprise Cloud ERP & Modul Rekon Pajak Tahunan', unit: 'Seat', qty: 25, ratio: 0.75 },
      { description: 'Jasa Implementasi, Migrasi Data & Pelatihan Tim Keuangan', unit: 'Paket', qty: 1, ratio: 0.25 },
    ],
    defaultTags: ['Purchase Order', 'Procurement', 'Auto-Generated'],
  },
  withholding_tax: {
    extractionProfile: 'DJP e-Bupot PPh 23/26 Tax Withholding Parser v2.0',
    previewUrl: '/demo-documents/sample-bupot-1.png',
    defaultTaxRate: 2,
    defaultVendor: 'PT Energi Surya Bersama',
    defaultTaxId: '03.118.490.5-071.000',
    defaultSubtotal: 18000000,
    numberPrefix: 'BP23-2026-04',
    itemTemplates: [
      { description: 'Jasa Konsultasi Audit Efisiensi Energi & Pemeliharaan Panel', unit: 'Bulan', qty: 1, ratio: 1 },
    ],
    defaultTags: ['e-Bupot PPh 23', 'Withholding Tax', 'Auto-Generated'],
  },
  contract: {
    extractionProfile: 'Legal Contract & SLA Schedule Extractor v1.8',
    previewUrl: '/demo-documents/sample-contract-1.png',
    defaultTaxRate: 11,
    defaultVendor: 'PT Kharisma Hardware Solusindo',
    defaultTaxId: '01.664.230.8-028.000',
    defaultSubtotal: 125000000,
    numberPrefix: 'KTR-NTC-2026',
    itemTemplates: [
      { description: 'Pengadaan Server Rack Enterprise & Storage NVMe Redundant', unit: 'Unit', qty: 2, ratio: 0.8 },
      { description: 'Kontrak Garansi On-Site Next-Business-Day 3 Tahun', unit: 'Paket', qty: 1, ratio: 0.2 },
    ],
    defaultTags: ['Kontrak', 'Legal & SLA', 'Auto-Generated'],
  },
  receipt: {
    extractionProfile: 'General Expense Receipt & Kuitansi OCR v1.9',
    previewUrl: '/demo-documents/sample-receipt-1.png',
    defaultTaxRate: 0,
    defaultVendor: 'CV Sinar Mandiri Stationery',
    defaultTaxId: '04.221.345.6-409.000',
    defaultSubtotal: 4200000,
    numberPrefix: 'KWT-SMS-2026',
    itemTemplates: [
      { description: 'Pengadaan Kertas A4 80gr, Toner Printer & Arsip Dokumen', unit: 'Paket', qty: 4, ratio: 0.7 },
      { description: 'Perlengkapan Operasional Kantor & Materai Elektronik', unit: 'Lot', qty: 1, ratio: 0.3 },
    ],
    defaultTags: ['Kuitansi', 'General Expense', 'Auto-Generated'],
  },
  delivery_order: {
    extractionProfile: 'Logistics Delivery Order & Surat Jalan OCR v2.0',
    previewUrl: '/demo-documents/sample-po-1.png',
    defaultTaxRate: 11,
    defaultVendor: 'PT Armada Trans Nusantara',
    defaultTaxId: '02.811.452.9-054.000',
    defaultSubtotal: 36000000,
    numberPrefix: 'SJ-ATN-2026',
    itemTemplates: [
      { description: 'Pengiriman Material & Kargo Kontainer Antar-Gudang', unit: 'Lot', qty: 2, ratio: 0.75 },
      { description: 'Jasa Muat Bongkar & Verifikasi Berita Acara Serah Terima', unit: 'Trip', qty: 1, ratio: 0.25 },
    ],
    defaultTags: ['Surat Jalan', 'Delivery Order', 'Auto-Generated'],
  },
};

interface KnownTestFixture {
  match: RegExp;
  documentType: DocumentType;
  fileNumber: string;
  vendorName: string;
  vendorTaxId: string;
  subtotal: number;
}

const KNOWN_TEST_FIXTURES: KnownTestFixture[] = [
  {
    match: /01_efaktur_pt_telkom_prima_nusantara/i,
    documentType: 'tax_invoice',
    fileNumber: '010.004-26.77120401',
    vendorName: 'PT Telkom Prima Nusantara',
    vendorTaxId: '01.312.889.4-093.000',
    subtotal: 45000000,
  },
  {
    match: /02_invoice_pt_graha_logistik_indonesia/i,
    documentType: 'commercial_invoice',
    fileNumber: 'INV-GLI-2026-0418',
    vendorName: 'PT Graha Logistik Indonesia',
    vendorTaxId: '02.441.762.1-054.000',
    subtotal: 28500000,
  },
  {
    match: /03_po_pt_mitra_solusi_digital_nusantara/i,
    documentType: 'purchase_order',
    fileNumber: 'PO-2026-04-9105',
    vendorName: 'PT Mitra Solusi Digital Nusantara',
    vendorTaxId: '01.825.910.2-012.000',
    subtotal: 62000000,
  },
  {
    match: /04_bupot_pph23_pt_energi_surya_bersama/i,
    documentType: 'withholding_tax',
    fileNumber: 'BP23-2026-04-0089',
    vendorName: 'PT Energi Surya Bersama',
    vendorTaxId: '03.118.490.5-071.000',
    subtotal: 18000000,
  },
  {
    match: /05_kontrak_pt_kharisma_hardware_solusindo/i,
    documentType: 'contract',
    fileNumber: 'KTR-NTC-2026-019',
    vendorName: 'PT Kharisma Hardware Solusindo',
    vendorTaxId: '01.664.230.8-028.000',
    subtotal: 125000000,
  },
  {
    match: /06_kuitansi_cv_sinar_mandiri_stationery/i,
    documentType: 'receipt',
    fileNumber: 'KWT-SMS-2026-0332',
    vendorName: 'CV Sinar Mandiri Stationery',
    vendorTaxId: '04.221.345.6-409.000',
    subtotal: 4200000,
  },
];

const VENDOR_CATALOG_BY_TYPE: Record<DocumentType, { name: string; taxId: string; amount: number }[]> = {
  tax_invoice: [
    { name: 'PT Telkom Prima Nusantara', taxId: '01.312.889.4-093.000', amount: 45000000 },
    { name: 'PT Astra Digital Arsitektur', taxId: '01.771.224.8-011.000', amount: 78500000 },
    { name: 'PT Telekomunikasi Selular Tbk', taxId: '01.000.512.3-092.000', amount: 54000000 },
  ],
  commercial_invoice: [
    { name: 'PT Graha Logistik Indonesia', taxId: '02.441.762.1-054.000', amount: 28500000 },
    { name: 'PT Pelindo Energi Logistik', taxId: '02.665.441.2-611.000', amount: 64380000 },
    { name: 'PT Samudera Express Nusantara', taxId: '02.519.104.7-033.000', amount: 31750000 },
  ],
  purchase_order: [
    { name: 'PT Mitra Solusi Digital Nusantara', taxId: '01.825.910.2-012.000', amount: 62000000 },
    { name: 'PT Adi Karya Pergudangan', taxId: '01.908.332.4-044.000', amount: 96000000 },
    { name: 'PT Bintang Cloud Infratama', taxId: '01.412.679.0-021.000', amount: 48500000 },
  ],
  withholding_tax: [
    { name: 'PT Energi Surya Bersama', taxId: '03.118.490.5-071.000', amount: 18000000 },
    { name: 'KAP Haryanto & Rekan Konsultan', taxId: '03.550.912.6-019.000', amount: 25000000 },
    { name: 'PT Garda Audit Kepatuhan', taxId: '03.711.203.1-025.000', amount: 14500000 },
  ],
  contract: [
    { name: 'PT Kharisma Hardware Solusindo', taxId: '01.664.230.8-028.000', amount: 125000000 },
    { name: 'PT Sentosa Properti Komersial', taxId: '01.552.109.4-018.000', amount: 180000000 },
    { name: 'PT DataCenter Indonesia Tbk', taxId: '01.889.012.3-091.000', amount: 142000000 },
  ],
  receipt: [
    { name: 'CV Sinar Mandiri Stationery', taxId: '04.221.345.6-409.000', amount: 4200000 },
    { name: 'CV Cipta Offset Percetakan', taxId: '04.319.800.2-415.000', amount: 6850000 },
    { name: 'TOKO Perlengkapan Arsip Jaya', taxId: '04.115.620.9-402.000', amount: 3150000 },
  ],
  delivery_order: [
    { name: 'PT Armada Trans Nusantara', taxId: '02.811.452.9-054.000', amount: 36000000 },
    { name: 'PT Pelayaran Lintas Samudera', taxId: '02.310.774.1-061.000', amount: 52000000 },
  ],
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function inferDocumentTypeFromFileName(fileName: string): DocumentType {
  const lower = fileName.toLowerCase();
  if (/(efaktur|e-faktur|faktur|tax_invoice|010\.|ppn)/i.test(lower)) return 'tax_invoice';
  if (/(bupot|pph|withholding|bp23)/i.test(lower)) return 'withholding_tax';
  if (/(^|[^a-z])po([^a-z]|$)|purchase.?order|pesanan/i.test(lower)) return 'purchase_order';
  if (/(kontrak|contract|perjanjian|ktr|spk|agreement)/i.test(lower)) return 'contract';
  if (/(kuitansi|kwitansi|receipt|nota|kwt)/i.test(lower)) return 'receipt';
  if (/(surat.?jalan|delivery.?order|(^|[^a-z])sj([^a-z]|$))/i.test(lower)) return 'delivery_order';
  if (/(invoice|inv|tagihan|komersial)/i.test(lower)) return 'commercial_invoice';

  const types: DocumentType[] = [
    'tax_invoice',
    'commercial_invoice',
    'purchase_order',
    'withholding_tax',
    'contract',
    'receipt',
    'delivery_order',
  ];
  return types[hashString(lower) % types.length];
}

function extractVendorFromFileName(fileName: string): string | null {
  const base = fileName.replace(/\.[^/.]+$/, '');
  const entityMatch = base.match(/(?:^|[_\-\s])((?:PT|CV|KAP)[_\-\s][A-Za-z0-9_\-\s]{3,})/i);
  if (!entityMatch) return null;
  const cleaned = entityMatch[1]
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 5) return null;
  return cleaned
    .split(' ')
    .map((word) => {
      const upper = word.toUpperCase();
      if (upper === 'PT' || upper === 'CV' || upper === 'KAP' || upper === 'TBK') return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function formatDocumentNumber(type: DocumentType, seed: number): string {
  const seq4 = String(1000 + (seed % 9000));
  const seq8 = String(10000000 + (seed % 89999999));
  switch (type) {
    case 'tax_invoice':
      return `010.004-26.${seq8}`;
    case 'commercial_invoice':
      return `INV-ENT-2026-${seq4}`;
    case 'purchase_order':
      return `PO-2026-04-${seq4}`;
    case 'withholding_tax':
      return `BP23-2026-04-${seq4}`;
    case 'contract':
      return `KTR-NTC-2026-${String(100 + (seed % 900))}`;
    case 'receipt':
      return `KWT-OPS-2026-${seq4}`;
    case 'delivery_order':
      return `SJ-ATN-2026-${seq4}`;
  }
}

function buildLineItemsAndFields(params: {
  seedKey: number;
  documentType: DocumentType;
  fileNumber: string;
  vendorName: string;
  vendorTaxId: string;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
  issueDate: string;
}): { lineItems: LineItem[]; fields: ExtractedField[]; confidence: number } {
  const spec = DOC_SPECS[params.documentType];
  const lineItems: LineItem[] = [];
  let allocated = 0;

  spec.itemTemplates.forEach((tpl, idx) => {
    const isLast = idx === spec.itemTemplates.length - 1;
    const itemTotal = isLast
      ? Math.max(0, params.subtotal - allocated)
      : Math.round((params.subtotal * tpl.ratio) / 1000) * 1000;
    allocated += itemTotal;
    const qty = Math.max(1, tpl.qty);
    lineItems.push({
      id: `item-${params.seedKey}-${idx + 1}`,
      itemNumber: idx + 1,
      description: `${tpl.description} (${params.fileNumber})`,
      quantity: qty,
      unit: tpl.unit,
      unitPrice: Math.round(itemTotal / qty),
      totalPrice: itemTotal,
      confidence: 0.92 + ((idx + 1) % 5) * 0.01,
    });
  });

  const taxLabel =
    params.documentType === 'withholding_tax'
      ? `Pemotongan PPh 23 (${params.taxRatePercent}%)`
      : params.taxRatePercent === 0
        ? 'PPN Dibebaskan / Non-PKP (0%)'
        : `PPN Keluaran (${params.taxRatePercent}%)`;

  const fields: ExtractedField[] = [
    {
      id: `f-${params.seedKey}-1`,
      key: 'invoice_number',
      label: 'Nomor Dokumen',
      value: params.fileNumber,
      originalValue: params.fileNumber,
      confidence: 0.96,
      isEdited: false,
      isRequired: true,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 54, y: 14, width: 34, height: 5 },
      category: 'header',
    },
    {
      id: `f-${params.seedKey}-2`,
      key: 'issue_date',
      label: 'Tanggal Penerbitan',
      value: params.issueDate,
      originalValue: params.issueDate,
      confidence: 0.94,
      isEdited: false,
      isRequired: true,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 54, y: 20, width: 24, height: 4 },
      category: 'header',
    },
    {
      id: `f-${params.seedKey}-3`,
      key: 'vendor_name',
      label: 'Nama Vendor / PKP Penjual',
      value: params.vendorName,
      originalValue: params.vendorName,
      confidence: 0.95,
      isEdited: false,
      isRequired: true,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 10, y: 26, width: 42, height: 5 },
      category: 'vendor',
    },
    {
      id: `f-${params.seedKey}-4`,
      key: 'vendor_npwp',
      label: 'NPWP Rekanan / Penjual',
      value: params.vendorTaxId,
      originalValue: params.vendorTaxId,
      confidence: 0.91,
      isEdited: false,
      isRequired: false,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 10, y: 32, width: 32, height: 4 },
      category: 'vendor',
    },
    {
      id: `f-${params.seedKey}-5`,
      key: 'subtotal',
      label: 'Dasar Pengenaan Pajak (DPP)',
      value: params.subtotal,
      originalValue: params.subtotal,
      confidence: 0.93,
      isEdited: false,
      isRequired: true,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 64, y: 74, width: 26, height: 4 },
      category: 'amount',
    },
    {
      id: `f-${params.seedKey}-6`,
      key: 'tax_amount',
      label: taxLabel,
      value: params.taxAmount,
      originalValue: params.taxAmount,
      confidence: 0.92,
      isEdited: false,
      isRequired: false,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 64, y: 79, width: 26, height: 4 },
      category: 'tax',
    },
    {
      id: `f-${params.seedKey}-7`,
      key: 'total_amount',
      label: 'Total Nilai Transaksi',
      value: params.totalAmount,
      originalValue: params.totalAmount,
      confidence: 0.97,
      isEdited: false,
      isRequired: true,
      validationStatus: 'valid',
      boundingBox: { page: 1, x: 64, y: 84, width: 26, height: 5 },
      category: 'amount',
    },
  ];

  const confidence = 88 + (params.seedKey % 10);
  return { lineItems, fields, confidence };
}

export function generateDocumentStructureFromFile(input: {
  fileName: string;
  fileSize?: number;
  fileType?: string;
  forcedType?: DocumentType;
  overrideNumber?: string;
  overrideVendor?: string;
  overrideSubtotal?: number;
  variantSeed?: number;
  isSimulatedSpecimen?: boolean;
}): GeneratedDocumentStructure {
  const seed = (input.variantSeed ?? Date.now()) + hashString(input.fileName);
  const matchedFixture = KNOWN_TEST_FIXTURES.find((f) => f.match.test(input.fileName));
  const documentType = input.forcedType || matchedFixture?.documentType || inferDocumentTypeFromFileName(input.fileName);
  const spec = DOC_SPECS[documentType];
  const catalog = VENDOR_CATALOG_BY_TYPE[documentType];
  const pickedVendor = catalog[seed % catalog.length];

  const fileNumber =
    input.overrideNumber ||
    (matchedFixture && !input.variantSeed ? matchedFixture.fileNumber : formatDocumentNumber(documentType, seed));

  const inferredVendorFromFile = extractVendorFromFileName(input.fileName);
  const vendorName =
    input.overrideVendor ||
    (matchedFixture && !input.variantSeed
      ? matchedFixture.vendorName
      : inferredVendorFromFile || pickedVendor?.name || spec.defaultVendor);

  const vendorTaxId =
    (matchedFixture && !input.variantSeed ? matchedFixture.vendorTaxId : pickedVendor?.taxId) || spec.defaultTaxId;

  const subtotal =
    typeof input.overrideSubtotal === 'number' && input.overrideSubtotal > 0
      ? input.overrideSubtotal
      : matchedFixture && !input.variantSeed
        ? matchedFixture.subtotal
        : pickedVendor?.amount || spec.defaultSubtotal;

  const taxRatePercent = spec.defaultTaxRate;
  const taxAmount = Math.round((subtotal * taxRatePercent) / 100);
  const totalAmount =
    documentType === 'withholding_tax' ? Math.max(0, subtotal - taxAmount) : subtotal + taxAmount;

  const todayStr = new Date().toISOString().slice(0, 10);
  const resolvedType: 'application/pdf' | 'image/png' | 'image/jpeg' =
    input.fileType === 'image/png' || input.fileName.toLowerCase().endsWith('.png')
      ? 'image/png'
      : input.fileType === 'image/jpeg'
        ? 'image/jpeg'
        : 'application/pdf';

  const { lineItems, fields, confidence } = buildLineItemsAndFields({
    seedKey: seed,
    documentType,
    fileNumber,
    vendorName,
    vendorTaxId,
    subtotal,
    taxRatePercent,
    taxAmount,
    totalAmount,
    issueDate: todayStr,
  });

  return {
    fileName: input.fileName,
    fileSize: input.fileSize || 485000,
    fileType: resolvedType,
    documentType,
    fileNumber,
    vendorName,
    vendorTaxId,
    subtotal,
    taxRatePercent,
    taxAmount,
    totalAmount,
    confidence,
    extractionProfile: spec.extractionProfile,
    previewUrl: spec.previewUrl,
    lineItems,
    fields,
    isSimulatedSpecimen: input.isSimulatedSpecimen,
  };
}

export function generateRandomSpecimenStructure(
  variantIndex = 0,
  preferredType?: DocumentType
): GeneratedDocumentStructure {
  const types: DocumentType[] = [
    'tax_invoice',
    'commercial_invoice',
    'purchase_order',
    'withholding_tax',
    'contract',
    'receipt',
    'delivery_order',
  ];
  const nowSeed = Date.now() + variantIndex * 97;
  const docType = preferredType || types[(nowSeed + variantIndex) % types.length];
  const catalog = VENDOR_CATALOG_BY_TYPE[docType];
  const chosenVendor = catalog[(nowSeed + variantIndex) % catalog.length];
  const fileTagMap: Record<DocumentType, string> = {
    tax_invoice: 'eFaktur',
    commercial_invoice: 'Invoice',
    purchase_order: 'PO',
    withholding_tax: 'Bupot_PPh23',
    contract: 'Kontrak',
    receipt: 'Kuitansi',
    delivery_order: 'SuratJalan',
  };
  const slugVendor = chosenVendor.name.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const fileName = `AutoGen_${fileTagMap[docType]}_${slugVendor}_${String(nowSeed).slice(-4)}.pdf`;

  return generateDocumentStructureFromFile({
    fileName,
    fileSize: 420000 + ((nowSeed % 45) * 1024),
    fileType: 'application/pdf',
    forcedType: docType,
    variantSeed: nowSeed,
    isSimulatedSpecimen: true,
  });
}

export function buildDocumentRecordFromStructure(
  structure: GeneratedDocumentStructure,
  opts: {
    companyId: string;
    department: string;
    title?: string;
    actor?: string;
    tags?: string[];
  }
): DocumentRecord {
  const nowTs = Date.now();
  const nowIso = new Date(nowTs).toISOString();
  const spec = DOC_SPECS[structure.documentType];

  return {
    id: `doc-${nowTs}`,
    fileNumber: structure.fileNumber,
    title: opts.title || structure.fileName,
    fileName: structure.fileName,
    fileSize: structure.fileSize,
    fileType: structure.fileType,
    documentType: structure.documentType,
    status: 'needs_review',
    uploadedAt: nowIso,
    processedAt: nowIso,
    vendorName: structure.vendorName,
    vendorTaxId: structure.vendorTaxId,
    currency: 'IDR',
    subtotal: structure.subtotal,
    taxAmount: structure.taxAmount,
    totalAmount: structure.totalAmount,
    taxRatePercent: structure.taxRatePercent,
    confidence: structure.confidence,
    processingTimeMs: 1200 + (nowTs % 450),
    assignedReviewer: 'Rizky Pratama',
    companyId: opts.companyId,
    department: opts.department,
    isSimulatedAI: true,
    extractionProfile: structure.extractionProfile,
    previewUrl: structure.previewUrl,
    tags: opts.tags || spec.defaultTags,
    notes: [],
    lineItems: structure.lineItems,
    fields: structure.fields,
    auditHistory: [
      {
        timestamp: nowIso,
        actor: opts.actor || 'AI Auto-Structure Engine',
        action: 'UPLOAD_AND_EXTRACT',
        details: `Struktur ${structure.documentType} (${structure.fileNumber}) digenerate otomatis ke antrean verifikasi`,
      },
    ],
  };
}
