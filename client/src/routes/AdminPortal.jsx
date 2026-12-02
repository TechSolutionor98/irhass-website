import { Suspense } from "react"
import { Navigate, Route, Routes } from "react-router-dom"
import { lazyWithRetry } from "../utils/lazyWithRetry"

import AdminRoute from "../components/AdminRoute"
import AdminHeader from "../components/admin/AdminHeader"
import AdminSidebar from "../components/admin/AdminSidebar"

const NotFound = lazyWithRetry(() => import("../pages/NotFound"))
const CreateOrder = lazyWithRetry(() => import("../pages/admin/CreateOrder"))
const ActivityLogs = lazyWithRetry(() => import("../pages/admin/ActivityLogs"))
const AddBannerCard = lazyWithRetry(() => import("../pages/admin/AddBannerCard"))
const AddBlog = lazyWithRetry(() => import("../pages/admin/AddBlog"))
const AddBlogBrand = lazyWithRetry(() => import("../pages/admin/AddBlogBrand"))
const AddBlogCategory = lazyWithRetry(() => import("../pages/admin/AddBlogCategory"))
const AddBlogTopic = lazyWithRetry(() => import("../pages/admin/AddBlogTopic"))
const AddBrand = lazyWithRetry(() => import("../pages/admin/AddBrand"))
const AddBulkProducts = lazyWithRetry(() => import("../pages/admin/AddBulkProducts"))
const AddCategory = lazyWithRetry(() => import("../pages/admin/AddCategory"))
const AddColor = lazyWithRetry(() => import("../pages/admin/AddColor"))
const AddDeliveryCharge = lazyWithRetry(() => import("../pages/admin/AddDeliveryCharge"))
const AddHomeSection = lazyWithRetry(() => import("../pages/admin/AddHomeSection"))
const AddOfferBrand = lazyWithRetry(() => import("../pages/admin/AddOfferBrand"))
const AddOfferCategory = lazyWithRetry(() => import("../pages/admin/AddOfferCategory"))
const AddOfferPage = lazyWithRetry(() => import("../pages/admin/AddOfferPage"))
const AddOfferProduct = lazyWithRetry(() => import("../pages/admin/AddOfferProduct"))
const AddProduct = lazyWithRetry(() => import("../pages/admin/AddProduct"))
const AddSize = lazyWithRetry(() => import("../pages/admin/AddSize"))
const AddSubCategory = lazyWithRetry(() => import("../pages/admin/AddSubCategory"))
const AddTax = lazyWithRetry(() => import("../pages/admin/AddTax"))
const AddUnit = lazyWithRetry(() => import("../pages/admin/AddUnit"))
const AddVolume = lazyWithRetry(() => import("../pages/admin/AddVolume"))
const AddWarranty = lazyWithRetry(() => import("../pages/admin/AddWarranty"))
const AdminBannerCards = lazyWithRetry(() => import("../pages/admin/AdminBannerCards"))
const AdminBanners = lazyWithRetry(() => import("../pages/admin/AdminBanners"))
const AdminBlogs = lazyWithRetry(() => import("../pages/admin/AdminBlogs"))
const AdminBrands = lazyWithRetry(() => import("../pages/admin/AdminBrands"))
const AdminBulkPurchase = lazyWithRetry(() => import("../pages/admin/AdminBulkPurchase"))
const AdminCategories = lazyWithRetry(() => import("../pages/admin/AdminCategories"))
const AdminCategorySlider = lazyWithRetry(() => import("../pages/admin/AdminCategorySlider"))
const AdminColors = lazyWithRetry(() => import("../pages/admin/AdminColors"))
const AdminDashboard = lazyWithRetry(() => import("../pages/admin/AdminDashboard"))
const AdminDeliveryCharges = lazyWithRetry(() => import("../pages/admin/AdminDeliveryCharges"))
const AdminEmailTemplates = lazyWithRetry(() => import("../pages/admin/AdminEmailTemplates"))
const EmailDesigns = lazyWithRetry(() => import("../pages/admin/EmailDesigns"))
const EmailBuilder = lazyWithRetry(() => import("../pages/admin/EmailBuilder"))
const BulkMails = lazyWithRetry(() => import("../pages/admin/BulkMails"))
const AdminManagement = lazyWithRetry(() => import("../pages/admin/AdminManagement"))
const AdminNewsletter = lazyWithRetry(() => import("../pages/admin/AdminNewsletter"))
const AdminProducts = lazyWithRetry(() => import("../pages/admin/AdminProducts"))
const Inventory = lazyWithRetry(() => import("../pages/admin/Inventory"))
const CreateLabels = lazyWithRetry(() => import("../pages/admin/CreateLabels"))
const AdminProductOptionManager = lazyWithRetry(() => import("../pages/admin/AdminProductOptionManager"))
const AdminRequestCallbacks = lazyWithRetry(() => import("../pages/admin/AdminRequestCallbacks"))
const AdminNotifyMe = lazyWithRetry(() => import("../pages/admin/AdminNotifyMe"))
const AdminReviews = lazyWithRetry(() => import("../pages/admin/AdminReviews"))
const AdminReviewsApproved = lazyWithRetry(() => import("../pages/admin/AdminReviewsApproved"))
const AdminReviewsPending = lazyWithRetry(() => import("../pages/admin/AdminReviewsPending"))
const AdminReviewsRejected = lazyWithRetry(() => import("../pages/admin/AdminReviewsRejected"))
const AdminPageSEOManager = lazyWithRetry(() => import("../pages/admin/AdminPageSEOManager"))
const AdminHomePageSEO = lazyWithRetry(() => import("../pages/admin/AdminHomePageSEO"))
const AdminSEOSettings = lazyWithRetry(() => import("../pages/admin/AdminSEOSettings"))
const AdminBingIndexer = lazyWithRetry(() => import("../pages/admin/AdminBingIndexer"))
const AdminArabicConversion = lazyWithRetry(() => import("../pages/admin/AdminArabicConversion"))
const AdminCountryManager = lazyWithRetry(() => import("../pages/admin/AdminCountryManager"))
const AdminSettings = lazyWithRetry(() => import("../pages/admin/AdminSettings"))
const AdminThemeSettings = lazyWithRetry(() => import("../pages/admin/AdminThemeSettings"))
const AdminSizes = lazyWithRetry(() => import("../pages/admin/AdminSizes"))
const AdminSubCategories = lazyWithRetry(() => import("../pages/admin/AdminSubCategories"))
const AdminSubCategories2 = lazyWithRetry(() => import("../pages/admin/AdminSubCategories2"))
const AdminSubCategories3 = lazyWithRetry(() => import("../pages/admin/AdminSubCategories3"))
const AdminSubCategories4 = lazyWithRetry(() => import("../pages/admin/AdminSubCategories4"))
const AdminTax = lazyWithRetry(() => import("../pages/admin/AdminTax"))
const AdminUnits = lazyWithRetry(() => import("../pages/admin/AdminUnits"))
const AdminUsers = lazyWithRetry(() => import("../pages/admin/AdminUsers"))
const AdminVolumes = lazyWithRetry(() => import("../pages/admin/AdminVolumes"))
const AdminWarranty = lazyWithRetry(() => import("../pages/admin/AdminWarranty"))
const AllCoupons = lazyWithRetry(() => import("../pages/admin/AllCoupons"))
const AppDiscountSettings = lazyWithRetry(() => import("../pages/admin/AppDiscountSettings"))
const AdminLoyaltySettings = lazyWithRetry(() => import("../pages/admin/AdminLoyaltySettings"))
const AdminLoyaltyTypes = lazyWithRetry(() => import("../pages/admin/AdminLoyaltyTypes"))
const AdminLoyaltyRules = lazyWithRetry(() => import("../pages/admin/AdminLoyaltyRules"))
const AdminLoyaltyCustomers = lazyWithRetry(() => import("../pages/admin/AdminLoyaltyCustomers"))
const AdminReferralSettings = lazyWithRetry(() => import("../pages/admin/AdminReferralSettings"))
const AdminReferralTypes = lazyWithRetry(() => import("../pages/admin/AdminReferralTypes"))
const AdminReferrals = lazyWithRetry(() => import("../pages/admin/AdminReferrals"))
const AdminPushNotifications = lazyWithRetry(() => import("../pages/admin/AdminPushNotifications"))
const AppDiscountForm = lazyWithRetry(() => import("../pages/admin/AppDiscountForm"))
const PopupSettings = lazyWithRetry(() => import("../pages/admin/PopupSettings"))
const PopupForm = lazyWithRetry(() => import("../pages/admin/PopupForm"))
const BlogBrands = lazyWithRetry(() => import("../pages/admin/BlogBrands"))
const BlogCategories = lazyWithRetry(() => import("../pages/admin/BlogCategories"))
const BlogDashboard = lazyWithRetry(() => import("../pages/admin/BlogDashboard"))
const BlogRating = lazyWithRetry(() => import("../pages/admin/BlogRating"))
const BlogTopics = lazyWithRetry(() => import("../pages/admin/BlogTopics"))
const BuyerProtectionAdmin = lazyWithRetry(() => import("../pages/admin/BuyerProtectionAdmin"))
const CriticalOrders = lazyWithRetry(() => import("../pages/admin/CriticalOrders"))
const EditBlog = lazyWithRetry(() => import("../pages/admin/EditBlog"))
const EditBlogBrand = lazyWithRetry(() => import("../pages/admin/EditBlogBrand"))
const EditBlogCategory = lazyWithRetry(() => import("../pages/admin/EditBlogCategory"))
const EditBlogTopic = lazyWithRetry(() => import("../pages/admin/EditBlogTopic"))
const EditCategory = lazyWithRetry(() => import("../pages/admin/EditCategory"))
const EditSubCategory = lazyWithRetry(() => import("../pages/admin/EditSubCategory"))
const ManageBlogComments = lazyWithRetry(() => import("../pages/admin/ManageBlogComments"))
const OfferPages = lazyWithRetry(() => import("../pages/admin/OfferPages"))
const OnlineOrders = lazyWithRetry(() => import("../pages/admin/OnlineOrders"))
const PriceAdjustment = lazyWithRetry(() => import("../pages/admin/PriceAdjustment"))
const PriceAdjustmentReports = lazyWithRetry(() => import("../pages/admin/PriceAdjustmentReports"))
const RecentQuotation = lazyWithRetry(() => import("../pages/admin/RecentQuotation"))
const Orders = lazyWithRetry(() => import("../pages/admin/Orders"))
const WholesaleOrders = lazyWithRetry(() => import("../pages/admin/WholesaleOrders"))
const Rejected = lazyWithRetry(() => import("../pages/admin/Rejected"))
const ResetCache = lazyWithRetry(() => import("../pages/admin/ResetCache"))
const AdminWhatsApp = lazyWithRetry(() => import("../pages/admin/AdminWhatsApp"))
const TrashCategories = lazyWithRetry(() => import("../pages/admin/TrashCategories"))
const TrashSubCategories = lazyWithRetry(() => import("../pages/admin/TrashSubCategories"))
const DeliveryHandlingFee = lazyWithRetry(() => import("../pages/admin/DeliveryHandlingFee"))
const ProductPaymentMethods = lazyWithRetry(() => import("../pages/admin/ProductPaymentMethods"))
const CountryPaymentMethods = lazyWithRetry(() => import("../pages/admin/CountryPaymentMethods"))

