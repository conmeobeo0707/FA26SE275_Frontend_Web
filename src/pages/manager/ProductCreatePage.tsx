import { useEffect, useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus } from "lucide-react"
import { ROUTES } from "@/config/routes"
import { PRODUCT_STATUS_LABEL } from "@/lib/productStatus"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate, formatNumber, formatVND } from "@/lib/format"
import { mediaService } from "@/services/mediaService"
import { productApiService } from "@/services/productApiService"
import { productCategoryService } from "@/services/productCategoryService"
import { ApiProductStatus } from "@/types"
import type { ApiProduct, ApiProductCategory, ComboItemRequest, ProductUpsertRequest } from "@/types"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/common/PageHeader"
import { Banner } from "@/components/common/Banner"
import { Card, CardContent } from "@/components/ui/card"
import { FileUploadCard, type UploadedFile } from "@/components/ui/file-upload-card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { ProductUnitPriceHistoryDialog } from "@/components/products/ProductUnitPriceHistoryDialog"
import { Skeleton } from "@/components/ui/skeleton"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"

interface ProductUnitDraft {
  unitId?: string
  status?: ApiProductStatus
  unitName: string
  conversionFactor: string
  base: boolean
  sellingPrice: string
  priceEdited?: boolean
  sale: boolean
  weightGram: string
}

interface ComboComponentDraft {
  productId: string
  quantity: string
}

interface WholesaleDiscountTierDraft {
  id: number
  minBaseQuantity: string
  discountPercent: string
}

function validateWholesaleTiers(tiers: WholesaleDiscountTierDraft[]) {
  const thresholds = new Set<number>()
  return tiers.map((tier) => {
    const quantity = Number(tier.minBaseQuantity)
    const percent = Number(tier.discountPercent)
    let quantityError = ""
    if (!Number.isFinite(quantity) || quantity < 0.01 || quantity > 99999999.99 || Number(quantity.toFixed(2)) !== quantity) {
      quantityError = "Nhập số từ 0,01 đến 99.999.999,99, tối đa 2 chữ số thập phân."
    } else if (thresholds.has(quantity)) {
      quantityError = "Ngưỡng này đã có ở bậc khác."
    }
    thresholds.add(quantity)
    const percentError = !Number.isFinite(percent) || percent < 0.01 || percent > 99.99 || Number(percent.toFixed(2)) !== percent
      ? "Nhập mức giảm từ 0,01% đến 99,99%, tối đa 2 chữ số thập phân."
      : ""
    return { quantityError, percentError }
  })
}

interface ProductFormState {
  name: string
  sku: string
  categoryId: string
  brand: string
  discountPercent: string
  wholesaleDiscountTiers: WholesaleDiscountTierDraft[]
  expiryDiscountEnabled: boolean
  expiryDiscountDays: string
  expiryDiscountPercent: string
  storageGuide: string
  minStock: string
  maxStock: string
  combo: boolean
  comboComponents: ComboComponentDraft[]
  units: ProductUnitDraft[]
  description: string
  imgUrl: string
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  sku: "",
  categoryId: "",
  brand: "",
  discountPercent: "0",
  wholesaleDiscountTiers: [],
  expiryDiscountEnabled: false,
  expiryDiscountDays: "7",
  expiryDiscountPercent: "",
  storageGuide: "",
  minStock: "0",
  maxStock: "",
  combo: false,
  comboComponents: [],
  units: [{ unitName: "kg", conversionFactor: "1", base: true, sellingPrice: "", sale: true, weightGram: "" }],
  description: "",
  imgUrl: "",
}

export default function ProductCreatePage() {
  const { productId } = useParams<{ productId: string }>()
  return <ProductForm key={productId ?? "create"} productId={productId} />
}

