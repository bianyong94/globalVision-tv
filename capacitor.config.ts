import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "com.globalvision.tv",
  appName: "GlobalVisionTV",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
}

export default config
