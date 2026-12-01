import DeliveryCharge from "../models/deliveryChargeModel.js"
import PaymentMethodCharge from "../models/paymentMethodChargeModel.js"
import Settings from "../models/settingsModel.js"

/**
 * One-time idempotent setup for Pakistan city-based delivery pricing:
 * - Disables legacy free-shipping (0 Rs) delivery charges
 * - Ensures Lahore Delivery (Rs 250) and Out of Lahore Delivery (Rs 350) exist
 * - Disables COD handling fees so only delivery charges apply
 *
 * Guarded by `Settings.cityDeliveryConfigured` so subsequent edits made by
 * an admin in the dashboard are always preserved across restarts.
 */
export const ensureCityDeliverySetup = async () => {
  try {
    let settings = await Settings.findOne()
    if (!settings) {
      settings = new Settings()
    }

    if (settings.cityDeliveryConfigured) {
      return
    }

    // 1. Deactivate legacy 0-charge (free shipping) rules with no tiered bands
    await DeliveryCharge.updateMany(
      {
        charge: 0,
        $or: [{ rules: { $exists: false } }, { rules: { $size: 0 } }],
      },
      { $set: { isActive: false } },
    )

    // 2. Ensure Lahore Delivery (Rs 250) exists
    const existingLahore = await DeliveryCharge.findOne({
      name: { $regex: /^Lahore Delivery$/i },
      $or: [{ countryCode: "PK" }, { country: { $regex: /^Pakistan$/i } }],
    })

    if (!existingLahore) {
      await DeliveryCharge.create({
        name: "Lahore Delivery",
        description: "Standard delivery within Lahore city",
        charge: 250,
        minOrderAmount: 0,
        maxOrderAmount: null,
        rules: [],
        isActive: true,
        applicableAreas: ["Lahore"],
        country: "Pakistan",
        countryCode: "PK",
        isInternational: false,
        deliveryTime: "1-2 business days",
      })
    }

    // 3. Ensure Out of Lahore Delivery (Rs 350) exists
    const existingOutOfLahore = await DeliveryCharge.findOne({
      name: { $regex: /^Out of Lahore Delivery$/i },
      $or: [{ countryCode: "PK" }, { country: { $regex: /^Pakistan$/i } }],
    })

    if (!existingOutOfLahore) {
      await DeliveryCharge.create({
        name: "Out of Lahore Delivery",
        description: "Nationwide delivery outside Lahore",
        charge: 350,
        minOrderAmount: 0,
        maxOrderAmount: null,
        rules: [],
        isActive: true,
        applicableAreas: [],
        country: "Pakistan",
        countryCode: "PK",
        isInternational: false,
        deliveryTime: "2-4 business days",
      })
    }

    // 4. Deactivate COD handling/delivery fee overrides so only Delivery Charges apply
    const codPaymentCharges = await PaymentMethodCharge.find({
      paymentMethod: { $in: ["cod", "Cash on Delivery"] },
      isActive: true,
    })

    for (const pmCharge of codPaymentCharges) {
      const hasHandlingOrDelivery = (pmCharge.charges || []).some((c) =>
        /handling|delivery|shipping|cod/i.test(String(c?.name || "")),
      )
      if (hasHandlingOrDelivery) {
        pmCharge.isActive = false
        await pmCharge.save()
      }
    }

    settings.cityDeliveryConfigured = true
    await settings.save()
    console.log("✅ Configured city-based delivery charges (Lahore: Rs 250, Out of Lahore: Rs 350).")
  } catch (err) {
    console.error("⚠️ ensureCityDeliverySetup error:", err.message)
  }
}
