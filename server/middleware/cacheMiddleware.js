/**
 * Cache Middleware
 * 
 * Express middleware for automatic caching of GET requests.
 * Features:
 * - Automatic response caching
 * - Cache key generation from URL and query params
 * - Skip caching for authenticated/admin routes when needed
 * - Automatic cache invalidation on mutations
 * 
 * @module cacheMiddleware
 */

import cacheService, { cacheHelpers, CACHE_CONFIG } from '../services/cacheService.js'

/**
 * Create a unique cache key from request
 */
const createCacheKey = (req, prefix) => {
  const query = req.query ? JSON.stringify(req.query) : ''
  const params = req.params ? JSON.stringify(req.params) : ''
  const cleanUrl = req.originalUrl.replace(/[{}":\s]/g, '_')
  const cleanQuery = query.replace(/[{}":\s]/g, '_')
  const cleanParams = params.replace(/[{}":\s]/g, '_')
  return `${prefix}:${cleanUrl}:${cleanQuery}:${cleanParams}`
}

/**
 * Cache middleware for GET requests
 * 
 * @param {string} entityType - The entity type (products, categories, etc.)
 * @param {object} options - Additional options
 * @param {number} options.ttl - Custom TTL in seconds
 * @param {boolean} options.skipAuth - Skip caching for authenticated requests
 * @param {boolean} options.skipQuery - Skip certain query parameters in key
 */
export const cacheMiddleware = (entityType, options = {}) => {
  const { ttl, skipAuth = false, keyPrefix = '' } = options
  
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next()
    }
    
    // Skip caching for authenticated requests if specified
    if (skipAuth && req.user) {
      return next()
    }
    
    try {
      const helper = cacheHelpers[entityType]
      const cacheKey = keyPrefix 
        ? `${entityType}:${keyPrefix}:${createCacheKey(req, entityType)}`
        : createCacheKey(req, entityType)
      
      // Try to get from cache
      const cachedData = await cacheService.get(cacheKey)
      
      if (cachedData) {
        // Add cache header
        res.set('X-Cache', 'HIT')
        res.set('X-Cache-Key', cacheKey)
        return res.json(cachedData)
      }
      
      // Store original json method
      const originalJson = res.json.bind(res)
      
      // Override json method to cache response
      res.json = (data) => {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const cacheTtl = ttl || helper?.getTTL() || CACHE_CONFIG.DEFAULT_TTL
          cacheService.set(cacheKey, data, cacheTtl).catch((error) => {
            console.error('Cache set error:', error.message)
          })
          res.set('X-Cache', 'MISS')
          res.set('X-Cache-Key', cacheKey)
        }
        
        return originalJson(data)
      }
      
      next()
    } catch (error) {
      console.error('Cache middleware error:', error.message)
      next()
    }
  }
}

/**
 * Cache invalidation middleware for POST/PUT/DELETE requests
 * 
 * @param {string|string[]} entityTypes - Entity type(s) to invalidate
 * @param {object} options - Additional options
 * @param {string[]} options.alsoInvalidate - Additional entity types to invalidate
 */
export const invalidateCacheMiddleware = (entityTypes, options = {}) => {
  const { alsoInvalidate = [] } = options
  const types = Array.isArray(entityTypes) ? entityTypes : [entityTypes]
  const allTypes = [...types, ...alsoInvalidate]
  
  return async (req, res, next) => {
    // Only invalidate on mutations
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      return next()
    }
    
    // Store original json method
    const originalJson = res.json.bind(res)
    
    // Override json method to invalidate cache after successful response
    res.json = async (data) => {
      // Only invalidate on successful responses
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          for (const entityType of allTypes) {
            const helper = cacheHelpers[entityType]
            if (helper?.invalidate) {
              await helper.invalidate()
            } else {
              await cacheService.invalidateEntity(entityType)
            }
          }
          console.log(`📦 Cache: Invalidated cache for: ${allTypes.join(', ')}`)
        } catch (error) {
          console.error('Cache invalidation error:', error.message)
        }
      }
      
      return originalJson(data)
    }
    
    next()
  }
}

/**
 * Combined middleware for routes that need both caching and invalidation
 * 
 * @param {string} entityType - The entity type
 * @param {object} options - Options for both caching and invalidation
 */
export const cacheWithInvalidation = (entityType, options = {}) => {
  return (req, res, next) => {
    if (req.method === 'GET') {
      return cacheMiddleware(entityType, options)(req, res, next)
    } else {
      return invalidateCacheMiddleware(entityType, options)(req, res, next)
    }
  }
}

