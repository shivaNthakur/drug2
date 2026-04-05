import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  LayersControl,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { KitTelemetry } from '../types/models'

const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

type Props = {
  kit: KitTelemetry
  /** Driver view: current position only (no planned corridor or geofence). */
  variant?: 'supervisor' | 'driver'
}

export function LiveMap({ kit, variant = 'supervisor' }: Props) {
  const center: [number, number] = [kit.gps.lat, kit.gps.lng]
  const route = kit.plannedRoute ?? []
  const delivery = kit.deliveryPoint
  const showCorridor = variant === 'supervisor'

  return (
    <div className="map-shell">
      <MapContainer center={center} zoom={13} scrollWheelZoom className="map-canvas">
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Map">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              attribution='Tiles &copy; Esri'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>
        {showCorridor && route.length > 1 && (
          <Polyline
            positions={route.map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={{ color: '#5b21b6', weight: 4, opacity: 0.8 }}
          />
        )}
        {showCorridor && delivery && (
          <Circle
            center={[delivery.lat, delivery.lng]}
            radius={delivery.radiusM}
            pathOptions={{ color: '#15803d', fillColor: '#22c55e', fillOpacity: 0.12 }}
          />
        )}
        <Marker position={center} icon={icon}>
          <Popup>
            {variant === 'driver' ? 'Your published position' : 'Live GPS'}
            <br />
            {kit.gps.speedKmh != null ? `${kit.gps.speedKmh.toFixed(0)} km/h` : '—'}
            <br />
            {showCorridor ? <>Corridor: {kit.onRoute ? 'on route' : 'deviation'}</> : null}
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  )
}
