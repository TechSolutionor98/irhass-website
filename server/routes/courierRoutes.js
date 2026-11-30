import express from "express"
import asyncHandler from "express-async-handler"
import leopardsService from "../services/leopardsService.js"
import Order from "../models/orderModel.js"
import Settings from "../models/settingsModel.js"
import { protect, admin } from "../middleware/authMiddleware.js"
import { logActivity } from "../middleware/permissionMiddleware.js"

const router = express.Router()

// @desc    Get all Leopards cities
// @route   GET /api/courier/cities
// @access  Admin
router.get(
  "/cities",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    try {
      const cities = await leopardsService.getAllCities()
      res.json({ success: true, count: cities.length, cities })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })
)

// @desc    Get courier settings
// @route   GET /api/courier/config
// @access  Admin
router.get(
  "/config",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const config = await leopardsService.getConfig()
    res.json({
      success: true,
      config: {
        ...config,
        apiPassword: config.apiPassword ? "••••••••" : "",
        hasPassword: Boolean(config.apiPassword),
      },
    })
  })
)

// @desc    Update courier settings
// @route   POST /api/courier/config
// @access  Admin
router.post(
  "/config",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    let settings = await Settings.findOne()
    if (!settings) {
      settings = new Settings()
    }

    const {
      apiKey,
      apiPassword,
      originCityId,
      originCityName,
      shipperName,
      shipperPhone,
      shipperEmail,
      shipperAddress,
      isLive,
      defaultWeightGrams,
    } = req.body

    if (!settings.leopardsCourier) {
      settings.leopardsCourier = {}
    }

    if (apiKey !== undefined) settings.leopardsCourier.apiKey = apiKey
    if (apiPassword && apiPassword !== "••••••••") {
      settings.leopardsCourier.apiPassword = apiPassword
    }
    if (originCityId !== undefined) settings.leopardsCourier.originCityId = Number(originCityId)
    if (originCityName !== undefined) settings.leopardsCourier.originCityName = originCityName
    if (shipperName !== undefined) settings.leopardsCourier.shipperName = shipperName
    if (shipperPhone !== undefined) settings.leopardsCourier.shipperPhone = shipperPhone
    if (shipperEmail !== undefined) settings.leopardsCourier.shipperEmail = shipperEmail
    if (shipperAddress !== undefined) settings.leopardsCourier.shipperAddress = shipperAddress
    if (isLive !== undefined) settings.leopardsCourier.isLive = Boolean(isLive)
    if (defaultWeightGrams !== undefined) settings.leopardsCourier.defaultWeightGrams = Number(defaultWeightGrams)

    settings.updatedBy = req.user._id
    await settings.save()

    res.json({
      success: true,
      message: "Leopards Courier settings updated successfully",
      config: {
        ...settings.leopardsCourier.toObject(),
        apiPassword: settings.leopardsCourier.apiPassword ? "••••••••" : "",
      },
    })
  })
)

// @desc    Book order parcel with Leopards
// @route   POST /api/courier/book/:orderId
// @access  Admin
router.post(
  "/book/:orderId",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const { orderId } = req.params
    const {
      weightGrams,
      pieces,
      destinationCityId,
      specialInstructions,
      manualCollectAmount,
      updateStatusTo,
    } = req.body

    const order = await Order.findById(orderId).populate("user", "name email phone")
    if (!order) {
      res.status(404)
      throw new Error("Order not found")
    }

    if (order.courier?.trackingNumber && !order.courier?.isCancelled) {
      res.status(400)
      throw new Error(`Order already booked with CN: ${order.courier.trackingNumber}`)
    }

    try {
      const bookResult = await leopardsService.bookPacket({
        order,
        weightGrams: weightGrams || order.courier?.weightGrams || 1000,
        pieces: pieces || 1,
        destinationCityId,
        specialInstructions,
        manualCollectAmount,
      })

      // Update Order
      order.trackingId = bookResult.trackNumber
      order.courier = {
        provider: "Leopards",
        trackingNumber: bookResult.trackNumber,
        slipUrl: bookResult.slipUrl,
        bookedAt: new Date(),
        status: "Booked",
        statusRemarks: "Packet booked with Leopards Courier",
        originCityId: 789,
        destinationCityId: bookResult.destCityId,
        destinationCityName: bookResult.destCityName,
        weightGrams: bookResult.packetWeight,
        pieces: pieces || 1,
        collectAmount: bookResult.collectAmount,
        isCancelled: false,
        lastTrackedAt: new Date(),
      }

      if (updateStatusTo) {
        order.status = updateStatusTo
      } else if (order.status === "Pending" || order.status === "Processing") {
        order.status = "Ready for Shipment"
      }

      const updatedOrder = await order.save()

      try {
        await logActivity({
          user: req.user,
          action: "STATUS_CHANGE",
          module: "ORDERS",
          description: `Booked order ${order._id} with Leopards CN ${bookResult.trackNumber}`,
          targetId: order._id,
          targetName: bookResult.trackNumber,
          req,
        })
      } catch (logErr) {
        // Ignore logger error
      }

      res.json({
        success: true,
        message: "Order successfully booked with Leopards Courier",
        trackNumber: bookResult.trackNumber,
        slipUrl: bookResult.slipUrl,
        order: updatedOrder,
      })
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err.message || "Failed to book packet with Leopards",
      })
    }
  })
)

