import React, { useState, useEffect, useRef } from "react"
import axios from "axios"
import {
  Truck,
  Package,
  Printer,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  XCircle,
  AlertCircle,
  ChevronDown,
  Clock,
  Search,
} from "lucide-react"
import config from "../../config/config"
import { getInvoiceBreakdown } from "../../utils/invoiceBreakdown"

const getToken = () =>
  localStorage.getItem("adminToken") ||
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  ""

const matchCityFromAddress = (cityList, addressObj) => {
  if (!Array.isArray(cityList) || cityList.length === 0 || !addressObj) return null

  const cityRaw = (addressObj.city || "").trim().toLowerCase()
  const stateRaw = (addressObj.state || "").trim().toLowerCase()
  const fullAddrRaw = `${addressObj.address || ""} ${addressObj.city || ""} ${addressObj.state || ""}`.toLowerCase()

  // 1. Exact match with customer city
  if (cityRaw) {
    const exact = cityList.find(
      (c) => c.name && c.name.trim().toLowerCase() === cityRaw
    )
    if (exact) return exact
  }

  // 2. StartsWith match (e.g., "Lahore" matches "Lahore Cantt", etc.)
  if (cityRaw) {
    const starts = cityList.find(
      (c) =>
        c.name &&
        (c.name.trim().toLowerCase().startsWith(cityRaw) ||
          cityRaw.startsWith(c.name.trim().toLowerCase()))
    )
    if (starts) return starts
  }

  // 3. Substring match for names > 3 chars
  if (cityRaw) {
    const sub = cityList.find(
      (c) =>
        c.name &&
        c.name.trim().length > 3 &&
        (cityRaw.includes(c.name.trim().toLowerCase()) ||
          c.name.trim().toLowerCase().includes(cityRaw))
    )
    if (sub) return sub
  }

  // 4. Check state field
  if (stateRaw) {
    const stateMatch = cityList.find(
      (c) => c.name && c.name.trim().toLowerCase() === stateRaw
    )
    if (stateMatch) return stateMatch
  }

  // 5. Look for prominent city name inside customer street address
  if (fullAddrRaw) {
    const inAddress = cityList.find(
      (c) =>
        c.name &&
        c.name.trim().length >= 4 &&
        new RegExp(`\\b${c.name.trim().toLowerCase()}\\b`, "i").test(fullAddrRaw)
    )
    if (inAddress) return inAddress
  }

  return null
}

