import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, ImagePlus, Plus } from "lucide-react"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { mediaService } from "@/services/mediaService"
import { productApiService } from "@/services/productApiService"
import { productCategoryService } from "@/services/productCategoryService"
import { ApiProductStatus } from "@/types"
import type { ApiProduct, ApiProductCategory, ComboItemRequest, ProductUpsertRequest } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

interface ProductUnitDraft {
  unitId?: string
  status?: ApiProductStatus
  unitName: string
  conversionFactor: string
  base: boolean
  sellingPrice: string
  sale: boolean
  weightGram: string
}

interface ComboComponentDraft {
  productId: string
  quantity: string
}

interface ProductFormState {
  name: string
  sku: string
  categoryId: string
  brand: string
  discountPercent: string
  storageGuide: string
  minStock: string
  maxStock: string
  combo: boolean
  comboComponents: ComboComponentDraft[]
  units: ProductUnitDraft[]
  description: string
  active: boolean
  imgUrl: string
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  sku: "",
  categoryId: "",
  brand: "",
  discountPercent: "0",
  storageGuide: "",
  minStock: "0",
  maxStock: "",
  combo: false,
  comboComponents: [],
  units: [{ unitName: "kg", conversionFactor: "1", base: true, sellingPrice: "", sale: true, weightGram: "" }],
  description: "",
  active: true,
  imgUrl: "",
}

const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5e6d3/8b4513?text=SP"

export default function ProductCreatePage() {
  const { productId } = useParams<{ productId: string }>()
  return <ProductForm key={productId ?? "create"} productId={productId} />
}

