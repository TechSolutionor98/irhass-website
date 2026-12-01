// VAT on this store is controlled from Admin -> Tax (`/admin/tax`).
//
// MIRROR of `server/utils/vat.js` for checkout/cart calculations, plus invoice line
// splitting utilities. When no tax is Active in Admin -> Tax, zero VAT is charged or shown.

export const DEFAULT_VAT_RATE = 0

export const DEFAULT_VAT_SETTINGS = {
  vatEnabled: false,
  vatRate: 0,
  vatMode: "exclusive",
  vatLabel: "VAT",
  taxType: "percentage",
}

const toNumber = (value, fallback = 0) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

const round2 = (value) => Math.round((toNumber(value, 0) + Number.EPSILON) * 100) / 100

/**
 * Convert an active Tax record from `/api/tax` (Admin -> Tax) into VAT settings.
 * When no active Tax record exists (or rate <= 0), VAT is inactive (0%).
 */
export const resolveEffectiveVatFromTax = (taxDoc = null) => {
  if (!taxDoc || taxDoc.isActive === false || taxDoc.isDeleted === true) {
    return { ...DEFAULT_VAT_SETTINGS }
  }

  const rawRate = Number(taxDoc.rate)
  const rate = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 0
  if (rate <= 0) {
    return { ...DEFAULT_VAT_SETTINGS }
  }

  const taxType = taxDoc.type === "fixed" ? "fixed" : "percentage"
  const mode = taxDoc.vatMode === "inclusive" ? "inclusive" : "exclusive"
  const label = String(taxDoc.name || "VAT").trim() || "VAT"

  return {
    vatEnabled: true,
    vatRate: rate,
    vatMode: taxType === "fixed" ? "exclusive" : mode,
    vatLabel: label,
    taxType,
  }
}

/**
 * The VAT rate that applies to one order or quotation, as a percentage.
 */
export const resolveVatRate = (order = {}) => {
  const stored = Number(order?.taxRate)
  if (Number.isFinite(stored) && stored >= 0) return stored

  const net = Number(order?.itemsPrice) || 0
  const tax = Number(order?.taxPrice) || 0
  if (net > 0 && tax > 0) return (tax / net) * 100

  return DEFAULT_VAT_RATE
}

/**
 * Split a VAT-inclusive amount into what the goods cost and the VAT inside it.
 */
export const splitVatInclusive = (grossAmount, rate) => {
  const gross = Number(grossAmount) || 0
  const resolvedRate = Number(rate) || 0

  if (resolvedRate <= 0) {
    return { gross, net: gross, vat: 0 }
  }

  const net = gross / (1 + resolvedRate / 100)
  return { gross, net, vat: gross - net }
}

/**
 * Compute VAT and final total for a cart or order.
 * Mirrors `server/utils/vat.js` exactly.
 */
export const computeOrderVat = ({
  goodsSubtotal = 0,
  discountsTotal = 0,
  deliveryCharge = 0,
  paymentChargesTotal = 0,
  vatEnabled = false,
  taxRate = 0,
  vatMode = "exclusive",
  taxType = "percentage",
} = {}) => {
  const goods = Math.max(0, toNumber(goodsSubtotal, 0))
  const discounts = Math.max(0, toNumber(discountsTotal, 0))
  const delivery = Math.max(0, toNumber(deliveryCharge, 0))
  const fees = Math.max(0, toNumber(paymentChargesTotal, 0))

  const goodsAfterDiscount = Math.max(0, goods - discounts)
  const preVatBase = round2(goodsAfterDiscount + delivery + fees)

  const rate = vatEnabled && Number.isFinite(Number(taxRate)) && Number(taxRate) > 0 ? Number(taxRate) : 0
  const mode = vatMode === "inclusive" ? "inclusive" : "exclusive"

  if (rate <= 0) {
    return {
      vatRate: 0,
      vatMode: mode,
      taxType,
      addedVat: 0,
      vatAmount: 0,
      taxableBase: preVatBase,
      total: preVatBase,
    }
  }

  if (taxType === "fixed") {
    const fixedTax = round2(rate)
    return {
      vatRate: fixedTax,
      vatMode: "exclusive",
      taxType: "fixed",
      addedVat: fixedTax,
      vatAmount: fixedTax,
      taxableBase: preVatBase,
      total: round2(preVatBase + fixedTax),
    }
  }

  if (mode === "exclusive") {
    const addedVat = round2((preVatBase * rate) / 100)
    return {
      vatRate: rate,
      vatMode: "exclusive",
      taxType: "percentage",
      addedVat,
      vatAmount: addedVat,
      taxableBase: preVatBase,
      total: round2(preVatBase + addedVat),
    }
  }

  const goodsIncludedVat = round2(splitVatInclusive(goodsAfterDiscount, rate).vat)
  const feesVat = round2(((delivery + fees) * rate) / 100)
  return {
    vatRate: rate,
    vatMode: "inclusive",
    taxType: "percentage",
    addedVat: feesVat,
    vatAmount: round2(goodsIncludedVat + feesVat),
    taxableBase: preVatBase,
    total: round2(preVatBase + feesVat),
  }
}

/**
 * Per-line VAT split for a list of order items, plus the column totals.
 */
export const splitItemsVat = (items = [], rate) => {
  const lines = (Array.isArray(items) ? items : []).map((item) => {
    const quantity = Number(item?.quantity) || 0
    const unitPrice = Number(item?.price) || 0
    return { item, quantity, unitPrice, ...splitVatInclusive(unitPrice * quantity, rate) }
  })

  return {
    lines,
    net: lines.reduce((sum, line) => sum + line.net, 0),
    vat: lines.reduce((sum, line) => sum + line.vat, 0),
    gross: lines.reduce((sum, line) => sum + line.gross, 0),
  }
}

/**
 * "VAT 5%" / "VAT 0%" -- the rate belongs in the column heading so the reader
 * can see which rate produced the numbers underneath it.
 */
export const formatVatRateLabel = (rate) => {
  const resolved = Number(rate) || 0
  const rounded = Math.round(resolved * 100) / 100
  return `VAT ${rounded}%`
}