export default function LeopardsCourierSection({ order, onOrderUpdated }) {
  const [cities, setCities] = useState([])
  const [selectedCityId, setSelectedCityId] = useState("")
  const [citySearch, setCitySearch] = useState("")
  const [weightGrams, setWeightGrams] = useState(order?.courier?.weightGrams || 1000)
  const [pieces, setPieces] = useState(order?.courier?.pieces || 1)

  const calculatedTotal = React.useMemo(() => {
    if (!order) return 0
    try {
      const breakdown = getInvoiceBreakdown(order)
      const bTotal = breakdown?.displayTotal || breakdown?.total
      if (bTotal && Number(bTotal) > 0) return Math.round(Number(bTotal))
    } catch (e) {}

    return Math.round(
      Number(order.totalPrice || order.totalAmount || order.grandTotal || 0)
    )
  }, [order])

  const isBooked = Boolean(order?.courier?.trackingNumber && !order?.courier?.isCancelled)

  const [collectAmount, setCollectAmount] = useState(() => {
    if (isBooked && order?.courier?.collectAmount !== undefined) {
      return order.courier.collectAmount
    }
    if (order?.isPaid) {
      return 0
    }
    return calculatedTotal > 0 ? calculatedTotal : 0
  })

  useEffect(() => {
    if (!isBooked) {
      if (order?.isPaid) {
        setCollectAmount(0)
      } else if (calculatedTotal > 0) {
        setCollectAmount(calculatedTotal)
      }
    }
  }, [calculatedTotal, order?.isPaid, isBooked])
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState("")
  const [copied, setCopied] = useState(false)

  // Tracking modal state
  const [showTrackModal, setShowTrackModal] = useState(false)
  const [trackingData, setTrackingData] = useState(null)
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState(null)

  // Custom searchable dropdown state
  const [isCityOpen, setIsCityOpen] = useState(false)
  const cityDropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(event.target)) {
        setIsCityOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const trackingNumber = order?.courier?.trackingNumber || order?.trackingId || ""
  const slipUrl = order?.courier?.slipUrl || ""

  // Load cities once if needed
  useEffect(() => {
    let isMounted = true
    const fetchCities = async () => {
      try {
        const token = getToken()
        const res = await axios.get(`${config.API_URL}/api/courier/cities`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
        if (isMounted && res.data?.cities) {
          const loadedCities = res.data.cities
          setCities(loadedCities)

          // Auto-match if not selected yet
          if (order?.courier?.destinationCityId) {
            setSelectedCityId(String(order.courier.destinationCityId))
          } else {
            const matched = matchCityFromAddress(loadedCities, order?.shippingAddress)
            if (matched) {
              setSelectedCityId(String(matched.id))
            }
          }
        }
      } catch (err) {
        console.error("Failed to load Leopards cities:", err)
      }
    }

    if (!isBooked) {
      fetchCities()
    }
    return () => {
      isMounted = false
    }
  }, [isBooked, order?._id])

  // Automatically select/sync city when cities are loaded or order changes
  useEffect(() => {
    if (order?.courier?.destinationCityId) {
      setSelectedCityId(String(order.courier.destinationCityId))
      return
    }

    if (cities.length > 0 && !selectedCityId) {
      const matched = matchCityFromAddress(cities, order?.shippingAddress)
      if (matched) {
        setSelectedCityId(String(matched.id))
      }
    }
  }, [cities, order?._id, order?.shippingAddress, order?.courier?.destinationCityId, selectedCityId])

  // Handle Book Packet
  const handleBookPacket = async (e) => {
    e?.preventDefault()
    if (!selectedCityId) {
      setError("Please select a destination city for Leopards Courier.")
      return
    }

    setLoading(true)
    setError(null)
    setSuccessMsg("")

    try {
      const token = getToken()
      const res = await axios.post(
        `${config.API_URL}/api/courier/book/${order._id}`,
        {
          destinationCityId: selectedCityId,
          weightGrams: Number(weightGrams) || 1000,
          pieces: Number(pieces) || 1,
          manualCollectAmount: Number(collectAmount),
          specialInstructions: specialInstructions || `Order #${order.orderNumber || order._id?.slice?.(-6)}`,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      if (res.data?.success) {
        setSuccessMsg(`Successfully booked! CN: ${res.data.trackNumber}`)
        if (onOrderUpdated && res.data.order) {
          onOrderUpdated(res.data.order)
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to book parcel with Leopards Courier")
    } finally {
      setLoading(false)
    }
  }

  // Handle Live Tracking
  const handleFetchTracking = async () => {
    if (!trackingNumber) return
    setTrackingLoading(true)
    setTrackingError(null)
    setShowTrackModal(true)

    try {
      const token = getToken()
      const res = await axios.get(`${config.API_URL}/api/courier/track/${trackingNumber}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (res.data) {
        setTrackingData(res.data)
      }
    } catch (err) {
      setTrackingError(err.response?.data?.message || err.message || "Could not fetch tracking data")
    } finally {
      setTrackingLoading(false)
    }
  }

  // Handle Cancel Booking
  const handleCancelBooking = async () => {
    if (!window.confirm(`Are you sure you want to cancel Leopards booking for CN: ${trackingNumber}?`)) {
      return
    }

    setLoading(true)
    setError(null)
    setSuccessMsg("")

    try {
      const token = getToken()
      const res = await axios.post(
        `${config.API_URL}/api/courier/cancel/${order._id}`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      if (res.data?.success) {
        setSuccessMsg("Booking cancelled successfully.")
        if (onOrderUpdated && res.data.order) {
          onOrderUpdated(res.data.order)
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to cancel booking")
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text) => {
    if (!text) return
    navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const sortedCities = React.useMemo(() => {
    return [...cities].sort((a, b) => (a.name || "").localeCompare(b.name || ""))
  }, [cities])

  const filteredCities = React.useMemo(() => {
    if (!citySearch.trim()) return sortedCities
    return sortedCities.filter((c) =>
      c.name?.toLowerCase().includes(citySearch.toLowerCase())
    )
  }, [sortedCities, citySearch])

  return (
    <div className="mt-6 border border-amber-200 bg-amber-50/40 rounded-xl p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-amber-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold">
            <Truck className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm md:text-base flex items-center gap-2">
              Leopards Courier Service
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                Official API
              </span>
            </h3>
            <p className="text-xs text-gray-500">1-Click Dispatch, Airway Bill Print & Real-Time Tracking</p>
          </div>
        </div>

        {isBooked && (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Booked
          </span>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg flex items-start gap-2">
          <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Content */}
      {isBooked ? (
        /* ALREADY BOOKED VIEW */
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-white p-3.5 rounded-lg border border-gray-200 text-xs">
            <div>
              <span className="text-gray-500 block mb-0.5">CN Tracking Number:</span>
              <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900 text-sm">
                <span>{trackingNumber}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(trackingNumber)}
                  className="p-1 hover:bg-gray-100 rounded text-gray-600 transition"
                  title="Copy Tracking ID"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <span className="text-gray-500 block mb-0.5">Destination City:</span>
              <span className="font-semibold text-gray-900">
                {order.courier?.destinationCityName || order.shippingAddress?.city || "—"}
              </span>
            </div>

            <div>
              <span className="text-gray-500 block mb-0.5">COD Amount:</span>
              <span className="font-semibold text-gray-900">
                Rs {order.courier?.collectAmount !== undefined ? order.courier.collectAmount.toLocaleString() : "0"}
              </span>
            </div>

            <div>
              <span className="text-gray-500 block mb-0.5">Status:</span>
              <span className="font-medium text-amber-700">
                {order.courier?.status || "Booked"}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {slipUrl && (
              <a
                href={slipUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition shadow-sm"
              >
                <Printer className="w-4 h-4" />
                Print Leopards Airway Bill / Slip
                <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
              </a>
            )}

            <button
              type="button"
              onClick={handleFetchTracking}
              disabled={trackingLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${trackingLoading ? "animate-spin" : ""}`} />
              Track Live Status
            </button>

            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition ml-auto"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel Booking
            </button>
          </div>
        </div>
      ) : (
        /* NOT BOOKED YET - BOOKING FORM */
        <form onSubmit={handleBookPacket} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Destination City Selection */}
            <div className="space-y-1 relative" ref={cityDropdownRef}>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-gray-700">
                  Destination City <span className="text-red-500">*</span>
                </label>
                {selectedCityId && (
                  <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Auto-Matched
                  </span>
                )}
              </div>

              {/* Single Clean Interactive Selector */}
              <button
                type="button"
                onClick={() => setIsCityOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white hover:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500 text-left shadow-sm transition"
              >
                <span className="font-semibold text-gray-900 truncate">
                  {cities.find((c) => String(c.id) === String(selectedCityId))?.name
                    ? `📍 ${cities.find((c) => String(c.id) === String(selectedCityId)).name}`
                    : "-- Select Leopards City --"}
                </span>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isCityOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Dropdown with Search (Only opens on click) */}
              {isCityOpen && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl p-2.5 max-h-64 flex flex-col animate-in fade-in zoom-in-95 duration-100">
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      autoFocus
                      value={citySearch}
                      onChange={(e) => setCitySearch(e.target.value)}
                      placeholder="Type to search 800+ cities..."
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-500 bg-gray-50/50"
                    />
                  </div>

                  <div className="overflow-y-auto flex-1 max-h-48 divide-y divide-gray-50 space-y-0.5">
                    {filteredCities.length === 0 ? (
                      <div className="py-3 text-xs text-gray-400 text-center">No matching cities found</div>
                    ) : (
                      filteredCities.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCityId(String(c.id))
                            setIsCityOpen(false)
                            setCitySearch("")
                          }}
                          className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md transition flex items-center justify-between ${
                            String(c.id) === String(selectedCityId)
                              ? "bg-amber-50 text-amber-900 font-bold"
                              : "hover:bg-gray-100 text-gray-700"
                          }`}
                        >
                          <span>{c.name}</span>
                          {String(c.id) === String(selectedCityId) && (
                            <Check className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <span className="text-[11px] text-gray-500 block truncate">
                Customer Address: <strong>{order?.shippingAddress?.city || "Not Provided"}</strong>
              </span>
            </div>

            {/* Weight */}
            <div className="space-y-1">
              <label className="block text-xs font-medium text-gray-700">
                Weight in Grams (e.g. 1000 = 1 KG)
              </label>
              <input
                type="number"
                min="100"
                step="50"
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                placeholder="1000"
                className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
              />
              <span className="text-[11px] text-gray-500 block">Standard suit is approx 800g - 1200g</span>
            </div>

            {/* COD Amount */}
            <div className="space-y-1">
              <label className="block text-xs font-medium text-gray-700">
                COD Amount to Collect (Rs)
              </label>
              <input
                type="number"
                min="0"
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
              />
              <span className="text-[11px] text-gray-500 block">
                {order?.isPaid ? (
                  <span className="text-green-600 font-medium">Order is Paid (Enter 0)</span>
                ) : (
                  <span>Auto-filled with Total Bill</span>
                )}
              </span>
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-gray-700">
              Special Delivery Instructions (Optional)
            </label>
            <input
              type="text"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g. Call before delivery / Handle with care"
              className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
            />
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-gray-500">
              Origin: <strong>Lahore Hub (26 Mughal St, Cantt)</strong>
            </span>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 active:scale-95 transition shadow-sm disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Booking with Leopards...
                </>
              ) : (
                <>
                  <Package className="w-3.5 h-3.5" />
                  Book with Leopards Courier
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* TRACKING MODAL */}
      {showTrackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-600" />
                <h4 className="font-bold text-gray-900 text-base">Leopards Live Tracking</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="bg-amber-50/50 p-3.5 rounded-xl border border-amber-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-gray-500 block">CN Number:</span>
                  <span className="font-mono font-bold text-gray-900 text-sm">{trackingNumber}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Current Status:</span>
                  <span className="font-semibold text-amber-800">
                    {trackingData?.status || "In Process"}
                  </span>
                </div>
              </div>

              {trackingError && (
                <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg">
                  {trackingError}
                </div>
              )}

              {trackingLoading ? (
                <div className="py-8 text-center text-xs text-gray-500 flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-600" />
                  Fetching live status from Leopards Courier...
                </div>
              ) : trackingData?.history && trackingData.history.length > 0 ? (
                <div className="space-y-3">
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Activity History
                  </h5>
                  <div className="relative pl-6 space-y-4 border-l-2 border-amber-200">
                    {trackingData.history.map((step, idx) => (
                      <div key={idx} className="relative">
                        <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white shadow-sm"></div>
                        <div className="text-xs">
                          <p className="font-semibold text-gray-900">{step.status || "Status Update"}</p>
                          {step.receiverName && (
                            <p className="text-gray-600">Receiver: {step.receiverName}</p>
                          )}
                          {step.reason && (
                            <p className="text-amber-700 italic">Reason: {step.reason}</p>
                          )}
                          <span className="text-[10px] text-gray-400">{step.activityDate}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-gray-500">
                  Parcel is registered. First scan will appear once picked up from warehouse.
                </div>
              )}

              <div className="pt-3 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowTrackModal(false)}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