function ProductForm({ productId }: { productId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isEditMode = Boolean(productId)
  const [imageUpload, setImageUpload] = useState<UploadedFile | null>(null)
  const [categories, setCategories] = useState<ApiProductCategory[]>([])
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [isLoadingProduct, setIsLoadingProduct] = useState(Boolean(productId))
  const [draft, setForm] = useState<ProductFormState>(EMPTY_FORM)
  const [loadedProduct, setLoadedProduct] = useState<ApiProduct | null>(null)
  const [productLoadError, setProductLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showWholesaleErrors, setShowWholesaleErrors] = useState(false)
  const [priceHistoryUnit, setPriceHistoryUnit] = useState<{ unitId: string; unitName: string } | null>(null)

  useEffect(() => {
    let isMounted = true
    productCategoryService.list()
      .then((categoryList) => {
        if (!isMounted) return
        setCategories(categoryList)
        if (!isEditMode) {
          setForm((currentForm) => ({
            ...currentForm,
            categoryId: currentForm.categoryId || categoryList[0]?.productCategoryId || "",
          }))
        }
      })
      .catch(() => {
        if (isMounted) setError("Không thể tải danh mục sản phẩm. Vui lòng thử lại.")
      })
      .finally(() => {
        if (isMounted) setIsLoadingCategories(false)
      })
    return () => { isMounted = false }
  }, [isEditMode])

  useEffect(() => {
    if (!productId) return
    let isMounted = true
    setIsLoadingProduct(true)
    setProductLoadError(null)
    productApiService.get(productId)
      .then(async (product) => {
        const comboItems = product.combo ? await productApiService.getComboItems(productId) : []
        if (!isMounted) return
        setLoadedProduct(product)
        setForm({
          name: product.name,
          sku: product.sku,
          categoryId: product.categoryId ?? "",
          brand: product.brand ?? "",
          discountPercent: String(product.discountPercent ?? 0),
          wholesaleDiscountTiers: (product.wholesaleDiscountTiers ?? []).map((tier, id) => ({
            id,
            minBaseQuantity: String(tier.minBaseQuantity),
            discountPercent: String(tier.discountPercent),
          })),
          expiryDiscountEnabled: product.expiryDiscount?.enabled ?? false,
          expiryDiscountDays: String(product.expiryDiscount?.withinDays ?? 7),
          expiryDiscountPercent: String(product.expiryDiscount?.percent ?? ""),
          storageGuide: product.storageGuide ?? "",
          minStock: String(product.minStock ?? 0),
          maxStock: product.maxStock == null ? "" : String(product.maxStock),
          combo: product.combo,
          comboComponents: comboItems.map((item) => ({ productId: item.productId, quantity: String(item.quantity) })),
          units: product.units.filter((unit) => unit.status === ApiProductStatus.Active).map((unit) => ({
            unitId: unit.unitId,
            status: unit.status,
            unitName: unit.unitName,
            conversionFactor: String(unit.conversionFactor),
            base: unit.base,
            sellingPrice: String(unit.sellingPrice),
            priceEdited: true,
            sale: unit.sale ?? true,
            weightGram: unit.weightGram == null ? "" : String(unit.weightGram),
          })),
          description: product.description ?? "",
          imgUrl: product.imgUrl ?? "",
        })
      })
      .catch((error) => {
        if (isMounted) setProductLoadError(getApiErrorMessage(error, "Không thể tải thông tin sản phẩm. Vui lòng thử lại."))
      })
      .finally(() => {
        if (isMounted) setIsLoadingProduct(false)
      })
    return () => { isMounted = false }
  }, [productId])

  const comboProducts = useQuery({
    queryKey: ["manager-products", "combo-options"],
    queryFn: () => productApiService.listAll({ sort: "name,asc" }),
    enabled: draft.combo,
  })
  const availableProducts = (comboProducts.data ?? []).filter((product) => product.productId !== productId && (
    product.status !== ApiProductStatus.Discontinue || draft.comboComponents.some((component) => component.productId === product.productId)
  ))

  const productMap = new Map((comboProducts.data ?? []).map((product) => [product.productId, product]))
  const selectedComponents = draft.comboComponents.map((component) => component.productId).filter(Boolean)
  const nestedWeights = useQuery({
    queryKey: ["combo-component-weights", selectedComponents, comboProducts.dataUpdatedAt],
    enabled: draft.combo && comboProducts.isSuccess && selectedComponents.length > 0,
    queryFn: async () => {
      const cache = new Map<string, number>()
      async function weight(id: string, path: Set<string>): Promise<number> {
        if (path.has(id)) throw new Error("Thành phần combo có vòng lặp.")
        const cached = cache.get(id)
        if (cached !== undefined) return cached
        const product = productMap.get(id) ?? await productApiService.get(id)
        let grams: number
        if (product.combo) {
          const parts = await productApiService.getComboItems(id)
          if (!parts.length) throw new Error("Combo thành phần chưa có sản phẩm.")
          const nextPath = new Set(path).add(id)
          const values = await Promise.all(parts.map(async (part) => part.quantity * await weight(part.productId, nextPath)))
          grams = Math.round(values.reduce((total, value) => total + value, 0))
        } else {
          grams = product.units.find((unit) => unit.base && unit.status === "ACTIVE")?.weightGram ?? 0
        }
        if (grams <= 0) throw new Error("Thành phần chưa có khối lượng đơn vị cơ sở hợp lệ.")
        cache.set(id, grams)
        return grams
      }
      await Promise.all(selectedComponents.map((id) => weight(id, new Set())))
      return cache
    },
  })
  const isLoadingProducts = comboProducts.isLoading || (draft.combo && selectedComponents.length > 0 && nestedWeights.isPending)
  let componentWeight = 0
  let componentPrice = 0
  let hasWeights = draft.comboComponents.length > 0
  let hasPrices = hasWeights
  for (const component of draft.comboComponents) {
    const base = productMap.get(component.productId)?.units.find((unit) => unit.base && unit.status === "ACTIVE")
    const quantity = Number(component.quantity)
    if (!nestedWeights.data?.get(component.productId) || !Number.isFinite(quantity) || quantity <= 0) hasWeights = false
    if (!base || !Number.isFinite(quantity) || quantity <= 0) hasPrices = false
    componentWeight += (nestedWeights.data?.get(component.productId) ?? 0) * quantity
    componentPrice += (base?.sellingPrice ?? 0) * quantity
  }
  const baseDraft = draft.units.find((unit) => unit.base)
  const basePrice = baseDraft?.priceEdited ? Number(baseDraft.sellingPrice) : (hasPrices ? componentPrice : Number(baseDraft?.sellingPrice || 0))
  const form: ProductFormState = draft.combo ? {
    ...draft,
    units: draft.units.map((unit) => ({
      ...unit,
      weightGram: hasWeights ? String(Math.round(Math.round(componentWeight) * Number(unit.conversionFactor))) : "",
      sellingPrice: unit.priceEdited ? unit.sellingPrice
        : hasPrices || baseDraft?.priceEdited ? String(Math.round((unit.base ? basePrice : basePrice * Number(unit.conversionFactor)) * 100) / 100)
        : unit.sellingPrice,
    })),
  } : draft
  const wholesaleErrors = validateWholesaleTiers(form.wholesaleDiscountTiers)

  function updateWholesaleTier(id: number, patch: Partial<Omit<WholesaleDiscountTierDraft, "id">>) {
    setForm((current) => ({
      ...current,
      wholesaleDiscountTiers: current.wholesaleDiscountTiers.map((tier) => tier.id === id ? { ...tier, ...patch } : tier),
    }))
  }

  async function handleImageFilesChange(selectedFiles: File[]) {
    const file = selectedFiles[0]
    if (!file || isUploadingImage || isSaving) return
    const uploadId = `${file.name}-${Date.now()}`
    setIsUploadingImage(true)
    setError(null)
    setImageUpload({ id: uploadId, file, progress: 0, status: "uploading" })
    try {
      const media = await mediaService.uploadImage(file, (percent) => {
        setImageUpload((current) => (current?.id === uploadId ? { ...current, progress: percent } : current))
      })
      setImageUpload((current) => (current?.id === uploadId ? { ...current, status: "completed", progress: 100 } : current))
      setForm((currentForm) => ({ ...currentForm, imgUrl: media.url }))
    } catch (error) {
      setImageUpload((current) => (current?.id === uploadId ? { ...current, status: "error", errorMessage: "Tải ảnh lên thất bại" } : current))
      setError(getApiErrorMessage(error, "Không thể tải ảnh lên. Vui lòng thử lại."))
    } finally {
      setIsUploadingImage(false)
    }
  }

  function handleImageRemove() {
    setImageUpload(null)
    setForm((currentForm) => ({ ...currentForm, imgUrl: "" }))
  }

  function buildComboItems(): ComboItemRequest[] {
    return form.comboComponents.map((component) => ({
      productId: component.productId,
      quantity: Number(component.quantity),
    }))
  }

  function validateForm(): string | null {
    if (!form.name.trim() || !form.sku.trim()) return "Tên sản phẩm và SKU là bắt buộc."
    if (!form.categoryId) return "Vui lòng chọn danh mục sản phẩm."
    if (!Number.isFinite(Number(form.discountPercent)) || Number(form.discountPercent) < 0 || Number(form.discountPercent) > 100) {
      return "Phần trăm giảm giá phải nằm trong khoảng từ 0 đến 100."
    }
    if (wholesaleErrors.some(({ quantityError, percentError }) => quantityError || percentError)) {
      return "Vui lòng kiểm tra các bậc giảm giá đặt sỉ."
    }
    if (!form.combo && form.expiryDiscountEnabled) {
      const days = Number(form.expiryDiscountDays)
      const percent = Number(form.expiryDiscountPercent)
      if (!form.expiryDiscountDays.trim() || !Number.isInteger(days) || days < 0 || days > 3650) {
        return "Số ngày còn lại phải là số nguyên từ 0 đến 3650."
      }
      if (!Number.isFinite(percent) || percent <= 0 || percent > 99.99) {
        return "Mức giảm giá cận hạn phải lớn hơn 0% và tối đa 99,99%."
      }
    }
    if (form.minStock && (!Number.isFinite(Number(form.minStock)) || Number(form.minStock) < 0 || Number(form.minStock) > 99999999.99)) {
      return "Tồn tối thiểu phải là số không âm."
    }
    if (form.maxStock && (!Number.isFinite(Number(form.maxStock)) || Number(form.maxStock) < 0 || Number(form.maxStock) > 99999999.99)) {
      return "Tồn tối đa phải là số không âm."
    }
    if (form.minStock && form.maxStock && Number(form.maxStock) < Number(form.minStock)) {
      return "Tồn tối đa không được nhỏ hơn tồn tối thiểu."
    }
    if (form.units.length === 0 || form.units.filter((unit) => unit.base).length !== 1) {
      return "Cần có ít nhất một đơn vị và đúng một đơn vị cơ sở."
    }
    if (form.units.some((unit) => !unit.unitName.trim() || !Number.isFinite(Number(unit.conversionFactor)) || Number(unit.conversionFactor) <= 0 || Number(unit.conversionFactor) > 99999999.99 ||
      !Number.isFinite(Number(unit.sellingPrice)) || Number(unit.sellingPrice) < 0 || Number(unit.sellingPrice) > 9999999999999.99 ||
      (unit.sale && (!Number.isInteger(Number(unit.weightGram)) || Number(unit.weightGram) < 1 || Number(unit.weightGram) > 1_000_000)))) {
      return "Kiểm tra tên đơn vị, hệ số quy đổi, giá bán và khối lượng (gram) của các đơn vị đang bán."
    }
    const normalizedUnitNames = form.units.map((unit) => unit.unitName.trim().toLocaleLowerCase())
    if (new Set(normalizedUnitNames).size !== normalizedUnitNames.length) return "Tên các đơn vị trong cùng sản phẩm không được trùng nhau."
    if (form.combo) {
      if (form.comboComponents.length === 0 || form.comboComponents.some((component) => !component.productId ||
        !Number.isFinite(Number(component.quantity)) || Number(component.quantity) <= 0 || Number(component.quantity) > 99999999.99)) {
        return "Combo cần ít nhất một sản phẩm thành phần với số lượng lớn hơn 0."
      }
      const selectedProductIds = form.comboComponents.map((component) => component.productId)
      if (new Set(selectedProductIds).size !== selectedProductIds.length) {
        return "Mỗi sản phẩm chỉ được chọn một lần trong cùng combo."
      }
    }
    return null
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving || isUploadingImage) return
    setError(null)
    setShowWholesaleErrors(true)

    const validationMessage = validateForm()
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    setIsSaving(true)
    try {
      const payload: ProductUpsertRequest = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        categoryId: form.categoryId,
        imgUrl: form.imgUrl || undefined,
        discountPercent: form.discountPercent === "" ? undefined : Number(form.discountPercent),
        wholesaleDiscountTiers: form.wholesaleDiscountTiers.map((tier) => ({
          minBaseQuantity: Number(tier.minBaseQuantity),
          discountPercent: Number(tier.discountPercent),
        })),
        expiryDiscount: !form.combo && form.expiryDiscountEnabled
          ? { enabled: true, withinDays: Number(form.expiryDiscountDays), percent: Number(form.expiryDiscountPercent) }
          : { enabled: false },
        storageGuide: form.storageGuide.trim() || undefined,
        minStock: form.minStock === "" ? undefined : Number(form.minStock),
        maxStock: form.maxStock === "" ? undefined : Number(form.maxStock),
        brand: form.brand.trim() || undefined,
        combo: form.combo,
        comboItems: form.combo ? buildComboItems() : undefined,
        units: form.units.map((unit) => ({
          unitId: unit.unitId,
          status: unit.status,
          unitName: unit.unitName.trim(),
          conversionFactor: Number(unit.conversionFactor),
          base: unit.base,
          sale: unit.sale,
          sellingPrice: Number(unit.sellingPrice),
          weightGram: unit.sale ? Number(unit.weightGram) : undefined,
        })),
      }

      if (productId) await productApiService.update(productId, payload)
      else await productApiService.create(payload)
      void queryClient.invalidateQueries({ queryKey: ["manager-products"] })
      navigate(ROUTES.MANAGER.products, { replace: true })
    } catch (error) {
      setError(getApiErrorMessage(error,
        isEditMode ? "Không thể cập nhật sản phẩm. Vui lòng thử lại." : "Không thể tạo sản phẩm. Vui lòng thử lại.",
      ))
    } finally {
      setIsSaving(false)
    }
  }

  if (productLoadError) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-4">
        <PageHeader title="Cập nhật sản phẩm" />
        <p role="alert" className="text-sm text-destructive">{productLoadError}</p>
        <Button variant="outline" asChild>
          <Link to={ROUTES.MANAGER.products}><ArrowLeft className="mr-2 size-4" />Quay lại danh sách</Link>
        </Button>
      </div>
    )
  }

  if (isLoadingProduct) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 py-6" aria-busy="true" aria-label="Đang tải thông tin sản phẩm">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <LinesSkeleton lines={4} className="h-10 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title={isEditMode ? "Cập nhật sản phẩm" : "Tạo sản phẩm"}
        description={isEditMode ? "Chỉnh sửa thông tin, ảnh và đơn vị bán của sản phẩm." : "Nhập thông tin theo cấu hình sản phẩm và đơn vị bán."}
        actions={
          <Button variant="outline" asChild>
            <Link to={ROUTES.MANAGER.products}><ArrowLeft className="mr-2 size-4" />Quay lại danh sách</Link>
          </Button>
        }
      />

      <form onSubmit={handleCreateProduct}>
        <Card>
          <CardContent className="grid gap-6 p-5 sm:p-6">
            {error && <Banner tone="danger">{error}</Banner>}

            <section className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
              <div className="flex flex-col gap-2">
                <FileUploadCard
                  multiple={false}
                  title="Ảnh sản phẩm"
                  description="Tải lên ảnh đại diện cho sản phẩm"
                  files={imageUpload ? [imageUpload] : []}
                  onFilesChange={handleImageFilesChange}
                  onFileRemove={handleImageRemove}
                />
              </div>

              <div className="grid content-start gap-4 sm:grid-cols-2">
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="create-product-name">Tên sản phẩm*</Label>
                  <Input id="create-product-name" maxLength={255} required value={form.name} onChange={(event) => setForm((currentForm) => ({ ...currentForm, name: event.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-product-sku">SKU*</Label>
                  <Input id="create-product-sku" maxLength={100} required value={form.sku} onChange={(event) => setForm((currentForm) => ({ ...currentForm, sku: event.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="product-category">Danh mục*</Label>
                  <Select value={form.categoryId} onValueChange={(categoryId) => setForm((currentForm) => ({ ...currentForm, categoryId }))} disabled={isLoadingCategories || categories.length === 0}>
                    <SelectTrigger id="product-category" className="w-full"><SelectValue placeholder={isLoadingCategories ? "Đang tải danh mục..." : "Chọn danh mục"} /></SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => <SelectItem key={category.productCategoryId} value={category.productCategoryId}>{category.categoryName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-product-brand">Thương hiệu</Label>
                  <Input id="create-product-brand" maxLength={255} value={form.brand} onChange={(event) => setForm((currentForm) => ({ ...currentForm, brand: event.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-product-discount">Giảm giá sản phẩm (%)</Label>
                  <Input id="create-product-discount" type="number" min="0" max="100" step="0.01" value={form.discountPercent} onChange={(event) => setForm((currentForm) => ({ ...currentForm, discountPercent: event.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-product-min-stock">Tồn tối thiểu (đơn vị cơ sở)</Label>
                  <Input id="create-product-min-stock" type="number" min="0" max="99999999.99" step="0.01" value={form.minStock} onChange={(event) => setForm((currentForm) => ({ ...currentForm, minStock: event.target.value }))} />
                  <p className="text-xs text-muted-foreground">Dùng để xác định ngưỡng cảnh báo hết hàng; mặc định là 0.</p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-product-max-stock">Tồn tối đa (đơn vị cơ sở)</Label>
                  <Input id="create-product-max-stock" type="number" min="0" max="99999999.99" step="0.01" value={form.maxStock} onChange={(event) => setForm((currentForm) => ({ ...currentForm, maxStock: event.target.value }))} />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="create-product-description">Mô tả</Label>
                  <Textarea id="create-product-description" value={form.description} onChange={(event) => setForm((currentForm) => ({ ...currentForm, description: event.target.value }))} />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="create-product-storage-guide">Hướng dẫn bảo quản</Label>
                  <Textarea id="create-product-storage-guide" value={form.storageGuide} onChange={(event) => setForm((currentForm) => ({ ...currentForm, storageGuide: event.target.value }))} />
                </div>
                {loadedProduct && (
                  <div className="grid gap-2 sm:col-span-2">
                    <p className="text-sm font-medium">Trạng thái bán</p>
                    <p className="text-sm">{PRODUCT_STATUS_LABEL[loadedProduct.status]}</p>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-md border px-3 sm:col-span-2">
                  <div className="py-2">
                    <Label htmlFor="create-product-combo">Sản phẩm combo</Label>
                    <p className="text-xs text-muted-foreground">Combo có tồn kho tính từ các sản phẩm thành phần.</p>
                  </div>
                  <Switch id="create-product-combo" checked={form.combo} disabled={isEditMode && form.combo} onCheckedChange={(combo) => setForm((currentForm) => ({
                    ...currentForm,
                    combo,
                    comboComponents: combo && currentForm.comboComponents.length === 0 ? [{ productId: "", quantity: "1" }] : currentForm.comboComponents,
                  }))} />
                </div>
              </div>
            </section>

            <section className="grid gap-4 border-t pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-medium">Giảm giá đặt sỉ</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Ngưỡng số lượng tính theo đơn vị cơ sở của sản phẩm.</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => {
                  setForm((current) => ({
                    ...current,
                    wholesaleDiscountTiers: [...current.wholesaleDiscountTiers, {
                      id: (current.wholesaleDiscountTiers.at(-1)?.id ?? -1) + 1,
                      minBaseQuantity: "",
                      discountPercent: "",
                    }],
                  }))
                }}>
                  <Plus className="mr-2 size-4" />Thêm bậc
                </Button>
              </div>
              {form.wholesaleDiscountTiers.map((tier, index) => {
                const { quantityError, percentError } = wholesaleErrors[index]
                const quantityId = `wholesale-quantity-${tier.id}`
                const percentId = `wholesale-percent-${tier.id}`
                return (
                  <div key={tier.id} className="grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_1fr_auto]">
                    <div className="grid content-start gap-2">
                      <Label htmlFor={quantityId}>Từ số lượng{baseDraft?.unitName.trim() ? ` (${baseDraft.unitName.trim()})` : ""}</Label>
                      <Input id={quantityId} type="number" inputMode="decimal" step="any" value={tier.minBaseQuantity}
                        aria-invalid={showWholesaleErrors && Boolean(quantityError)}
                        aria-describedby={showWholesaleErrors && quantityError ? `${quantityId}-error` : undefined}
                        onChange={(event) => updateWholesaleTier(tier.id, { minBaseQuantity: event.target.value })} />
                      {showWholesaleErrors && quantityError && <p id={`${quantityId}-error`} className="text-xs text-destructive">{quantityError}</p>}
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor={percentId}>Mức giảm (%)</Label>
                      <Input id={percentId} type="number" inputMode="decimal" step="any" value={tier.discountPercent}
                        aria-invalid={showWholesaleErrors && Boolean(percentError)}
                        aria-describedby={showWholesaleErrors && percentError ? `${percentId}-error` : undefined}
                        onChange={(event) => updateWholesaleTier(tier.id, { discountPercent: event.target.value })} />
                      {showWholesaleErrors && percentError && <p id={`${percentId}-error`} className="text-xs text-destructive">{percentError}</p>}
                    </div>
                    <Button type="button" size="sm" variant="ghost" className="justify-self-start sm:mt-5"
                      aria-label={`Xóa bậc giảm giá đặt sỉ ${index + 1}`}
                      onClick={() => setForm((current) => ({
                        ...current,
                        wholesaleDiscountTiers: current.wholesaleDiscountTiers.filter((entry) => entry.id !== tier.id),
                      }))}>
                      Xóa
                    </Button>
                  </div>
                )
              })}
            </section>

            {!form.combo && (
              <section className="grid gap-4 border-t pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="expiry-discount-enabled">Giảm giá hàng sắp hết hạn</Label>
                    <p className="mt-1 text-sm text-muted-foreground">Áp dụng theo số lượng còn bán được của các lô đủ điều kiện.</p>
                  </div>
                  <Switch
                    id="expiry-discount-enabled"
                    checked={form.expiryDiscountEnabled}
                    onCheckedChange={(expiryDiscountEnabled) => setForm((currentForm) => ({ ...currentForm, expiryDiscountEnabled }))}
                  />
                </div>
                {form.expiryDiscountEnabled && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="expiry-discount-days">Số ngày còn lại tối đa</Label>
                      <Input id="expiry-discount-days" type="number" required min="0" max="3650" step="1" value={form.expiryDiscountDays}
                        onChange={(event) => setForm((currentForm) => ({ ...currentForm, expiryDiscountDays: event.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="expiry-discount-percent">Mức giảm (%)</Label>
                      <Input id="expiry-discount-percent" type="number" required min="0.01" max="99.99" step="0.01" value={form.expiryDiscountPercent}
                        onChange={(event) => setForm((currentForm) => ({ ...currentForm, expiryDiscountPercent: event.target.value }))} />
                    </div>
                  </div>
                )}
                {form.expiryDiscountEnabled && loadedProduct?.expiryDiscount?.enabled && (
                  <div className="grid gap-1 rounded-md bg-muted p-3 text-sm">
                    <p className="font-medium">Theo cấu hình đã lưu</p>
                    <p className="text-muted-foreground">
                      Hạn gần nhất của hàng còn bán được: {loadedProduct.nearestSaleableExpiryDate
                        ? formatDate(loadedProduct.nearestSaleableExpiryDate) : "—"}
                    </p>
                    {loadedProduct.units.filter((unit) => unit.status === ApiProductStatus.Active && unit.sale).map((unit) => (
                      <p key={unit.unitId}>
                        Còn {formatNumber(unit.expiryDiscountQuantity ?? 0)} {unit.unitName} được giảm giá
                        {unit.expiryDiscountUnitPrice != null && ` · ${formatVND(unit.expiryDiscountUnitPrice)}/${unit.unitName}`}
                      </p>
                    ))}
                  </div>
                )}
              </section>
            )}

            {form.combo && (
              <section className="grid gap-3 border-t pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-medium">Sản phẩm thành phần</h2>
                    <p className="text-sm text-muted-foreground">Nhập số lượng đơn vị cơ sở cần cho một combo.</p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={() => setForm((currentForm) => ({
                    ...currentForm,
                    comboComponents: [...currentForm.comboComponents, { productId: "", quantity: "1" }],
                  }))}><Plus className="mr-2 size-4" />Thêm thành phần</Button>
                </div>
                {isLoadingProducts && <Skeleton className="h-9 w-full" />}
                {nestedWeights.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(nestedWeights.error, "Không thể tính khối lượng thành phần.")}</p>}
                {comboProducts.isError && (
                  <div role="alert" className="flex items-center gap-2 text-sm text-destructive">
                    {getApiErrorMessage(comboProducts.error, "Không thể tải danh sách sản phẩm để cấu hình combo.")}
                    <Button type="button" variant="outline" size="sm" onClick={() => void comboProducts.refetch()}>Thử lại</Button>
                  </div>
                )}
                {!comboProducts.isError && !isLoadingProducts && availableProducts.length === 0 && <p className="text-sm text-destructive">Chưa có sản phẩm phù hợp để chọn làm thành phần combo.</p>}
                <div className="grid gap-3">
                  {form.comboComponents.map((component, index) => {
                    const selectableProducts = availableProducts.filter((product) =>
                      !form.comboComponents.some((otherComponent, otherIndex) => otherIndex !== index && otherComponent.productId === product.productId),
                    )
                    const componentBase = productMap.get(component.productId)?.units.find((unit) => unit.base && unit.status === "ACTIVE")
                    return (
                      <div key={`combo-component-${index}`} className="grid gap-3 rounded-md border p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                        <div className="grid gap-1.5">
                          <Label htmlFor={`combo-component-${index}`}>Thành phần {index + 1}</Label>
                          <Select value={component.productId} onValueChange={(productId) => setForm((currentForm) => ({
                            ...currentForm,
                            comboComponents: currentForm.comboComponents.map((currentComponent, componentIndex) => componentIndex === index ? { ...currentComponent, productId } : currentComponent),
                          }))} disabled={isLoadingProducts || availableProducts.length === 0}>
                            <SelectTrigger id={`combo-component-${index}`} className="w-full"><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                            <SelectContent>
                              {selectableProducts.map((product) => <SelectItem key={product.productId} value={product.productId}>{product.name} · {product.sku}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor={`combo-quantity-${index}`}>Số lượng ({componentBase?.unitName ?? "đơn vị cơ sở"})*</Label>
                          <Input id={`combo-quantity-${index}`} type="number" min="0.01" max="99999999.99" step="0.01" value={component.quantity} onChange={(event) => setForm((currentForm) => ({
                            ...currentForm,
                            comboComponents: currentForm.comboComponents.map((currentComponent, componentIndex) => componentIndex === index ? { ...currentComponent, quantity: event.target.value } : currentComponent),
                          }))} />
                        </div>
                        {component.productId && <p className="text-xs text-muted-foreground sm:col-span-3">
                          {componentBase
                            ? `1 ${componentBase.unitName} · ${componentBase.weightGram ?? "Chưa có"} g · ${formatVND(componentBase.sellingPrice)}`
                            : "Thành phần chưa có đơn vị cơ sở đang hoạt động."}
                        </p>}
                        <Button type="button" variant="ghost" disabled={form.comboComponents.length === 1} onClick={() => setForm((currentForm) => ({
                          ...currentForm,
                          comboComponents: currentForm.comboComponents.filter((_, componentIndex) => componentIndex !== index),
                        }))}>Xóa</Button>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            <section className="grid gap-3 border-t pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-medium">Đơn vị bán</h2>
                  {form.combo && <Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({
                    ...current, units: current.units.map((unit) => ({ ...unit, priceEdited: false })),
                  }))}>Áp dụng lại giá gợi ý</Button>}{form.combo && <p className="text-sm text-muted-foreground">
                    Khối lượng tự tính từ thành phần. Giá được gợi ý theo đơn vị cơ sở và hệ số quy đổi, bạn có thể chỉnh lại.
                  </p>}
                  <p className="text-sm text-muted-foreground">Backend yêu cầu khối lượng gram cho mỗi đơn vị đang bán; thông tin này được dùng khi tính trọng lượng giao hàng.</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => setForm((currentForm) => ({
                  ...currentForm,
                  units: [...currentForm.units, { unitName: "", conversionFactor: "1", base: false, sellingPrice: "", sale: true, weightGram: "" }],
                }))}><Plus className="mr-2 size-4" />Thêm đơn vị</Button>
              </div>

              {/* One radio group across the unit rows: exactly one unit is the base. */}
              <RadioGroup
                aria-label="Đơn vị cơ sở"
                value={String(form.units.findIndex((unit) => unit.base))}
                onValueChange={(value) => setForm((currentForm) => ({
                  ...currentForm,
                  units: currentForm.units.map((currentUnit, unitIndex) => ({
                    ...currentUnit,
                    base: unitIndex === Number(value),
                    conversionFactor: unitIndex === Number(value) ? "1" : currentUnit.conversionFactor,
                  })),
                }))}
              >
                {form.units.map((unit, index) => (
                  <div key={`unit-${index}`} className="grid gap-3 rounded-md border p-4 sm:grid-cols-[1fr_120px_140px_150px_auto] sm:items-end">
                    <div className="grid gap-1.5">
                      <Label htmlFor={`unit-name-${index}`}>Tên đơn vị*</Label>
                      <Input id={`unit-name-${index}`} maxLength={100} value={unit.unitName} onChange={(event) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, unitName: event.target.value } : currentUnit),
                      }))} />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor={`unit-factor-${index}`}>Quy đổi cơ sở*</Label>
                      <Input id={`unit-factor-${index}`} type="number" min="0.01" max="99999999.99" step="0.01" value={unit.conversionFactor} disabled={unit.base} onChange={(event) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, conversionFactor: event.target.value } : currentUnit),
                      }))} />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor={`unit-price-${index}`}>Giá bán*</Label>
                      <Input id={`unit-price-${index}`} type="number" min="0" max="9999999999999.99" step="0.01" value={unit.sellingPrice} onChange={(event) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, sellingPrice: event.target.value, priceEdited: true } : currentUnit),
                      }))} />
                    </div>
                    {unit.sale && <div className="grid gap-1.5">
                      <Label htmlFor={`unit-weight-${index}`}>Khối lượng (g)*</Label>
                      <Input id={`unit-weight-${index}`} type="number" min="1" max="1000000" step="1" value={unit.weightGram} readOnly={form.combo} onChange={(event) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, weightGram: event.target.value } : currentUnit),
                      }))} />
                    </div>}
                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <label className="flex items-center gap-2 text-sm"><RadioGroupItem value={String(index)} /> Cơ sở</label>
                      <label className="flex items-center gap-2 text-sm"><Switch checked={unit.sale} onCheckedChange={(sale) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, sale } : currentUnit),
                      }))} /> Bán</label>
                      {productId && unit.unitId && (
                        <Button type="button" size="sm" variant="ghost" onClick={() => setPriceHistoryUnit({ unitId: unit.unitId!, unitName: unit.unitName })}>
                          Lịch sử giá
                        </Button>
                      )}
                      <Button type="button" size="sm" variant="ghost" disabled={form.units.length === 1} onClick={() => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.filter((_, unitIndex) => unitIndex !== index),
                      }))}>Xóa</Button>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </section>

            <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <span>{loadedProduct ? <>Tồn kho hiện tại: {loadedProduct.stockQuantity} {loadedProduct.units.find((unit) => unit.base && unit.status === ApiProductStatus.Active)?.unitName}</> : "Số lượng tồn và giá vốn được ghi nhận qua phiếu nhập kho."}</span>
              <span>Ngưỡng tồn tính theo đơn vị cơ sở.</span>
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 border-t pt-5 sm:flex-row">
              <Button type="button" variant="outline" asChild><Link to={ROUTES.MANAGER.products}>Hủy</Link></Button>
              <Button type="submit" disabled={isSaving || isUploadingImage || isLoadingCategories || categories.length === 0 || (form.combo && (isLoadingProducts || availableProducts.length === 0))}>
                {isSaving ? "Đang lưu…" : isEditMode ? "Lưu thay đổi" : "Tạo sản phẩm"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
      {productId && (
        <ProductUnitPriceHistoryDialog
          productId={productId}
          unit={priceHistoryUnit}
          onOpenChange={(open) => !open && setPriceHistoryUnit(null)}
        />
      )}
    </div>
  )
}
