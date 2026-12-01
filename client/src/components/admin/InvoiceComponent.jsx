import React, { forwardRef } from "react"
import { getInvoiceBreakdown } from "../../utils/invoiceBreakdown"
import { resolveOrderItemBasePrice, computeBaseSubtotal, deriveBaseDiscount } from "../../utils/orderPricing"
import { getPaymentMethodDisplay, getPaymentMethodBadgeColor, getOrderCountryName, formatOrderPrice } from "../../utils/paymentUtils"
import { orderPickupStore } from "../../utils/orderCustomer"

const InvoiceComponent = forwardRef(({ order, showStatus, isQuotation }, ref) => {
  if (!order) return null

  const formatPrice = (price) => {
    return formatOrderPrice(price, order)
  }

  const resolvedItems = Array.isArray(order?.orderItems) ? order.orderItems : []

  // Separate protection items from regular items
  const protectionItems = resolvedItems.filter(item => item.isProtection || item.protectionData || item.protectionFor)
  const regularItems = resolvedItems.filter(item => !item.isProtection && !item.protectionData && !item.protectionFor)

  const baseSubtotal = computeBaseSubtotal(regularItems)

  const {
    subtotal,
    shipping,
    tax,
    vatRate,
    vatMode,
    vatLabel,
    couponCode,
    couponDiscount,
    referralDiscount,
    loyaltyDiscount,
    displayTotal,
    codFee,
    codShippingFee,
    isCOD,
    paymentCharges,
    hasPaymentCharges,
  } = getInvoiceBreakdown(order)

  const derivedDiscount = deriveBaseDiscount(baseSubtotal, subtotal)
  const currentDate = new Date().toLocaleDateString()
  const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : currentDate

  return (
    <div
      ref={ref}
      className="bg-white pl-8 pr-8 pb-8 max-w-4xl mx-auto font-sans text-black"
      style={{
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
        colorAdjust: "exact",
      }}
    >
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="text-black relative overflow-hidden pb-2 mb-2">
        {/* Top row: Centered Brand Logo */}
        <div className="flex justify-center items-center w-full mb-3">
          <img
            src="/logo.png"
            alt="Irha's Wardrobe"
            className="w-52 h-20 object-contain mx-auto"
            onError={(e) => {
              e.target.style.display = "none"
              if (e.target.nextSibling) e.target.nextSibling.style.display = "flex"
            }}
          />
        </div>

        {/* Contact Details on Left, Simple Invoice Details on Right */}
        <div className="flex justify-between items-start gap-6 ml-2">
          {/* Left Details */}
          <div className="w-1/2 p-2">
            <h2 className="text-2xl font-bold mb-1">CONTACT DETAILS</h2>
            <p className="text-black text-sm italic mb-2">
              <strong>We Are Here For You</strong>
            </p>
            <div className="text-sm text-black space-y-1">
              <p>✉️ Email: info@irhaas.com</p>
              <p>🌐 Website: www.irhaas.com</p>
              <p>📞 Phone: +92 321 498 0835</p>
            </div>
          </div>

          {/* Right Details (Simple, no box/border, matching left side) */}
          <div className="w-1/2 text-end p-2 max-w-xs ml-auto">
            <h2 className="text-2xl font-bold mb-1 text-black">
              {isQuotation ? "QUOTATION" : tax > 0 && vatRate > 0 ? `${vatLabel.toUpperCase()} INVOICE` : "INVOICE"}
            </h2>
            <div className="text-lg font-semibold mb-1 text-black">
              {isQuotation ? "Quotation" : "Order"}: #{order?._id?.slice(-6)}
            </div>
            <div className="text-sm text-black">
              📅 Date: {orderDate}
            </div>
            {showStatus && !isQuotation && (
              <div className="text-sm font-semibold mt-1 text-lime-700">
                🏷️ Status: {order.status}
              </div>
            )}
            {showStatus && isQuotation && (
              <div className="text-sm font-semibold mt-1 text-lime-700">
                🏷️ Status: {order.quotationStatus || "Draft"}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Order Summary Section */}
      <div className="bg-white border-l-4 pl-2 border-lime-500">
        <h3 className="text-2xl font-bold text-lime-800 mb-2 uppercase tracking-wide">
          📋 {isQuotation ? "Quotation Summary" : "Order Summary"}
        </h3>

        {/* Store Pickup or Delivery Addresses */}
        {order.deliveryType === "pickup" ? (
          <div className="mb-2 rounded-lg border-2 border-lime-200 bg-white px-3 py-1 relative">
            <div className="absolute -top-3 left-3 bg-white px-2">
              <h4 className="text-sm font-bold text-lime-700 uppercase">🏬 Collect From Store</h4>
            </div>
            <div className="pt-2 space-y-1 text-sm">
              <p><strong>Branch:</strong> {orderPickupStore(order).name || "N/A"}</p>
              {orderPickupStore(order).address && (
                <p><strong>Address:</strong> {orderPickupStore(order).address}</p>
              )}
              {orderPickupStore(order).phone && (
                <p><strong>Branch phone:</strong> {orderPickupStore(order).phone}</p>
              )}
              <p><strong>Collected by:</strong> {order.pickupDetails?.name || order.shippingAddress?.name || order.user?.name || "N/A"}</p>
              <p><strong>Contact:</strong> {order.pickupDetails?.phone || order.shippingAddress?.phone || "N/A"}</p>
              <p><strong>Email:</strong> {order.pickupDetails?.email || order.shippingAddress?.email || order.user?.email || "N/A"}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 gap-6 mb-2">
            {/* Delivery Address */}
            <div className="bg-white border-2 border-lime-200 rounded-lg px-3 py-1 relative">
              <div className="absolute -top-3 left-3 bg-white px-2">
                <h4 className="text-sm font-bold text-lime-700 uppercase">📦 Delivery Address</h4>
              </div>
              <div className="pt-2 space-y-1 text-sm">
                <p><strong>Name:</strong> {order.shippingAddress?.name || order.user?.name || "N/A"}</p>
                <p><strong>Email:</strong> {order.shippingAddress?.email || "N/A"}</p>
                <p><strong>Phone:</strong> {order.shippingAddress?.phone || "N/A"}</p>
                <p><strong>Address:</strong> {order.shippingAddress?.address || "N/A"}</p>
                <p><strong>City:</strong> {order.shippingAddress?.city || "N/A"}</p>
                <p><strong>State:</strong> {order.shippingAddress?.state || "N/A"}</p>
                <p><strong>Zip Code:</strong> {order.shippingAddress?.zipCode || "N/A"}</p>
                <p><strong>Country:</strong> {getOrderCountryName(order)}</p>
              </div>
            </div>

            {/* Billing Address */}
            <div className="bg-white border-2 border-lime-200 rounded-lg px-3 py-1 relative">
              <div className="absolute -top-3 left-3 bg-white px-2">
                <h4 className="text-sm font-bold text-lime-700 uppercase">💳 Billing Address</h4>
              </div>
              <div className="pt-2 space-y-1 text-sm">
                <p><strong>Name:</strong> {order.billingAddress?.name || order.shippingAddress?.name || order.user?.name || "N/A"}</p>
                <p><strong>Email:</strong> {order.billingAddress?.email || order.shippingAddress?.email || "N/A"}</p>
                <p><strong>Phone:</strong> {order.billingAddress?.phone || order.shippingAddress?.phone || "N/A"}</p>
                <p><strong>Address:</strong> {order.billingAddress?.address || order.shippingAddress?.address || "N/A"}</p>
                <p><strong>City:</strong> {order.billingAddress?.city || order.shippingAddress?.city || "N/A"}</p>
                <p><strong>State:</strong> {order.billingAddress?.state || order.shippingAddress?.state || "N/A"}</p>
                <p><strong>Zip Code:</strong> {order.billingAddress?.zipCode || order.shippingAddress?.zipCode || "N/A"}</p>
                <p><strong>Country:</strong> {getOrderCountryName(order)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Seller Comments */}
        {order.sellerComments && (
          <div className="mb-4 bg-blue-50 border-2 border-blue-200 rounded-lg p-3">
            <h4 className="text-sm font-bold text-blue-700 uppercase mb-2">💬 Seller Comments</h4>
            <p className="text-gray-700 whitespace-pre-wrap">{order.sellerComments}</p>
          </div>
        )}

        {/* Order Items Table (No VAT Column) */}
        <div className="mb-4">
          <h4 className="text-lg font-bold text-lime-800 mb-2 uppercase">
            🛍️ {isQuotation ? "Quotation Items" : "Order Items"}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-lime-300">
              <thead>
                <tr className="bg-lime-100">
                  <th className="border border-lime-300 px-3 py-2 text-left text-sm font-bold">Product</th>
                  <th className="border border-lime-300 px-3 py-2 text-center text-sm font-bold">Qty</th>
                  <th className="border border-lime-300 px-3 py-2 text-right text-sm font-bold">Price</th>
                  <th className="border border-lime-300 px-3 py-2 text-right text-sm font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {regularItems.map((item, index) => {
                  const basePrice = resolveOrderItemBasePrice(item)
                  const itemPrice = Number(item.price) || basePrice
                  const showDiscount = basePrice > itemPrice
                  const lineTotal = itemPrice * (item.quantity || 0)
                  const baseTotal = basePrice * (item.quantity || 0)

                  return (
                    <tr key={index} className="hover:bg-lime-50">
                      <td className="border border-lime-300 px-3 py-2 text-sm">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        {item.selectedColorData && (
                          <div className="text-xs text-purple-600 font-medium mt-1 flex items-center">
                            <span
                              className="inline-block w-3 h-3 rounded-full mr-1 border border-gray-300"
                              style={{ backgroundColor: item.selectedColorData.color?.toLowerCase() || "#9333ea" }}
                            />
                            Color: {item.selectedColorData.color}
                          </div>
                        )}
                        {item.selectedDosData && (
                          <div className="text-xs text-blue-600 font-medium mt-1 flex items-center">
                            💻 OS: {item.selectedDosData.dosType}
                          </div>
                        )}
                        {showDiscount && (
                          <div className="text-xs text-gray-500">Base: {formatPrice(basePrice)}</div>
                        )}
                      </td>
                      <td className="border border-lime-300 px-3 py-2 text-center text-sm">{item.quantity}</td>
                      <td className="border border-lime-300 px-3 py-2 text-right text-sm">
                        {formatPrice(itemPrice)}
                      </td>
                      <td className="border border-lime-300 px-3 py-2 text-right text-sm font-semibold">
                        {showDiscount && (
                          <span className="block text-xs text-gray-400 font-normal line-through">
                            {formatPrice(baseTotal)}
                          </span>
                        )}
                        <span>{formatPrice(lineTotal)}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Protection Plans Section (If Any, No VAT) */}
        {protectionItems.length > 0 && (
          <div className="mb-4">
            <h4 className="text-lg font-bold text-blue-800 mb-2 uppercase">🛡️ Protection Plans</h4>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-blue-300">
                <thead>
                  <tr className="bg-blue-100">
                    <th className="border border-blue-300 px-3 py-2 text-left text-sm font-bold">Protection</th>
                    <th className="border border-blue-300 px-3 py-2 text-center text-sm font-bold">Qty</th>
                    <th className="border border-blue-300 px-3 py-2 text-right text-sm font-bold">Price</th>
                    <th className="border border-blue-300 px-3 py-2 text-right text-sm font-bold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {protectionItems.map((item, index) => {
                    const itemPrice = Number(item.price) || 0
                    const lineTotal = itemPrice * (item.quantity || 0)

                    return (
                      <tr key={index} className="hover:bg-blue-50">
                        <td className="border border-blue-300 px-3 py-2 text-sm font-medium text-gray-900">
                          {item.name}
                        </td>
                        <td className="border border-blue-300 px-3 py-2 text-center text-sm">{item.quantity}</td>
                        <td className="border border-blue-300 px-3 py-2 text-right text-sm">
                          {formatPrice(itemPrice)}
                        </td>
                        <td className="border border-blue-300 px-3 py-2 text-right text-sm font-semibold">
                          {formatPrice(lineTotal)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Total Amount & Summary Breakdown (No VAT, Delivery Charges) */}
        <div className="border-2 border-lime-200 rounded-lg overflow-hidden">
          <div className="bg-white p-4 space-y-2">
            {derivedDiscount > 0 && (
              <div className="flex justify-between text-black">
                <span>Base Price:</span>
                <span className="line-through">{formatPrice(baseSubtotal)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-black">Subtotal:</span>
              <span className="text-black">{formatPrice(subtotal + (couponDiscount || 0))}</span>
            </div>

            {derivedDiscount > 0 && (
              <div className="flex justify-between">
                <span className="text-black">Discount:</span>
                <span className="text-green-600">-{formatPrice(derivedDiscount)}</span>
              </div>
            )}

            {(couponDiscount > 0 || (order.couponCode && order.discountAmount > 0)) && (
              <div className="flex justify-between">
                <span className="text-black">
                  {couponCode || order.couponCode ? `Coupon (${couponCode || order.couponCode})` : "Coupon Discount"}:
                </span>
                <span className="text-green-600">-{formatPrice(couponDiscount || order.discountAmount || 0)}</span>
              </div>
            )}

            {referralDiscount > 0 && (
              <div className="flex justify-between">
                <span className="text-black">
                  {order.referralRewardRole === "referee" ? "Referral welcome discount" : "Referral reward"}:
                </span>
                <span className="text-green-600">-{formatPrice(referralDiscount)}</span>
              </div>
            )}

            {loyaltyDiscount > 0 && (
              <div className="flex justify-between">
                <span className="text-black">Grabian Points applied:</span>
                <span className="text-green-600">-{formatPrice(loyaltyDiscount)}</span>
              </div>
            )}

            {/* Delivery Charges (No excl. VAT) */}
            {!(shipping === 0 && (
              (paymentCharges?.length > 0 && paymentCharges.some(c => c.name?.toLowerCase().includes('shipping') || c.name?.toLowerCase().includes('delivery'))) ||
              (!(paymentCharges?.length > 0) && isCOD && codShippingFee > 0)
            )) && (
                <div className="flex justify-between">
                  <span className="text-black">Delivery Charges:</span>
                  <span className="text-black">{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
                </div>
              )}

            {/* Payment Charges / COD Fees */}
            {paymentCharges?.length > 0 ? (
              paymentCharges.map((charge, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-black text-sm">💰 {charge.name}:</span>
                  <span className="text-black text-sm">{formatPrice(charge.amount)}</span>
                </div>
              ))
            ) : (
              <>
                {isCOD && codFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-black text-sm">💰 Payment Handling Fee:</span>
                    <span className="text-black text-sm">{formatPrice(codFee)}</span>
                  </div>
                )}
                {isCOD && codShippingFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-black text-sm">🚚 COD Delivery Fee:</span>
                    <span className="text-black text-sm">{formatPrice(codShippingFee)}</span>
                  </div>
                )}
              </>
            )}

            {tax > 0 && (
              <div className="flex justify-between">
                <span className="text-black">
                  {vatLabel || "VAT"}{vatRate > 0 ? ` (${vatRate}%${vatMode === "inclusive" ? " incl." : ""})` : ""}:
                </span>
                <span className="text-black">
                  {vatMode === "inclusive" ? `${formatPrice(tax)} (included)` : formatPrice(tax)}
                </span>
              </div>
            )}
          </div>

          {/* Grand Total */}
          <div className="bg-lime-50 border-t-2 border-lime-200 px-4 py-3 flex justify-between">
            <span className="text-lg font-semibold text-black">Total Amount:</span>
            <span className="text-lg font-bold text-lime-600">{formatPrice(displayTotal)}</span>
          </div>
        </div>

        {/* Payment & Order Particulars (Key on Left, Value on Right) */}
        <div className="mt-3 bg-white border-2 border-lime-200 rounded-lg p-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            {/* Payment Status */}
            <div className="flex justify-between items-center py-0.5 border-b border-lime-100">
              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                💳 Payment Status:
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  order.isPaid
                    ? "bg-green-100 text-green-800 border border-green-300"
                    : "bg-red-100 text-red-800 border border-red-300"
                }`}
              >
                {order.isPaid ? "✅ Paid" : "❌ Unpaid"}
              </span>
            </div>

            {/* Payment Method */}
            <div className="flex justify-between items-center py-0.5 border-b border-lime-100">
              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                💰 Payment Method:
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border border-gray-200 ${getPaymentMethodBadgeColor(
                  order
                )}`}
              >
                {getPaymentMethodDisplay(order)}
              </span>
            </div>

            {/* Paid Date */}
            <div className="flex justify-between items-center py-0.5">
              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                📅 {order.paidAt ? "Paid At:" : "Order Date:"}
              </span>
              <span className="text-gray-900 font-medium text-xs">
                {order.paidAt
                  ? new Date(order.paidAt).toLocaleDateString()
                  : orderDate}
              </span>
            </div>

            {/* Tracking ID */}
            <div className="flex justify-between items-center py-0.5">
              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                📦 Tracking ID:
              </span>
              {order.trackingId ? (
                <code className="bg-gray-100 border border-gray-300 px-2 py-0.5 rounded text-xs font-mono font-bold text-gray-800">
                  {order.trackingId}
                </code>
              ) : (
                <span className="text-xs text-gray-400 italic">Not Assigned</span>
              )}
            </div>
          </div>
        </div>

        {/* Notes */}
        {(order.customerNotes || order.notes) && (
          <div className="mt-4 bg-blue-50 border-l-4 border-blue-400 p-3 rounded-r-lg">
            <h4 className="font-semibold text-blue-800 mb-1">📝 Special Notes:</h4>
            <p className="text-blue-700 italic">{order.customerNotes || order.notes}</p>
          </div>
        )}
      </div>

      <div className="text-xs text-end mt-2 text-gray-500">🖨️ Printed: {currentDate}</div>
    </div>
  )
})

InvoiceComponent.displayName = "InvoiceComponent"

export default InvoiceComponent
