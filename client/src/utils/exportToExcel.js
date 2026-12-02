// Lightweight Excel export using SheetJS (xlsx) — dynamically loaded only when exporting.
// import * as XLSX from 'xlsx';

function toImageName(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const withoutQuery = raw.split('?')[0];
  const parts = withoutQuery.split('/');
  return parts[parts.length - 1] || '';
}

// Map product object to a flat row for Excel matching bulk upload template format
function mapProductToRow(p) {
  const brandName = p.brand?.name || p.brand?.toString?.() || '';
  const parentCategoryName = p.parentCategory?.name || p.parentCategory?.toString?.() || '';
  
  // Handle 4-level category structure
  const categoryLevel1 = p.category?.name || p.category?.toString?.() || '';
  const categoryLevel2 = p.subCategory2?.name || p.subCategory2?.toString?.() || '';
  const categoryLevel3 = p.subCategory3?.name || p.subCategory3?.toString?.() || '';
  const categoryLevel4 = p.subCategory4?.name || p.subCategory4?.toString?.() || '';
  
  const taxValue = (() => {
    if (p.tax === undefined || p.tax === null) return '';
    if (typeof p.tax === 'number') return p.tax;
    if (typeof p.tax === 'string') return p.tax;
    if (typeof p.tax === 'object') {
      return p.tax.rate ?? p.tax.percentage ?? p.tax.value ?? p.tax.name ?? '';
    }
    return '';
  })();
  
  const templateImages =
    typeof p.images === 'string'
      ? p.images
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

  const allImages = templateImages.length > 0
    ? templateImages
    : [p.image, ...(Array.isArray(p.galleryImages) ? p.galleryImages : [])]
        .map(toImageName)
        .filter(Boolean);

  return {
    _id: p._id || '', // MongoDB ObjectId for tracking updates
    name: p.name || '',
    slug: p.slug || '',
    sku: p.sku || '',
    barcode: p.barcode || '',
    parent_category: parentCategoryName,
    category_level_1: categoryLevel1,
    category_level_2: categoryLevel2,
    category_level_3: categoryLevel3,
    category_level_4: categoryLevel4,
    brand: brandName,
    buyingPrice: p.buyingPrice ?? '',
    // Optional: exports blank when unset, so a re-import round-trips it as
    // "not set" instead of turning it into 0.
    wholesalePrice: p.wholesalePrice ?? '',
    price: p.price ?? '',
    offerPrice: p.offerPrice ?? '',
    discount: p.discount ?? '',
    tax: taxValue,
    stockStatus: p.stockStatus || '',
    countInStock: p.countInStock ?? '',
    showStockOut: p.showStockOut ? 'true' : 'false',
    canPurchase: p.canPurchase !== false ? 'true' : 'false',
    refundable: p.refundable !== false ? 'true' : 'false',
    maxPurchaseQty: p.maxPurchaseQty ?? '',
    lowStockWarning: p.lowStockWarning ?? '',
    unit: p.unit || '',
    weight: p.weight ?? '',
    tags: Array.isArray(p.tags) ? p.tags.join(',') : (p.tags || ''),
    description: p.description || '',
    shortDescription: p.shortDescription || '',
    specifications: p.specifications || '',
    details: p.details || '',
    images: allImages.join(','),
  };
}

export async function exportProductsToExcel(products, filename = 'products.xlsx') {
  if (!Array.isArray(products) || products.length === 0) return;
  const XLSX = await import('xlsx');
  const rows = products.map(mapProductToRow);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
  XLSX.writeFile(workbook, filename);
}

export async function downloadSelectedProducts(products, selectedIds, filename) {
  const set = new Set(selectedIds || []);
  const filtered = Array.isArray(selectedIds) && selectedIds.length > 0
    ? (products || []).filter(p => set.has(p._id))
    : (products || []);
  await exportProductsToExcel(filtered, filename);
}