const AdminPortal = () => {
  return (
    <AdminRoute>
      <div className="min-h-screen bg-white" style={{ zoom: 0.75 }}>
        <AdminSidebar />
        <AdminHeader />
        <div className=" ">
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-200 border-t-stone-800" />
              </div>
            }
          >
            <Routes>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="create-labels" element={<CreateLabels />} />
            <Route path="products/add" element={<AddProduct />} />
            <Route path="products/bulk-add" element={<AddBulkProducts />} />
            <Route path="product-pm" element={<ProductPaymentMethods />} />
            <Route path="country-pm" element={<CountryPaymentMethods />} />
            {/* One tabbed page replaced the ten per-status pages. The old paths
                redirect to it with their tab preselected, so sidebar links,
                bookmarks and anything deep-linking an order keep working. */}
            <Route path="orders" element={<Orders />} />
            <Route path="orders/wholesale" element={<WholesaleOrders />} />
            <Route path="orders/new" element={<Navigate to="/admin/orders?status=New" replace />} />
            <Route path="orders/confirmed" element={<Navigate to="/admin/orders?status=Confirmed" replace />} />
            <Route path="orders/processing" element={<Navigate to="/admin/orders?status=Processing" replace />} />
            <Route
              path="orders/ready-for-shipment"
              element={<Navigate to="/admin/orders?status=Ready%20for%20Shipment" replace />}
            />
            <Route path="orders/on-the-way" element={<Navigate to="/admin/orders?status=On%20the%20Way" replace />} />
            <Route path="orders/delivered" element={<Navigate to="/admin/orders?status=Delivered" replace />} />
            <Route path="orders/on-hold" element={<Navigate to="/admin/orders?status=On%20Hold" replace />} />
            <Route path="orders/cancelled" element={<Navigate to="/admin/orders?status=Cancelled" replace />} />
            <Route path="orders/deleted" element={<Navigate to="/admin/orders?status=Deleted" replace />} />
            <Route path="orders/received" element={<Navigate to="/admin/orders?status=New" replace />} />
            <Route path="orders/in-progress" element={<Navigate to="/admin/orders?status=Processing" replace />} />
            <Route path="orders/rejected" element={<Rejected />} />
            <Route path="orders/online" element={<OnlineOrders />} />

            <Route path="reviews" element={<AdminReviews />} />
            <Route path="reviews/pending" element={<AdminReviewsPending />} />
            <Route path="reviews/approved" element={<AdminReviewsApproved />} />
            <Route path="reviews/rejected" element={<AdminReviewsRejected />} />

            <Route path="users" element={<AdminUsers />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="categories/add" element={<AddCategory />} />
            <Route path="categories/edit/:id" element={<EditCategory />} />
            <Route path="categories/trash" element={<TrashCategories />} />
            <Route path="categories/slider" element={<AdminCategorySlider />} />
            <Route path="subcategories" element={<AdminSubCategories />} />
            <Route path="subcategories/add" element={<AddSubCategory />} />
            <Route path="subcategories/edit/:id" element={<EditSubCategory />} />
            <Route path="subcategories/trash" element={<TrashSubCategories />} />
            <Route path="subcategories-2" element={<AdminSubCategories2 />} />
            <Route path="subcategories-2/add" element={<AddSubCategory />} />
            <Route path="subcategories-2/edit/:id" element={<EditSubCategory />} />
            <Route path="subcategories-3" element={<AdminSubCategories3 />} />
            <Route path="subcategories-3/add" element={<AddSubCategory />} />
            <Route path="subcategories-3/edit/:id" element={<EditSubCategory />} />
            <Route path="subcategories-4" element={<AdminSubCategories4 />} />
            <Route path="subcategories-4/add" element={<AddSubCategory />} />
            <Route path="subcategories-4/edit/:id" element={<EditSubCategory />} />
            <Route path="brands" element={<AdminBrands />} />
            <Route path="brands/add" element={<AddBrand />} />
            <Route path="edit-brand/:id" element={<AddBrand />} />
            <Route
              path="series"
              element={<AdminProductOptionManager routeType="series" title="Series" singularTitle="Series" />}
            />
            <Route
              path="series/add"
              element={
                <AdminProductOptionManager
                  routeType="series"
                  title="Series"
                  singularTitle="Series"
                  openFormOnLoad
                />
              }
            />
            <Route path="models" element={<AdminProductOptionManager routeType="model" title="Model" singularTitle="Model" />} />
            <Route
              path="models/add"
              element={<AdminProductOptionManager routeType="model" title="Model" singularTitle="Model" openFormOnLoad />}
            />
            <Route path="makes" element={<AdminProductOptionManager routeType="make" title="Make" singularTitle="Make" />} />
            <Route
              path="makes/add"
              element={<AdminProductOptionManager routeType="make" title="Make" singularTitle="Make" openFormOnLoad />}
            />
            <Route
              path="manufacturers"
              element={<AdminProductOptionManager routeType="manufacturer" title="Manufacturer" singularTitle="Manufacturer" />}
            />
            <Route
              path="manufacturers/add"
              element={
                <AdminProductOptionManager
                  routeType="manufacturer"
                  title="Manufacturer"
                  singularTitle="Manufacturer"
                  openFormOnLoad
                />
              }
            />
            <Route
              path="sold-by"
              element={<AdminProductOptionManager routeType="sold-by" title="Sold By" singularTitle="Sold By" />}
            />
            <Route
              path="sold-by/add"
              element={
                <AdminProductOptionManager
                  routeType="sold-by"
                  title="Sold By"
                  singularTitle="Sold By"
                  openFormOnLoad
                />
              }
            />
            <Route path="colors" element={<AdminColors />} />
            <Route path="colors/add" element={<AddColor />} />
            <Route path="sizes" element={<AdminSizes />} />
            <Route path="sizes/add" element={<AddSize />} />
            <Route path="units" element={<AdminUnits />} />
            <Route path="units/add" element={<AddUnit />} />
            <Route path="volumes" element={<AdminVolumes />} />
            <Route path="volumes/add" element={<AddVolume />} />
            <Route path="warranty" element={<AdminWarranty />} />
            <Route path="warranty/add" element={<AddWarranty />} />
            <Route path="delivery-handling-fee" element={<DeliveryHandlingFee />} />
            <Route path="tax" element={<AdminTax />} />
            <Route path="tax/add" element={<AddTax />} />
            <Route path="coupons" element={<AllCoupons />} />
            <Route path="coupons/all" element={<AllCoupons />} />
            <Route path="app-discount-settings" element={<AppDiscountSettings />} />
            <Route path="loyalty" element={<AdminLoyaltySettings />} />
            <Route path="loyalty/settings" element={<AdminLoyaltySettings />} />
            <Route path="loyalty/types" element={<AdminLoyaltyTypes />} />
            <Route path="loyalty/rules" element={<AdminLoyaltyRules />} />
            <Route path="loyalty/customers" element={<AdminLoyaltyCustomers />} />
            <Route path="referrals" element={<AdminReferrals />} />
            <Route path="referrals/settings" element={<AdminReferralSettings />} />
            <Route path="push-notifications" element={<AdminPushNotifications />} />
            <Route path="referrals/types" element={<AdminReferralTypes />} />
            <Route path="referrals/list" element={<AdminReferrals />} />
            <Route path="app-discount-settings/add" element={<AppDiscountForm />} />
            <Route path="app-discount-settings/edit/:id" element={<AppDiscountForm />} />
            <Route path="app-discount-settings/popup-settings" element={<PopupSettings />} />
            <Route path="app-discount-settings/popup-settings/add" element={<PopupForm />} />
            <Route path="app-discount-settings/popup-settings/edit/:id" element={<PopupForm />} />
            <Route path="banners" element={<AdminBanners />} />
            <Route path="banner-cards" element={<AdminBannerCards />} />
            <Route path="banner-cards/add" element={<AddBannerCard />} />
            <Route path="banner-cards/edit/:id" element={<AddBannerCard />} />
            <Route path="home-sections" element={<AdminBannerCards />} />
            <Route path="home-sections/add" element={<AddHomeSection />} />
            <Route path="home-sections/edit/:id" element={<AddHomeSection />} />
            <Route path="offer-pages" element={<OfferPages />} />
            <Route path="offer-pages/add" element={<AddOfferPage />} />
            <Route path="offer-pages/edit/:id" element={<AddOfferPage />} />
            <Route path="offer-products/add" element={<AddOfferProduct />} />
            <Route path="offer-products/edit/:id" element={<AddOfferProduct />} />
            <Route path="offer-brands/add" element={<AddOfferBrand />} />
            <Route path="offer-brands/edit/:id" element={<AddOfferBrand />} />
            <Route path="offer-categories/add" element={<AddOfferCategory />} />
            <Route path="offer-categories/edit/:id" element={<AddOfferCategory />} />
            <Route path="delivery-charges" element={<AdminDeliveryCharges />} />
            <Route path="delivery-charges/add" element={<AddDeliveryCharge />} />
            <Route path="delivery-charges/edit/:id" element={<AddDeliveryCharge />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="appearance" element={<AdminThemeSettings />} />

            <Route path="blog-dashboard" element={<BlogDashboard />} />
            <Route path="blogs" element={<AdminBlogs />} />
            <Route path="blogs/add" element={<AddBlog />} />
            <Route path="blogs/edit/:id" element={<EditBlog />} />
            <Route path="blog-categories" element={<BlogCategories />} />
            <Route path="blog-categories/add" element={<AddBlogCategory />} />
            <Route path="blog-categories/edit/:id" element={<EditBlogCategory />} />
            <Route path="blog-topics" element={<BlogTopics />} />
            <Route path="blog-topics/add" element={<AddBlogTopic />} />
            <Route path="blog-topics/edit/:id" element={<EditBlogTopic />} />
            <Route path="blog-brands" element={<BlogBrands />} />
            <Route path="blog-brands/add" element={<AddBlogBrand />} />
            <Route path="blog-brands/edit/:id" element={<EditBlogBrand />} />
            <Route path="blog-comments" element={<ManageBlogComments />} />
            <Route path="blog-rating" element={<BlogRating />} />

            <Route path="request-callbacks" element={<AdminRequestCallbacks />} />
            <Route path="notify-me" element={<AdminNotifyMe />} />
            <Route path="bulk-purchase" element={<AdminBulkPurchase />} />
            <Route path="buyer-protection" element={<BuyerProtectionAdmin />} />
            {/* The builder. The older raw-HTML screen stays at
                email-templates/transactional for the order and verification mails. */}
            <Route path="email-templates" element={<EmailDesigns />} />
            <Route path="email-templates/builder/:id" element={<EmailBuilder />} />
            <Route path="email-templates/transactional" element={<AdminEmailTemplates />} />
            <Route path="bulk-mails" element={<BulkMails />} />
            <Route path="newsletter-subscribers" element={<AdminNewsletter />} />
            <Route path="whatsapp" element={<AdminWhatsApp />} />
            <Route path="reset-cache" element={<ResetCache />} />
            <Route path="arabic-conversion" element={<AdminArabicConversion />} />
            <Route path="countries" element={<AdminCountryManager />} />

            <Route path="seo-settings/pages" element={<AdminPageSEOManager />} />
            <Route path="seo-settings/home" element={<AdminHomePageSEO />} />
            <Route path="seo-settings/redirects" element={<AdminSEOSettings />} />
            <Route path="seo-settings/bing-indexnow" element={<AdminBingIndexer />} />

            <Route path="stock-adjustment/price-adjustment" element={<PriceAdjustment />} />
            <Route path="stock-adjustment/reports" element={<PriceAdjustmentReports />} />

            <Route path="orders/critical" element={<CriticalOrders />} />

            <Route path="orders/create" element={<CreateOrder />} />
            <Route path="orders/quotations" element={<RecentQuotation />} />

            <Route path="admin-management" element={<AdminManagement />} />
            <Route path="activity-logs" element={<ActivityLogs />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </div>
      </div>
    </AdminRoute>
  )
}

export default AdminPortal
