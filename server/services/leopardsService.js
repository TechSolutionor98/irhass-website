import axios from "axios"
import path from "path"
import { fileURLToPath } from "url"
import dotenv from "dotenv"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, "../.env") })
import Settings from "../models/settingsModel.js"

let cachedCities = null
let cachedCitiesTime = 0
const CACHE_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours

class LeopardsService {
  async getConfig() {
    let settings = null
    try {
      settings = await Settings.findOne()
    } catch (e) {
      // Ignore DB error, use env
    }

    const leopardsSettings = settings?.leopardsCourier || {}

    const apiKey = leopardsSettings.apiKey || process.env.LEOPARDS_API_KEY || ""
    const apiPassword = leopardsSettings.apiPassword || process.env.LEOPARDS_API_PASSWORD || ""
    const isLive =
      leopardsSettings.isLive !== undefined
        ? leopardsSettings.isLive
        : process.env.LEOPARDS_ENV !== "staging"

    const baseUrl = isLive
      ? "https://merchantapi.leopardscourier.com/api/"
      : "https://merchantapistaging.leopardscourier.com/api/"

    return {
      apiKey,
      apiPassword,
      isLive,
      baseUrl,
      originCityId: leopardsSettings.originCityId || parseInt(process.env.LEOPARDS_ORIGIN_CITY_ID, 10) || 789,
      originCityName: leopardsSettings.originCityName || "Lahore",
      shipperName: leopardsSettings.shipperName || process.env.LEOPARDS_SHIPPER_NAME || "IRHA'S WARDROBE",
      shipperPhone:
        this.cleanPhoneNumber(
          leopardsSettings.shipperPhone ||
          process.env.LEOPARDS_SHIPPER_PHONE ||
          "03214980835"
        ) || "03214980835",
      shipperEmail: leopardsSettings.shipperEmail || process.env.LEOPARDS_SHIPPER_EMAIL || "info@irhaas.com",
      shipperAddress:
        leopardsSettings.shipperAddress ||
        process.env.LEOPARDS_SHIPPER_ADDRESS ||
        "26 Mughal Street, Bilal Road, Rasheed Pura, Cantt, Lahore",
      defaultWeightGrams: leopardsSettings.defaultWeightGrams || 1000,
    }
  }

  async getAllCities(forceRefresh = false) {
    const now = Date.now()
    if (!forceRefresh && cachedCities && now - cachedCitiesTime < CACHE_TTL_MS) {
      return cachedCities
    }

    const config = await this.getConfig()
    if (!config.apiKey || !config.apiPassword) {
      throw new Error("Leopards API Key or Password not configured.")
    }

    try {
      const url = `${config.baseUrl}getAllCities/format/json/`
      const res = await axios.post(
        url,
        {
          api_key: config.apiKey,
          api_password: config.apiPassword,
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 20000,
        }
      )

      if (res.data?.status === 1 && Array.isArray(res.data.city_list)) {
        cachedCities = res.data.city_list
        cachedCitiesTime = now
        return cachedCities
      }

      if (cachedCities) return cachedCities
      throw new Error(res.data?.error || "Failed to fetch cities from Leopards")
    } catch (err) {
      if (cachedCities) return cachedCities
      throw new Error(`Leopards getAllCities error: ${err.message}`)
    }
  }

  async findCityByName(cityName) {
    if (!cityName) return null
    try {
      const cities = await this.getAllCities()
      const search = cityName.trim().toLowerCase()

      // Exact match
      let found = cities.find(
        (c) => c.name && c.name.trim().toLowerCase() === search
      )
      if (found) return found

      // Substring match
      found = cities.find(
        (c) =>
          c.name &&
          (search.includes(c.name.trim().toLowerCase()) ||
            c.name.trim().toLowerCase().includes(search))
      )
      return found || null
    } catch (e) {
      return null
    }
  }

