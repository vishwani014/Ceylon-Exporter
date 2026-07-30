import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { addManualLot, getDashboardSnapshot, type ManualLotInput } from "@/lib/mock-data"

// Stands in for a REST/tRPC call against the NestJS backend (Architecture.md §1).
// Same shape either way, so swapping in a real endpoint later needs no rework here.
async function fetchDashboardSnapshot() {
  await new Promise((resolve) => setTimeout(resolve, 350))
  return getDashboardSnapshot()
}

export function useDashboardSnapshot() {
  return useQuery({
    queryKey: ["dashboard-snapshot"],
    queryFn: fetchDashboardSnapshot,
    staleTime: 60_000,
  })
}

async function submitManualLot(input: ManualLotInput) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  return addManualLot(input)
}

export function useAddManualLot() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: submitManualLot,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard-snapshot"] })
    },
  })
}
