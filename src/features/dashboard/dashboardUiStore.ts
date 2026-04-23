import { create } from 'zustand'

type DashboardUiState = {
  dismissedBanners: string[]
  dismissBanner: (id: string) => void
}

export const useDashboardUiStore = create<DashboardUiState>((set) => ({
  dismissedBanners: [],
  dismissBanner: (id) =>
    set((state) => ({
      dismissedBanners: state.dismissedBanners.includes(id)
        ? state.dismissedBanners
        : [...state.dismissedBanners, id],
    })),
}))
