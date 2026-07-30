import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAddManualLot } from "@/lib/queries"
import {
  CERTIFICATION_STATUSES,
  CUP_CHARACTERISTICS,
  DISTRICTS,
  GRADES,
  LIQUOR_COLORS,
  WAREHOUSES,
} from "@/lib/mock-data"
import type { AuctionLot } from "@/types/domain"

const EMPTY_FORM = {
  lotRef: "",
  seller: "",
  grade: "",
  district: "",
  quantityKg: "",
  price: "",
  cupCharacteristics: "",
  liquorColor: "",
  certificationStatus: "" as AuctionLot["certificationStatus"] | "",
  warehouseLocation: "",
}

export function AddManualLotDialog() {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const mutation = useAddManualLot()

  const isValid =
    form.seller.trim().length > 0 &&
    form.grade.length > 0 &&
    form.district.length > 0 &&
    form.quantityKg.length > 0 &&
    Number(form.quantityKg) > 0 &&
    form.price.length > 0 &&
    Number(form.price) > 0 &&
    form.cupCharacteristics.length > 0 &&
    form.liquorColor.length > 0 &&
    form.certificationStatus.length > 0 &&
    form.warehouseLocation.length > 0

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setForm(EMPTY_FORM)
      mutation.reset()
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isValid || form.certificationStatus === "") return

    mutation.mutate(
      {
        lotRef: form.lotRef || undefined,
        seller: form.seller.trim(),
        grade: form.grade,
        district: form.district,
        quantityKg: Number(form.quantityKg),
        price: Number(form.price),
        cupCharacteristics: form.cupCharacteristics,
        liquorColor: form.liquorColor,
        certificationStatus: form.certificationStatus,
        warehouseLocation: form.warehouseLocation,
      },
      { onSuccess: () => handleOpenChange(false) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus />
          Add manual lot
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add manual lot</DialogTitle>
          <DialogDescription>
            For lots bought outside the auction feed — private or forward purchases. Filed with the same record
            shape as seeded lots, and stored as an immutable purchase record once saved.
          </DialogDescription>
        </DialogHeader>

        <form id="add-manual-lot" onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="seller">Seller (plantation / factory)</Label>
            <Input
              id="seller"
              placeholder="e.g. Meepitiya Estate"
              value={form.seller}
              onChange={(e) => setForm((f) => ({ ...f, seller: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lotRef">Invoice / lot reference</Label>
            <Input
              id="lotRef"
              placeholder="Auto-generated if left blank"
              value={form.lotRef}
              onChange={(e) => setForm((f) => ({ ...f, lotRef: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Warehouse / location</Label>
            <Select value={form.warehouseLocation} onValueChange={(v) => setForm((f) => ({ ...f, warehouseLocation: v }))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select location" /></SelectTrigger>
              <SelectContent>
                {WAREHOUSES.map((w) => (
                  <SelectItem key={w} value={w}>{w}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Grade</Label>
            <Select value={form.grade} onValueChange={(v) => setForm((f) => ({ ...f, grade: v }))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select grade" /></SelectTrigger>
              <SelectContent>
                {GRADES.map((g) => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>District / elevation</Label>
            <Select value={form.district} onValueChange={(v) => setForm((f) => ({ ...f, district: v }))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select district" /></SelectTrigger>
              <SelectContent>
                {DISTRICTS.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quantityKg">Quantity (kg)</Label>
            <Input
              id="quantityKg"
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 240"
              value={form.quantityKg}
              onChange={(e) => setForm((f) => ({ ...f, quantityKg: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="price">Price (USD / kg)</Label>
            <Input
              id="price"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 6.40"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Cup characteristics</Label>
            <Select value={form.cupCharacteristics} onValueChange={(v) => setForm((f) => ({ ...f, cupCharacteristics: v }))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select characteristic" /></SelectTrigger>
              <SelectContent>
                {CUP_CHARACTERISTICS.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Liquor color</Label>
            <Select value={form.liquorColor} onValueChange={(v) => setForm((f) => ({ ...f, liquorColor: v }))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select color" /></SelectTrigger>
              <SelectContent>
                {LIQUOR_COLORS.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-2 space-y-1.5">
            <Label>Certification status</Label>
            <Select
              value={form.certificationStatus}
              onValueChange={(v) => setForm((f) => ({ ...f, certificationStatus: v as AuctionLot["certificationStatus"] }))}
            >
              <SelectTrigger className="w-full"><SelectValue placeholder="Select status" /></SelectTrigger>
              <SelectContent>
                {CERTIFICATION_STATUSES.map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="add-manual-lot" disabled={!isValid || mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save purchase record"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