  cleanPhoneNumber(phone) {
    if (!phone) return ""
    // Strip everything except digits
    let digits = String(phone).replace(/\D/g, "")
    // Convert 00923XXXXXXXXX to 03XXXXXXXXX
    if (digits.startsWith("0092") && digits.length >= 13) {
      digits = "0" + digits.slice(4)
    } else if (digits.startsWith("92") && digits.length >= 12) {
      digits = "0" + digits.slice(2)
    } else if (digits.startsWith("3") && digits.length === 10) {
      digits = "0" + digits
    }
    // Limit to 13 digits max as required by Leopards API
    if (digits.length > 13) {
      digits = digits.slice(-11)
    }
    return digits
  }

  async bookPacket({
    order,
    weightGrams,
    pieces = 1,
    destinationCityId,
    specialInstructions = "",
    manualCollectAmount,
  }) {
    const config = await this.getConfig()
    if (!config.apiKey || !config.apiPassword) {
      throw new Error("Leopards API Credentials (API Key & Password) are missing.")
    }

    // 1. Determine destination city
    let destCityId = destinationCityId
    let destCityName = order.shippingAddress?.city || ""

    if (!destCityId && destCityName) {
      const matchedCity = await this.findCityByName(destCityName)
      if (matchedCity) {
        destCityId = matchedCity.id
        destCityName = matchedCity.name
      }
    }

    if (!destCityId) {
      throw new Error(
        `Could not resolve Leopards Destination City for "${order.shippingAddress?.city || "Unknown"}". Please select a valid city from the list.`
      )
    }

    // 2. Determine collect amount (COD)
    let collectAmount = 0
    if (manualCollectAmount !== undefined && manualCollectAmount !== null) {
      collectAmount = Math.max(0, Math.round(Number(manualCollectAmount)))
    } else if (order.isPaid) {
      collectAmount = 0 // Prepaid
    } else {
      const orderTotal =
        order.totalPrice ||
        order.totalAmount ||
        order.grandTotal ||
        (Array.isArray(order.orderItems)
          ? order.orderItems.reduce((acc, item) => acc + (Number(item.price || item.pricePKR || 0) * (item.quantity || 1)), 0) +
            Number(order.shippingPrice || 0)
          : 0)
      collectAmount = Math.max(0, Math.round(Number(orderTotal || 0)))
    }

    // 3. Weight
    const packetWeight = weightGrams ? parseInt(weightGrams, 10) : config.defaultWeightGrams

    // 4. Customer info
    const consigneeName =
      order.shippingAddress?.fullName ||
      `${order.user?.name || "Valued Customer"}`.trim()
    const consigneePhone =
      this.cleanPhoneNumber(order.shippingAddress?.phone) ||
      this.cleanPhoneNumber(order.user?.phone) ||
      "03000000000"
    const consigneeAddress = [
      order.shippingAddress?.address,
      order.shippingAddress?.postalCode,
      destCityName,
    ]
      .filter(Boolean)
      .join(", ")

    const orderRef =
      order.orderNumber ||
      (order._id ? order._id.toString().slice(-8) : String(Date.now()))

    const instructions =
      specialInstructions ||
      order.customerNotes ||
      order.notes ||
      `Order #${orderRef} - Irha's Wardrobe`

    const payload = {
      api_key: config.apiKey,
      api_password: config.apiPassword,
      booked_packet_weight: packetWeight,
      booked_packet_vol_weight_w: "",
      booked_packet_vol_weight_h: "",
      booked_packet_vol_weight_l: "",
      booked_packet_no_piece: pieces || 1,
      booked_packet_collect_amount: collectAmount,
      booked_packet_order_id: String(orderRef),
      origin_city: config.originCityId,
      destination_city: destCityId,
      shipment_name_eng: config.shipperName,
      shipment_email: config.shipperEmail,
      shipment_phone: this.cleanPhoneNumber(config.shipperPhone) || "03214980835",
      shipment_address: config.shipperAddress,
      consignment_name_eng: consigneeName,
      consignment_email: order.shippingAddress?.email || order.user?.email || "",
      consignment_phone: consigneePhone,
      consignment_phone_two: "",
      consignment_phone_three: "",
      consignment_address: consigneeAddress,
      special_instructions: instructions,
      shipment_type: "overnight",
      return_address: config.shipperAddress,
      return_city: config.originCityId,
    }

    const url = `${config.baseUrl}bookPacket/format/json/`
    const res = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 30000,
    })

    const data = res.data

    if (data.status === 1 && data.track_number) {
      return {
        success: true,
        trackNumber: String(data.track_number),
        slipUrl: data.slip_link || "",
        collectAmount,
        packetWeight,
        destCityId,
        destCityName,
      }
    }

    const errorMsg =
      typeof data.error === "object"
        ? JSON.stringify(data.error)
        : data.error || "Failed to book packet with Leopards Courier"

    throw new Error(errorMsg)
  }

  async trackPacket(trackNumber) {
    if (!trackNumber) {
      throw new Error("Tracking / CN number is required")
    }

    const config = await this.getConfig()
    const url = `${config.baseUrl}trackBookedPacket/format/json/`

    const res = await axios.post(
      url,
      {
        api_key: config.apiKey,
        api_password: config.apiPassword,
        track_numbers: String(trackNumber).trim(),
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 20000,
      }
    )

    const data = res.data
    if (data.status === 1 && Array.isArray(data.packet_list) && data.packet_list.length > 0) {
      const packet = data.packet_list[0]
      const rawDetails =
        packet["Tracking Detail"] || packet["tracking_detail"] || []

      const formattedHistory = Array.isArray(rawDetails)
        ? rawDetails.map((item) => ({
            status: item["Staus"] || item["Status"] || item["status"] || "",
            receiverName:
              item["Reciever Name"] || item["Receiver Name"] || item["receiver_name"] || "",
            activityDate:
              item["Activity Date"] || item["activity_date"] || item["Date"] || "",
            reason: item["Reason"] || item["reason"] || "",
          }))
        : []

      return {
        success: true,
        trackNumber: packet.track_number || trackNumber,
        status: packet.booked_packet_status || "In Process",
        statusRemarks: packet.status_remarks || packet.status_reamrks || "",
        activityDate: packet.activity_date || "",
        originCity: packet.origin_city_name || "",
        destinationCity: packet.destination_city_name || "",
        consigneeName: packet.consignment_name_eng || "",
        collectAmount: packet.booked_packet_collect_amount || 0,
        weight: packet.booked_packet_weight || 0,
        history: formattedHistory,
      }
    }

    return {
      success: false,
      trackNumber,
      status: "Unknown",
      error: data.error || "No tracking information found for this CN number.",
      history: [],
    }
  }

  async cancelPacket(cnNumber) {
    if (!cnNumber) throw new Error("CN Number is required to cancel packet")
    const config = await this.getConfig()
    const url = `${config.baseUrl}cancelBookedPackets/format/json/`

    const res = await axios.post(
      url,
      {
        api_key: config.apiKey,
        api_password: config.apiPassword,
        cn_numbers: String(cnNumber).trim(),
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 20000,
      }
    )

    if (res.data?.status === 1 || res.data?.status === "1") {
      return { success: true, message: "Packet cancelled successfully" }
    }

    const err =
      typeof res.data?.error === "object"
        ? JSON.stringify(res.data.error)
        : res.data?.error || "Failed to cancel packet"
    throw new Error(err)
  }

  async generateLoadSheet(cnNumbers, courierName = "Leopards", courierCode = "LCS") {
    if (!Array.isArray(cnNumbers) || cnNumbers.length === 0) {
      throw new Error("List of CN numbers is required")
    }

    const config = await this.getConfig()
    const url = `${config.baseUrl}generateLoadSheet/format/json/`

    const res = await axios.post(
      url,
      {
        api_key: config.apiKey,
        api_password: config.apiPassword,
        cn_numbers: cnNumbers,
        courier_name: courierName,
        courier_code: courierCode,
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 25000,
      }
    )

    if (res.data?.status === "1" || res.data?.status === 1) {
      const loadSheetId = res.data.load_sheet_id
      const downloadUrl = `${config.baseUrl}downloadLoadSheet/`
      return {
        success: true,
        loadSheetId,
        downloadUrl,
      }
    }

    throw new Error(res.data?.error || "Failed to generate load sheet")
  }
}

export default new LeopardsService()