// @desc    Live track a packet by CN number
// @route   GET /api/courier/track/:trackNumber
// @access  Public (customers & admin)
router.get(
  "/track/:trackNumber",
  asyncHandler(async (req, res) => {
    const { trackNumber } = req.params
    if (!trackNumber) {
      res.status(400)
      throw new Error("Track number is required")
    }

    try {
      const trackData = await leopardsService.trackPacket(trackNumber)

      // Optionally sync to Order in background if found
      if (trackData.success) {
        Order.findOne({
          $or: [{ trackingId: trackNumber }, { "courier.trackingNumber": trackNumber }],
        })
          .then(async (order) => {
            if (order) {
              if (!order.courier) order.courier = { provider: "Leopards" }
              order.courier.status = trackData.status
              order.courier.statusRemarks = trackData.statusRemarks
              order.courier.lastTrackedAt = new Date()
              if (trackData.history && trackData.history.length > 0) {
                order.courier.trackingHistory = trackData.history
              }
              // If Leopards says Delivered, update deliveredAt
              if (trackData.status?.toLowerCase().includes("delivered") && !order.isDelivered) {
                order.isDelivered = true
                order.deliveredAt = new Date()
              }
              await order.save()
            }
          })
          .catch(() => {})
      }

      res.json(trackData)
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message || "Failed to track packet",
      })
    }
  })
)

// @desc    Cancel booked packet
// @route   POST /api/courier/cancel/:orderId
// @access  Admin
router.post(
  "/cancel/:orderId",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const { orderId } = req.params
    const order = await Order.findById(orderId)
    if (!order) {
      res.status(404)
      throw new Error("Order not found")
    }

    const cnNumber = order.courier?.trackingNumber || order.trackingId
    if (!cnNumber) {
      res.status(400)
      throw new Error("Order has no tracking number to cancel")
    }

    try {
      await leopardsService.cancelPacket(cnNumber)

      if (order.courier) {
        order.courier.isCancelled = true
        order.courier.cancelledAt = new Date()
        order.courier.status = "Cancelled"
      }

      await order.save()

      try {
        await logActivity({
          user: req.user,
          action: "UPDATE",
          module: "ORDERS",
          description: `Cancelled Leopards booking for CN ${cnNumber}`,
          targetId: order._id,
          targetName: cnNumber,
          req,
        })
      } catch (e) {}

      res.json({
        success: true,
        message: `Packet ${cnNumber} successfully cancelled with Leopards`,
        order,
      })
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err.message || "Failed to cancel packet",
      })
    }
  })
)

// @desc    Generate pickup load sheet
// @route   POST /api/courier/load-sheet
// @access  Admin
router.post(
  "/load-sheet",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const { orderIds, cnNumbers, courierName, courierCode } = req.body

    let cns = []
    if (Array.isArray(cnNumbers) && cnNumbers.length > 0) {
      cns = cnNumbers
    } else if (Array.isArray(orderIds) && orderIds.length > 0) {
      const orders = await Order.find({ _id: { $in: orderIds } })
      cns = orders
        .map((o) => o.courier?.trackingNumber || o.trackingId)
        .filter(Boolean)
    }

    if (cns.length === 0) {
      res.status(400)
      throw new Error("No valid CN numbers found for load sheet generation")
    }

    try {
      const result = await leopardsService.generateLoadSheet(
        cns,
        courierName || "Leopards",
        courierCode || "LCS"
      )
      res.json(result)
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err.message || "Failed to generate load sheet",
      })
    }
  })
)

export default router