/**
 * Middleware to attach cache service to request
 */
export const attachCacheService = (req, res, next) => {
  req.cache = cacheService
  req.cacheHelpers = cacheHelpers
  next()
}

/**
 * Map a mutation URL prefix to only the cache entity buckets it can actually affect.
 * Returning [] leaves all public catalogue/homepage caches warm (e.g. logins, carts,
 * wishlists, referral quotes, POST /api/products/by-skus, newsletters, order status edits).
 */
const resolveInvalidationEntities = (requestPath = '') => {
  const pathOnly = String(requestPath || '').split('?')[0].toLowerCase()

  // Non-catalogue reads/sessions/customer actions: never clear storefront caches.
  const noCacheImpactPrefixes = [
    '/api/cache',
    '/api/buyer-protection/for-product',
    '/api/products/by-skus',
    '/api/products/by-ids',
    '/api/users',
    '/api/wishlist',
    '/api/payment',
    '/api/coupons/validate',
    '/api/loyalty/quote',
    '/api/referrals/quote',
    '/api/newsletter',
    '/api/notifications',
    '/api/request-callback',
    '/api/back-in-stock',
    '/api/bulk-purchase',
    '/api/whatsapp',
    '/api/unsubscribe',
    '/api/courier',
    '/api/indexnow',
    '/api/upload',
    '/api/email-',
    '/api/super-admin',
    '/api/admin/users',
  ]
  if (noCacheImpactPrefixes.some((prefix) => pathOnly.startsWith(prefix))) {
    return []
  }

  // Order status updates in admin only change dashboard counters; checkout creates orders and
  // decrements stock.
  if (pathOnly.startsWith('/api/admin/orders')) return ['adminStats']
  if (pathOnly.startsWith('/api/orders')) return ['adminStats', 'products', 'homeSections']

  if (pathOnly.startsWith('/api/products') || pathOnly.startsWith('/api/price-adjustment')) {
    return ['products', 'homeSections', 'adminStats']
  }
  if (pathOnly.startsWith('/api/categories')) {
    return ['categories', 'subCategories', 'homeSections', 'products']
  }
  if (pathOnly.startsWith('/api/subcategories')) {
    return ['subCategories', 'categories', 'homeSections', 'products']
  }
  if (pathOnly.startsWith('/api/brands')) {
    return ['brands', 'homeSections', 'products']
  }
  if (pathOnly.startsWith('/api/banners')) {
    return ['banners', 'homeSections']
  }
  if (
    pathOnly.startsWith('/api/banner-cards') ||
    pathOnly.startsWith('/api/home-sections') ||
    pathOnly.startsWith('/api/custom-slider-items')
  ) {
    return ['homeSections', 'bannerCards', 'customSliderItems', 'banners']
  }
  if (
    pathOnly.startsWith('/api/offer-pages') ||
    pathOnly.startsWith('/api/offer-products') ||
    pathOnly.startsWith('/api/offer-brands') ||
    pathOnly.startsWith('/api/offer-categories')
  ) {
    return ['offers', 'offerPages', 'offerProducts', 'offerBrands', 'offerCategories']
  }
  if (pathOnly.startsWith('/api/blogs') || pathOnly.startsWith('/api/blog-')) {
    return ['blogs', 'blogCategories', 'blogTopics', 'blogBrands']
  }
  if (pathOnly.startsWith('/api/redirects')) return ['redirects']
  if (pathOnly.startsWith('/api/admin/reviews') || pathOnly.startsWith('/api/reviews')) {
    return ['reviews', 'products', 'homeSections']
  }
  if (pathOnly.startsWith('/api/admin/arabic-conversion')) {
    return ['products', 'categories', 'subCategories', 'homeSections']
  }
  if (pathOnly.startsWith('/api/buyer-protection')) return ['buyerProtection', 'settings']
  if (pathOnly.startsWith('/api/colors')) return ['colors', 'settings']
  if (pathOnly.startsWith('/api/sizes')) return ['sizes', 'settings']
  if (pathOnly.startsWith('/api/units')) return ['units', 'settings']
  if (pathOnly.startsWith('/api/volumes')) return ['volumes', 'settings']
  if (pathOnly.startsWith('/api/warranty')) return ['warranties', 'settings']
  if (pathOnly.startsWith('/api/tax')) return ['taxes', 'settings']
  if (pathOnly.startsWith('/api/delivery-charges')) return ['deliveryCharges', 'settings']
  if (pathOnly.startsWith('/api/coupons')) return ['coupons', 'settings']
  if (
    pathOnly.startsWith('/api/settings') ||
    pathOnly.startsWith('/api/theme') ||
    pathOnly.startsWith('/api/payment-charges') ||
    pathOnly.startsWith('/api/countries') ||
    pathOnly.startsWith('/api/loyalty') ||
    pathOnly.startsWith('/api/referrals') ||
    pathOnly.startsWith('/api/product-system-options') ||
    pathOnly.startsWith('/api/seo-pages') ||
    pathOnly.startsWith('/api/static-page-translations') ||
    pathOnly.startsWith('/api/popup-settings') ||
    pathOnly.startsWith('/api/app-discounts')
  ) {
    return ['settings', 'homeSections']
  }
  if (pathOnly.startsWith('/api/admin')) {
    return ['adminStats', 'settings', 'homeSections']
  }

  return null
}

