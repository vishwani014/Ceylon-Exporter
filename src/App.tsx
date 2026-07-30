import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Dashboard } from "@/pages/Dashboard"
import { PurchaseIntake } from "@/pages/PurchaseIntake"
import { PlaceholderPage } from "@/pages/PlaceholderPage"
import { NAV_GROUPS } from "@/lib/nav"

const queryClient = new QueryClient()

const otherRoutes = NAV_GROUPS.flatMap((g) => g.items).filter(
  (item) => item.path !== "/" && item.path !== "/intake",
)

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/intake" element={<PurchaseIntake />} />
            {otherRoutes.map((item) => (
              <Route key={item.path} path={item.path} element={<PlaceholderPage />} />
            ))}
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  )
}

export default App
