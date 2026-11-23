import { useEffect, useState } from "react"
import { Link2, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/common/PageHeader"
import { ListItemCardSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { ingredientCatalogService } from "@/services/ingredientCatalogService"
import type { IngredientAlias, IngredientCatalogEntry, UnlinkedIngredientGroup } from "@/types"

function AliasDialog({ entry }: { entry: IngredientCatalogEntry }) {
  const [aliases, setAliases] = useState<IngredientAlias[]>([])
  const [newAlias, setNewAlias] = useState("")
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    ingredientCatalogService.listAliases(entry.id).then(setAliases)
  }, [open, entry.id])

  async function handleAdd() {
    const alias = newAlias.trim()
    if (!alias) return
    setError(null)
    try {
      const created = await ingredientCatalogService.addAlias(entry.id, { alias })
      setAliases((current) => [...current, created])
      setNewAlias("")
    } catch {
      setError("Không thể thêm alias (có thể đã trùng).")
    }
  }

  async function handleRemove(aliasId: string) {
    try {
      await ingredientCatalogService.removeAlias(entry.id, aliasId)
      setAliases((current) => current.filter((a) => a.id !== aliasId))
    } catch {
      setError("Không thể xoá alias này (có thể là tên gốc).")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Alias</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alias cho "{entry.canonicalName}"</DialogTitle>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-col gap-2">
          {aliases.map((alias) => (
            <div key={alias.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
              <span>{alias.alias}</span>
              <Button variant="ghost" size="sm" onClick={() => handleRemove(alias.id)}>Xoá</Button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder="Alias mới..." value={newAlias} onChange={(e) => setNewAlias(e.target.value)} />
          <Button onClick={handleAdd}>Thêm</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CatalogTab() {
  const [entries, setEntries] = useState<IngredientCatalogEntry[]>([])
  const [newName, setNewName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    ingredientCatalogService.list().then(setEntries).finally(() => setIsLoading(false))
  }, [])

  async function handleCreate() {
    const name = newName.trim()
    if (!name) return
    setError(null)
    try {
      const created = await ingredientCatalogService.create({ canonicalName: name })
      setEntries((current) => [...current, created])
      setNewName("")
    } catch {
      setError("Không thể tạo nguyên liệu (có thể đã tồn tại).")
    }
  }

  async function handleToggleActive(entry: IngredientCatalogEntry) {
    setError(null)
    try {
      const updated = await ingredientCatalogService.setActive(entry.id, !entry.active)
      setEntries((current) => current.map((e) => (e.id === entry.id ? updated : e)))
    } catch {
      setError("Không thể vô hiệu hoá — nguyên liệu này đang được dùng trong công thức đã đăng.")
    }
  }

  async function handleRename(entry: IngredientCatalogEntry) {
    const name = renaming[entry.id]?.trim()
    if (!name || name === entry.canonicalName) {
      setRenaming((current) => ({ ...current, [entry.id]: "" }))
      return
    }
    setError(null)
    try {
      const updated = await ingredientCatalogService.rename(entry.id, { canonicalName: name })
      setEntries((current) => current.map((e) => (e.id === entry.id ? updated : e)))
    } catch {
      setError("Không thể đổi tên (có thể đã trùng với nguyên liệu khác).")
    } finally {
      setRenaming((current) => ({ ...current, [entry.id]: "" }))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Input placeholder="Tên nguyên liệu chuẩn mới..." value={newName} onChange={(e) => setNewName(e.target.value)} />
        <Button onClick={handleCreate}><Plus className="size-4" /> Thêm</Button>
      </div>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton columns={["text", "badge", "actions"]} />
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên chuẩn</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <Input
                      className="h-8 border-none px-0 shadow-none focus-visible:ring-1"
                      value={renaming[entry.id] ?? entry.canonicalName}
                      onChange={(e) => setRenaming((current) => ({ ...current, [entry.id]: e.target.value }))}
                      onBlur={() => handleRename(entry)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch checked={entry.active} onCheckedChange={() => handleToggleActive(entry)} />
                      <Badge variant={entry.active ? "default" : "outline"}>{entry.active ? "Hoạt động" : "Đã ẩn"}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <AliasDialog entry={entry} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function UnlinkedTab() {
  const [groups, setGroups] = useState<UnlinkedIngredientGroup[]>([])
  const [catalog, setCatalog] = useState<IngredientCatalogEntry[]>([])
  const [keyword, setKeyword] = useState("")
  const [selectedCatalogId, setSelectedCatalogId] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [linkedNames, setLinkedNames] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    ingredientCatalogService.list(true).then(setCatalog)
  }, [])

  async function load() {
    const page = await ingredientCatalogService.listUnlinkedGroups(keyword || undefined, { size: 20 })
    setGroups(page.content)
  }

  useEffect(() => {
    load().finally(() => setIsLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleLink(group: UnlinkedIngredientGroup, catalogIngredientId: string | undefined) {
    if (!catalogIngredientId) return
    setError(null)
    try {
      await ingredientCatalogService.linkByName({ name: group.name, catalogIngredientId })
      setLinkedNames((current) => new Set(current).add(group.name))
    } catch {
      setError("Không thể liên kết — nguyên liệu chuẩn có thể không hợp lệ hoặc không hoạt động.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Input
          placeholder="Tìm theo tên chưa gán..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <Button variant="outline" onClick={load}>Tìm</Button>
      </div>
      {isLoading && <ListItemCardSkeleton items={4} />}
      {!isLoading && groups.length === 0 && <p className="text-sm text-muted-foreground">Không có tên nguyên liệu nào chưa được gán.</p>}
      {!isLoading && groups.map((group) => {
        const isLinked = linkedNames.has(group.name)
        return (
          <Card key={group.name} className={isLinked ? "opacity-50" : undefined}>
            <CardContent className="flex flex-col gap-3 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{group.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {group.rowCount} dòng công thức · các cách viết: {group.spellings.join(", ")}
                  </p>
                </div>
                {isLinked && <Badge>Đã liên kết</Badge>}
              </div>
              {!isLinked && (
                <div className="flex flex-wrap items-center gap-2">
                  {group.candidates.map((candidate) => (
                    <Button
                      key={candidate.catalogIngredientId}
                      variant="outline"
                      size="sm"
                      onClick={() => handleLink(group, candidate.catalogIngredientId)}
                    >
                      <Link2 className="size-3" /> {candidate.canonicalName}
                      {candidate.matchType && <span className="text-xs text-muted-foreground">({candidate.matchType})</span>}
                    </Button>
                  ))}
                  <Select
                    value={selectedCatalogId[group.name] ?? ""}
                    onValueChange={(v) => setSelectedCatalogId((current) => ({ ...current, [group.name]: v }))}
                  >
                    <SelectTrigger className="h-8 w-48"><SelectValue placeholder="Chọn nguyên liệu chuẩn khác..." /></SelectTrigger>
                    <SelectContent>
                      {catalog.map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>{entry.canonicalName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={() => handleLink(group, selectedCatalogId[group.name])}>Liên kết</Button>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default function IngredientCatalogPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục nguyên liệu"
        description="Quản lý nguyên liệu chuẩn hoá dùng chung cho mọi công thức, và gán các tên nguyên liệu tự do chưa được chuẩn hoá."
      />
      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Danh mục</TabsTrigger>
          <TabsTrigger value="unlinked">Tên chưa gán</TabsTrigger>
        </TabsList>
        <TabsContent value="catalog" className="pt-4">
          <CatalogTab />
        </TabsContent>
        <TabsContent value="unlinked" className="pt-4">
          <UnlinkedTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