/**
 * Global auto-invalidation middleware.
 * Invalidates only the affected cache buckets after a successful mutation request.
 *
 * @param {object} options
 * @param {string[]} options.excludePaths - URL prefixes to skip
 */
export const autoInvalidateAllCacheOnMutation = (options = {}) => {
  const { excludePaths = ["/api/cache", "/api/buyer-protection/for-product"] } = options

  return (req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      return next()
    }

    const requestPath = req.originalUrl || ""
    const isExcluded = excludePaths.some((prefix) => requestPath.startsWith(prefix))
    if (isExcluded) {
      return next()
    }

    const targetEntities = resolveInvalidationEntities(requestPath)
    if (Array.isArray(targetEntities) && targetEntities.length === 0) {
      return next()
    }

    res.on("finish", () => {
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return
      }
      if (req.skipAutoCacheInvalidation === true) {
        return
      }

      // Invalidate asynchronously after response is sent.
      ;(async () => {
        try {
          if (Array.isArray(targetEntities) && targetEntities.length > 0) {
            await cacheService.invalidateMultiple(targetEntities)
          } else {
            const invalidatedCount = await cacheService.invalidatePattern("*")
            console.log(
              `Cache: Auto-invalidated ${invalidatedCount} key(s) after ${req.method} ${requestPath} (${res.statusCode})`,
            )
          }
        } catch (error) {
          console.error("Cache auto-invalidation error:", error.message)
        }
      })()
    })

    next()
  }
}

/**
 * Express middleware function to wrap existing route handlers with caching
 * 
 * @param {string} entityType - The entity type
 * @param {function} handler - The async route handler
 * @param {object} options - Cache options
 */
export const withCache = (entityType, handler, options = {}) => {
  const { ttl } = options
  
  return async (req, res, next) => {
    const helper = cacheHelpers[entityType]
    const cacheKey = createCacheKey(req, entityType)
    
    try {
      // Try to get from cache
      const cachedData = await cacheService.get(cacheKey)
      
      if (cachedData) {
        res.set('X-Cache', 'HIT')
        return res.json(cachedData)
      }
      
      // Store original json method
      const originalJson = res.json.bind(res)
      
      // Override json method to cache response
      res.json = (data) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const cacheTtl = ttl || helper?.getTTL() || CACHE_CONFIG.DEFAULT_TTL
          cacheService.set(cacheKey, data, cacheTtl).catch((error) => {
            console.error('Cache set error:', error.message)
          })
          res.set('X-Cache', 'MISS')
        }
        return originalJson(data)
      }
      
      // Call the original handler
      await handler(req, res, next)
    } catch (error) {
      next(error)
    }
  }
}

/**
 * Helper function to manually invalidate cache in route handlers
 */
export const invalidateCache = async (entityTypes) => {
  const types = Array.isArray(entityTypes) ? entityTypes : [entityTypes]
  
  for (const entityType of types) {
    const helper = cacheHelpers[entityType]
    if (helper?.invalidate) {
      await helper.invalidate()
    } else {
      await cacheService.invalidateEntity(entityType)
    }
  }
  
  console.log(`📦 Cache: Manually invalidated: ${types.join(', ')}`)
}

export default {
  cacheMiddleware,
  invalidateCacheMiddleware,
  cacheWithInvalidation,
  attachCacheService,
  autoInvalidateAllCacheOnMutation,
  withCache,
  invalidateCache,
}
