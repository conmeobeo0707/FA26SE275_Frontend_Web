import { useCallback, useEffect, useState } from "react"

import { useDebouncedEffect } from "@/hooks/useDebouncedEffect"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { CatalogStatus, type ApiPageResponse, type PageParams } from "@/types"
import { LIST_PAGE_SIZE } from "@/lib/pagination"

const STATUS_VALUES = Object.values(CatalogStatus)

/**
 * Debounced search + paging state for one catalog tab. `fetchPage` must be referentially stable (a module-level
 * service method, or a `useCallback`) — a new reference refetches. Sorted by `name,asc`.
 * Keyword and page live in the URL (`?q=&page=`), shared by every tab: the page clears them when the tab changes.
 */
export function useCatalogList<T>(
  fetchPage: (search: string | undefined, params: PageParams) => Promise<ApiPageResponse<T>>,
  loadErrorMessage: string,
) {
  const [search, setSearch] = useUrlState("q", "")
  const [searchInput, setSearchInput] = useState(search)
  const [page, setPage] = useUrlPage()
  const [items, setItems] = useState<T[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useDebouncedEffect(() => {
    const next = searchInput.trim()
    // Skip the first run on load, which would wipe a `?page=` restored from the URL.
    if (next === search) return
    setSearch(next)
    setPage(0)
  }, [searchInput, search], 400)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    fetchPage(search || undefined, { page, size: LIST_PAGE_SIZE, sort: "name,asc" })
      .then((res) => {
        if (cancelled) return
        // The last item of the last page was removed — step back instead of showing an empty page.
        if (res.content.length === 0 && page > 0 && res.totalPages > 0) {
          setPage(Math.min(page - 1, res.totalPages - 1))
          return
        }
        setItems(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
        setIsLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getRecipeErrorMessage(err, loadErrorMessage))
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [fetchPage, loadErrorMessage, search, page, setPage, reloadKey])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  return {
    searchInput,
    setSearchInput,
    search,
    page,
    setPage,
    items,
    setItems,
    totalPages,
    totalElements,
    isLoading,
    loadError,
    reload,
    /** 1-based row number for the item at `index` on the current page. */
    rowNumber: (index: number) => page * LIST_PAGE_SIZE + index + 1,
  }
}

/**
 * `useCatalogList` plus the PUBLISHED / AI_GENERATED filter of the approvable catalogs (ingredients, tools,
 * units), kept in the URL as `?status=`. With `approvable = false` no `status` is sent and the view stays on PUBLISHED.
 */
export function useApprovableCatalogList<T>(
  fetchPage: (search: string | undefined, params: PageParams & { status?: CatalogStatus }) => Promise<ApiPageResponse<T>>,
  loadErrorMessage: string,
  approvable = true,
) {
  const [status, setStatus] = useUrlState<CatalogStatus>("status", CatalogStatus.Published, STATUS_VALUES)
  const fetchWithStatus = useCallback(
    (search: string | undefined, params: PageParams) => fetchPage(search, approvable ? { ...params, status } : params),
    [fetchPage, approvable, status],
  )
  const list = useCatalogList(fetchWithStatus, loadErrorMessage)
  const { setPage } = list

  const changeStatus = useCallback(
    (next: CatalogStatus) => {
      setStatus(next)
      setPage(0)
    },
    [setStatus, setPage],
  )

  return { ...list, status, changeStatus, isPendingView: approvable && status === CatalogStatus.AiGenerated }
}
