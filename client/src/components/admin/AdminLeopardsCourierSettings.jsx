import React, { useState, useEffect } from "react"
import axios from "axios"
import { Truck, Save, RefreshCw, Check, AlertCircle, Eye, EyeOff } from "lucide-react"
import config from "../../config/config"

const getToken = () =>
  localStorage.getItem("adminToken") ||
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  ""

export default function AdminLeopardsCourierSettings() {
  const [formData, setFormData] = useState({
    apiKey: "",
    apiPassword: "",
    isLive: true,
    originCityId: 789,
    originCityName: "Lahore",
    shipperName: "IRHA'S WARDROBE",
    shipperPhone: "03214980835",
    shipperEmail: "info@irhaas.com",
    shipperAddress: "26 Mughal Street, Bilal Road, Rasheed Pura, Cantt, Lahore",
    defaultWeightGrams: 1000,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    try {
      setLoading(true)
      const token = getToken()
      const res = await axios.get(`${config.API_URL}/api/courier/config`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (res.data?.config) {
        setFormData((prev) => ({
          ...prev,
          ...res.data.config,
        }))
      }
    } catch (err) {
      console.error("Failed to load courier config:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setTestResult(null)

    try {
      const token = getToken()
      const res = await axios.post(`${config.API_URL}/api/courier/config`, formData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      setMessage({ type: "success", text: res.data?.message || "Settings saved successfully!" })
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || err.message || "Failed to save settings",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const token = getToken()
      const res = await axios.get(`${config.API_URL}/api/courier/cities`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (res.data?.success) {
        setTestResult({
          success: true,
          text: `Connection verified! Successfully loaded ${res.data.count} cities from Leopards Courier.`,
        })
      }
    } catch (err) {
      setTestResult({
        success: false,
        text: err.response?.data?.message || err.message || "Failed to connect with Leopards API.",
      })
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 flex justify-center items-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-amber-600" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
            <Truck className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Leopards Courier Configuration</h2>
            <p className="text-sm text-gray-500">
              Manage your Leopards COD API credentials, warehouse origin, and automated dispatch.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={testing}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${testing ? "animate-spin" : ""}`} />
          {testing ? "Testing..." : "Test Connection"}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 mb-6 rounded-md text-sm flex items-center gap-2 ${
            message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {testResult && (
        <div
          className={`p-4 mb-6 rounded-md text-sm flex items-center gap-2 ${
            testResult.success ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {testResult.success ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
          {testResult.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Environment & Mode */}
        <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200 flex items-center justify-between">
          <div>
            <span className="font-semibold text-gray-900 text-sm block">Environment Mode</span>
            <span className="text-xs text-gray-500">
              {formData.isLive
                ? "Live Production API (merchantapi.leopardscourier.com)"
                : "Testing Sandbox API (merchantapistaging.leopardscourier.com)"}
            </span>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              name="isLive"
              checked={formData.isLive}
              onChange={handleChange}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
            <span className="ml-3 text-xs font-semibold text-gray-900">
              {formData.isLive ? "Live (Production)" : "Staging (Test)"}
            </span>
          </label>
        </div>

        {/* Credentials */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              API Key <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="apiKey"
              value={formData.apiKey}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 font-mono text-sm"
              placeholder="e.g. 487F7B22F6..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              API Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="apiPassword"
                value={formData.apiPassword}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 font-mono text-sm"
                placeholder="Enter API Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Shipper Details */}
        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700 mb-4">
            Shipper / Warehouse Origin Details (FBR Verified)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company / Shipper Name</label>
              <input
                type="text"
                name="shipperName"
                value={formData.shipperName}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shipper Phone</label>
              <input
                type="text"
                name="shipperPhone"
                value={formData.shipperPhone}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shipper Email</label>
              <input
                type="email"
                name="shipperEmail"
                value={formData.shipperEmail}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origin City ID</label>
              <input
                type="number"
                name="originCityId"
                value={formData.originCityId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
              <span className="text-xs text-gray-500">789 is Lahore</span>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origin City Name</label>
              <input
                type="text"
                name="originCityName"
                value={formData.originCityName}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Default Weight (Grams)</label>
              <input
                type="number"
                name="defaultWeightGrams"
                value={formData.defaultWeightGrams}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
              />
              <span className="text-xs text-gray-500">1000 = 1 KG</span>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse Pickup Address</label>
            <textarea
              name="shipperAddress"
              rows="2"
              value={formData.shipperAddress}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition font-medium text-sm shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Leopards Settings"}
          </button>
        </div>
      </form>
    </div>
  )
}
