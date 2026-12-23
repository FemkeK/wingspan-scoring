import { OfflineApp } from "@/components/offline/OfflineApp";

// Outside the (app) group on purpose: no login check, so the service worker can
// store it. It holds no data itself; everything comes from this device.
export default function OfflinePage() {
  return <OfflineApp />;
}