function ProductForm({ productId }: { productId?: string }) {
  const navigate = useNavigate()
  const isEditMode = Boolean(productId)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [categories, setCategories] = useState<ApiProductCategory[]>([])
  const [availableProducts, setAvailableProducts] = useState<ApiProduct[]>([])
  const [hasLoadedProducts, setHasLoadedProducts] = useState(false)
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [isLoadingProduct, setIsLoadingProduct] = useState(Boolean(productId))
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM)
  const [loadedProduct, setLoadedProduct] = useState<ApiProduct | null>(null)
  const [productLoadError, setProductLoadError] = useState<string | null>(null)
  const [createdProductId, setCreatedProductId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
            sale: unit.sale ?? true,
            weightGram: unit.weightGram == null ? "" : String(unit.weightGram),
          })),
          description: product.description ?? "",
          active: product.status === ApiProductStatus.Active,
          imgUrl: product.imgUrl ?? "",
        })
      })
      .catch(() => {
        if (isMounted) setProductLoadError("Không thể tải thông tin sản phẩm. Vui lòng thử lại.")
      })
      .finally(() => {
        if (isMounted) setIsLoadingProduct(false)
      })
    return () => { isMounted = false }
  }, [productId])

  useEffect(() => {
    if (!form.combo || hasLoadedProducts) return
    let isMounted = true
    setIsLoadingProducts(true)
    productApiService.listAll({ sort: "name,asc" })
      .then((productList) => {
        if (!isMounted) return
        setAvailableProducts(productList.filter((product) => product.productId !== productId && (
          product.status === ApiProductStatus.Active || form.comboComponents.some((component) => component.productId === product.productId)
        )))
      })
      .catch(() => {
        if (isMounted) setError("Không thể tải danh sách sản phẩm để cấu hình combo.")
      })
      .finally(() => {
        if (isMounted) {
          setHasLoadedProducts(true)
          setIsLoadingProducts(false)
        }
      })
    return () => { isMounted = false }
  }, [form.combo, hasLoadedProducts])

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file || isUploadingImage || isSaving) return
    setIsUploadingImage(true)
    setError(null)
    try {
      const media = await mediaService.uploadImage(file)
      setForm((currentForm) => ({ ...currentForm, imgUrl: media.url }))
    } catch (error) {
      setError(getApiErrorMessage(error, "Không thể tải ảnh lên. Vui lòng thử lại."))
    } finally {
      setIsUploadingImage(false)
    }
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

    const validationMessage = validateForm()
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    const comboItems = form.combo ? buildComboItems() : []
    setIsSaving(true)
    try {
      if (createdProductId) {
        await productApiService.setComboItems(createdProductId, comboItems)
        navigate(ROUTES.MANAGER.products, { replace: true })
        return
      }

      const payload: ProductUpsertRequest = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        categoryId: form.categoryId,
        imgUrl: form.imgUrl || undefined,
        discountPercent: form.discountPercent === "" ? undefined : Number(form.discountPercent),
        storageGuide: form.storageGuide.trim() || undefined,
        minStock: form.minStock === "" ? undefined : Number(form.minStock),
        maxStock: form.maxStock === "" ? undefined : Number(form.maxStock),
        status: form.active
          ? ApiProductStatus.Active
          : loadedProduct?.status === ApiProductStatus.Discontinue
            ? ApiProductStatus.Discontinue
            : ApiProductStatus.Inactive,
        brand: form.brand.trim() || undefined,
        combo: form.combo,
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

      if (isEditMode && productId) {
        await productApiService.update(productId, payload)
        if (form.combo) await productApiService.setComboItems(productId, comboItems)
        navigate(ROUTES.MANAGER.products, { replace: true })
        return
      }

      const createdProduct = await productApiService.create(payload)
      if (form.combo) {
        setCreatedProductId(createdProduct.productId)
        try {
          await productApiService.setComboItems(createdProduct.productId, comboItems)
        } catch {
          setError("Sản phẩm đã được tạo nhưng chưa lưu được thành phần combo. Hãy sửa danh sách thành phần rồi chọn Hoàn tất combo để thử lại.")
          return
        }
      }
      navigate(ROUTES.MANAGER.products, { replace: true })
    } catch {
      if (isEditMode) {
        setError("Không thể cập nhật sản phẩm hoặc thành phần combo. Vui lòng kiểm tra lại thông tin và thử lại.")
      } else if (createdProductId) {
        setError("Sản phẩm đã được tạo nhưng chưa lưu được thành phần combo. Hãy sửa danh sách thành phần rồi chọn Hoàn tất combo để thử lại.")
      } else {
        setError("Không thể tạo sản phẩm. Vui lòng kiểm tra thông tin và thử lại.")
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (productLoadError) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Cập nhật sản phẩm</h1>
        <p role="alert" className="text-sm text-destructive">{productLoadError}</p>
        <Button variant="outline" asChild>
          <Link to={ROUTES.MANAGER.products}><ArrowLeft className="mr-2 size-4" />Quay lại danh sách</Link>
        </Button>
      </div>
    )
  }

  if (isLoadingProduct) {
    return <div className="mx-auto w-full max-w-5xl py-12 text-center text-muted-foreground">Đang tải thông tin sản phẩm…</div>
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{isEditMode ? "Cập nhật sản phẩm" : "Tạo sản phẩm"}</h1>
          <p className="text-sm text-muted-foreground">{isEditMode ? "Chỉnh sửa thông tin, ảnh và đơn vị bán của sản phẩm." : "Nhập thông tin theo cấu hình sản phẩm và đơn vị bán."}</p>
        </div>
        <Button variant="outline" asChild>
          <Link to={ROUTES.MANAGER.products}><ArrowLeft className="mr-2 size-4" />Quay lại danh sách</Link>
        </Button>
      </div>

      <form onSubmit={handleCreateProduct}>
        <Card>
          <CardContent className="grid gap-6 p-5 sm:p-6">
            {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
            {createdProductId && <p className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm">Sản phẩm đã được tạo; lần gửi tiếp theo chỉ lưu thành phần combo, các thông tin sản phẩm khác không được cập nhật.</p>}

            <section className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
              <div className="flex flex-col gap-2">
                <Label>Ảnh sản phẩm</Label>
                <div className="group relative aspect-square overflow-hidden rounded-md border bg-muted">
                  <img src={form.imgUrl || PLACEHOLDER_IMG} alt="Product preview" className="size-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button type="button" size="sm" variant="secondary" disabled={isUploadingImage || isSaving} onClick={() => imageInputRef.current?.click()}>
                      <ImagePlus className="mr-2 size-4" />{isUploadingImage ? "Đang tải ảnh…" : "Chọn ảnh"}
                    </Button>
                  </div>
                  <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </div>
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
                  <Label>Danh mục*</Label>
                  <Select value={form.categoryId} onValueChange={(categoryId) => setForm((currentForm) => ({ ...currentForm, categoryId }))} disabled={isLoadingCategories || categories.length === 0}>
                    <SelectTrigger className="w-full"><SelectValue placeholder={isLoadingCategories ? "Đang tải danh mục..." : "Chọn danh mục"} /></SelectTrigger>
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
                <div className="flex items-center justify-between sm:col-span-2">
                  <Label htmlFor="create-product-active">Đang kinh doanh</Label>
                  <Switch id="create-product-active" checked={form.active} onCheckedChange={(active) => setForm((currentForm) => ({ ...currentForm, active }))} />
                </div>
                <div className="flex items-center justify-between rounded-md border px-3 sm:col-span-2">
                  <div className="py-2">
                    <Label htmlFor="create-product-combo">Sản phẩm combo</Label>
                    <p className="text-xs text-muted-foreground">Combo có tồn kho tính từ các sản phẩm thành phần.</p>
                  </div>
                  <Switch id="create-product-combo" checked={form.combo} disabled={Boolean(createdProductId) || (isEditMode && form.combo)} onCheckedChange={(combo) => setForm((currentForm) => ({
                    ...currentForm,
                    combo,
                    comboComponents: combo && currentForm.comboComponents.length === 0 ? [{ productId: "", quantity: "1" }] : currentForm.comboComponents,
                  }))} />
                </div>
              </div>
            </section>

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
                {isLoadingProducts && <p className="text-sm text-muted-foreground">Đang tải sản phẩm...</p>}
                {!isLoadingProducts && availableProducts.length === 0 && <p className="text-sm text-destructive">Chưa có sản phẩm đang kinh doanh để chọn làm thành phần combo.</p>}
                <div className="grid gap-3">
                  {form.comboComponents.map((component, index) => {
                    const selectableProducts = availableProducts.filter((product) =>
                      !form.comboComponents.some((otherComponent, otherIndex) => otherIndex !== index && otherComponent.productId === product.productId),
                    )
                    return (
                      <div key={`combo-component-${index}`} className="grid gap-3 rounded-md border p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                        <div className="grid gap-1.5">
                          <Label>Thành phần {index + 1}</Label>
                          <Select value={component.productId} onValueChange={(productId) => setForm((currentForm) => ({
                            ...currentForm,
                            comboComponents: currentForm.comboComponents.map((currentComponent, componentIndex) => componentIndex === index ? { ...currentComponent, productId } : currentComponent),
                          }))} disabled={isLoadingProducts || availableProducts.length === 0}>
                            <SelectTrigger className="w-full"><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                            <SelectContent>
                              {selectableProducts.map((product) => <SelectItem key={product.productId} value={product.productId}>{product.name} · {product.sku}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor={`combo-quantity-${index}`}>Số lượng*</Label>
                          <Input id={`combo-quantity-${index}`} type="number" min="0.01" max="99999999.99" step="0.01" value={component.quantity} onChange={(event) => setForm((currentForm) => ({
                            ...currentForm,
                            comboComponents: currentForm.comboComponents.map((currentComponent, componentIndex) => componentIndex === index ? { ...currentComponent, quantity: event.target.value } : currentComponent),
                          }))} />
                        </div>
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
                  <p className="text-sm text-muted-foreground">Backend yêu cầu khối lượng gram cho mỗi đơn vị đang bán; thông tin này được dùng khi tính trọng lượng giao hàng.</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => setForm((currentForm) => ({
                  ...currentForm,
                  units: [...currentForm.units, { unitName: "", conversionFactor: "1", base: false, sellingPrice: "", sale: true, weightGram: "" }],
                }))}><Plus className="mr-2 size-4" />Thêm đơn vị</Button>
              </div>

              <div className="grid gap-3">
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
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, sellingPrice: event.target.value } : currentUnit),
                      }))} />
                    </div>
                    {unit.sale && <div className="grid gap-1.5">
                      <Label htmlFor={`unit-weight-${index}`}>Khối lượng (g)*</Label>
                      <Input id={`unit-weight-${index}`} type="number" min="1" max="1000000" step="1" value={unit.weightGram} onChange={(event) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, weightGram: event.target.value } : currentUnit),
                      }))} />
                    </div>}
                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <label className="flex items-center gap-2 text-sm"><input type="radio" name="create-product-base-unit" checked={unit.base} onChange={() => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => ({
                          ...currentUnit,
                          base: unitIndex === index,
                          conversionFactor: unitIndex === index ? "1" : currentUnit.conversionFactor,
                        })),
                      }))} /> Cơ sở</label>
                      <label className="flex items-center gap-2 text-sm"><Switch checked={unit.sale} onCheckedChange={(sale) => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.map((currentUnit, unitIndex) => unitIndex === index ? { ...currentUnit, sale } : currentUnit),
                      }))} /> Bán</label>
                      <Button type="button" size="sm" variant="ghost" disabled={form.units.length === 1} onClick={() => setForm((currentForm) => ({
                        ...currentForm,
                        units: currentForm.units.filter((_, unitIndex) => unitIndex !== index),
                      }))}>Xóa</Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <span>{loadedProduct ? <>Tồn kho hiện tại: {loadedProduct.stockQuantity} {loadedProduct.units.find((unit) => unit.base && unit.status === ApiProductStatus.Active)?.unitName}</> : "Số lượng tồn và giá vốn được ghi nhận qua phiếu nhập kho."}</span>
              <span>Ngưỡng tồn tính theo đơn vị cơ sở.</span>
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 border-t pt-5 sm:flex-row">
              <Button type="button" variant="outline" asChild><Link to={ROUTES.MANAGER.products}>Hủy</Link></Button>
              <Button type="submit" disabled={isSaving || isUploadingImage || isLoadingCategories || categories.length === 0 || (form.combo && (isLoadingProducts || availableProducts.length === 0))}>
                {isSaving ? "Đang lưu…" : createdProductId ? "Hoàn tất combo" : isEditMode ? "Lưu thay đổi" : "Tạo sản phẩm"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
