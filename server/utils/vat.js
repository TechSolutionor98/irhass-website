// Shared VAT / Tax calculation helper.
//
// Canonical implementation mirrored in `client/src/utils/vat.js`.
// Both Cart, Checkout, Order creation, and Invoices use these exact rules so
// displayed totals and server-computed order totals always match to the paisa.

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
 * Convert an active Tax document from `/api/tax` (Admin -> Tax) into VAT settings.
 * When no active Tax document exists (or rate <= 0), VAT is inactive (0%).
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
 * Split a VAT-inclusive amount into net goods value and included VAT.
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
 *
 * - Inactive (vatEnabled = false or rate <= 0): vatAmount = 0, addedVat = 0.
 * - Fixed taxType: flat taxRate (in Rs) added on top.
 * - Exclusive percentage mode: VAT is added on top of (goodsAfterDiscounts + delivery + paymentCharges).
 * - Inclusive percentage mode: Product prices already include VAT; VAT on delivery/payment fees
 *   is added on top, and total VAT reported is (goodsIncludedVat + feesVat).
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

  // Inclusive mode: goods already contain VAT; delivery/payment fees are taxed on top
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

export default {
  DEFAULT_VAT_RATE,
  DEFAULT_VAT_SETTINGS,
  resolveEffectiveVatFromTax,
  splitVatInclusive,
  computeOrderVat,
}
