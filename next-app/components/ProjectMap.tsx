"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  AttributionControl,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { ProjectSummary } from "@/lib/projects";
import { cityLabel, translator, type Locale } from "@/lib/i18n";

// Coordinates are rounded for privacy, so a closer view would add nothing.
const FOCUS_ZOOM = 12;
// The map stays inside Ontario: south-west and north-east corners of the province.
const ONTARIO: L.LatLngBoundsExpression = [
  [41.6, -95.2],
  [56.9, -74.3],
];
// The widest view: most of southern Ontario, not the whole continent.
const MIN_ZOOM = 7;
// Below this zoom the pins crowd together, so they are drawn smaller.
const FAR_ZOOM = 11;
// A slim pin with a white centre; the centre gives way to a count for a group.
const PIN =
  '<svg viewBox="0 0 24 34"><path d="M12 1.5C6.2 1.5 1.5 6.15 1.5 11.9c0 7.3 8.7 19.2 10.1 21.05a.5.5 0 0 0 .8 0c1.4-1.85 10.1-13.75 10.1-21.05C22.5 6.15 17.8 1.5 12 1.5z"/><circle cx="12" cy="11.9" r="3.7"/></svg>';

function MapViewport({
  projects,
  focusId,
  locale,
  onUserMove,
}: {
  projects: ProjectSummary[];
  focusId?: string;
  locale: Locale;
  onUserMove: () => void;
}) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    const t = translator(locale);
    for (const [selector, label] of [
      [".leaflet-control-zoom-in", t("Zoom in", "放大地图", "放大地圖")],
      [".leaflet-control-zoom-out", t("Zoom out", "缩小地图", "縮小地圖")],
    ] as const) {
      map
        .getContainer()
        .querySelector(selector)
        ?.setAttribute("aria-label", label);
      map.getContainer().querySelector(selector)?.setAttribute("title", label);
    }
  }, [map, locale]);
  // Fly to the project in focus; with none in focus, show every project.
  useEffect(() => {
    if (!projects.length) return;
    map.invalidateSize(false);
    const animate =
      !first.current &&
      map.getSize().x > 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    first.current = false;
    const focus = projects.find((p) => p.id === focusId);
    if (focus) {
      const target = L.latLng(focus.latitude, focus.longitude);
      if (animate)
        map.flyTo(target, FOCUS_ZOOM, { duration: 1.6, easeLinearity: 0.2 });
      else map.setView(target, FOCUS_ZOOM, { animate: false });
      return;
    }
    const bounds = L.latLngBounds(
      projects.map((p) => [p.latitude, p.longitude]),
    );
    // A small map keeps a narrower margin, so that it need not zoom out further.
    const margin = Math.min(45, Math.round(map.getSize().y / 11));
    const options = {
      padding: [margin, margin] as [number, number],
      maxZoom: 12,
    };
    if (animate) map.flyToBounds(bounds, { ...options, duration: 1.2 });
    else map.fitBounds(bounds, { ...options, animate: false });
  }, [map, projects, focusId]);
  // A visitor who touches the map takes over from the automatic tour.
  useEffect(() => {
    const container = map.getContainer();
    container.addEventListener("pointerdown", onUserMove);
    container.addEventListener("keydown", onUserMove);
    return () => {
      container.removeEventListener("pointerdown", onUserMove);
      container.removeEventListener("keydown", onUserMove);
    };
  }, [map, onUserMove]);
  useEffect(() => {
    const mark = () =>
      map.getContainer().classList.toggle("is-far", map.getZoom() < FAR_ZOOM);
    mark();
    map.on("zoomend", mark);
    return () => {
      map.off("zoomend", mark);
    };
  }, [map]);
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}
export default function ProjectMap({
  projects,
  focusId,
  activeId,
  onSelect,
  onUserMove,
  locale = "en",
}: {
  projects: ProjectSummary[];
  /** The project the map flies to. Leave empty to show all projects. */
  focusId?: string;
  /** The project whose marker is highlighted and labelled. */
  activeId?: string;
  onSelect: (id: string) => void;
  onUserMove: () => void;
  locale?: Locale;
}) {
  const [tileError, setTileError] = useState(false);
  const t = translator(locale);
  const markerLabel = (group: ProjectSummary[]) =>
    t(
      `Explore ${group.length} staging project${group.length > 1 ? "s" : ""} near ${group[0].street}`,
      `查看 ${group[0].street} 附近的 ${group.length} 个布置案例`,
      `查看 ${group[0].street} 附近的 ${group.length} 個佈置案例`,
    );
  const groups = useMemo(() => {
    const grouped = new Map<string, ProjectSummary[]>();
    for (const project of projects) {
      const key = `${project.latitude},${project.longitude}`;
      grouped.set(key, [...(grouped.get(key) || []), project]);
    }
    return [...grouped.values()];
  }, [projects]);
  // Reuse icons so that only the markers that change are redrawn.
  const icons = useRef(new Map<string, L.DivIcon>());
  const iconFor = (count: number, active: boolean) => {
    const key = `${count}:${active}`;
    let icon = icons.current.get(key);
    if (!icon) {
      icon = L.divIcon({
        className: "oaktime-marker",
        // The pin floats above its shadow; rings spread from the one in focus.
        html: `<span class="ground"></span>${active ? '<i class="ripple"></i><i class="ripple"></i>' : ""}<span aria-hidden="true" class="pin${active ? " is-active" : ""}${count > 1 ? " is-group" : ""}">${PIN}${count > 1 ? `<b>${count}</b>` : ""}</span>`,
        iconSize: [30, 42],
        iconAnchor: [15, 42],
      });
      icons.current.set(key, icon);
    }
    return icon;
  };
  return (
    <>
      <MapContainer
        center={[43.9, -79.4]}
        zoom={9}
        minZoom={MIN_ZOOM}
        maxBounds={ONTARIO}
        maxBoundsViscosity={1}
        scrollWheelZoom={false}
        attributionControl={false}
        className="leaflet-project-map"
      >
        {/* Omit the optional library branding; keep the tile provider's credit. */}
        <AttributionControl position="bottomright" prefix={false} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={17}
          eventHandlers={{
            tileerror: () => setTileError(true),
            tileload: () => setTileError(false),
          }}
        />
        <MapViewport
          projects={projects}
          focusId={focusId}
          locale={locale}
          onUserMove={onUserMove}
        />
        {groups.map((group) => {
          const at = group.findIndex((p) => p.id === activeId);
          const active = group[at];
          return (
            <Marker
              key={`${group[0].latitude},${group[0].longitude}`}
              position={[group[0].latitude, group[0].longitude]}
              title={markerLabel(group)}
              icon={iconFor(group.length, !!active)}
              zIndexOffset={active ? 1000 : 0}
              eventHandlers={{
                // Projects that share a location take turns on each click.
                click: () => onSelect(group[(at + 1) % group.length].id),
                add: (event) => {
                  const marker = event.target as L.Marker;
                  marker
                    .getElement()
                    ?.setAttribute("aria-label", markerLabel(group));
                },
              }}
            >
              {/* With every project in view, a label would cover its neighbours. */}
              {active && focusId && (
                <Tooltip
                  permanent
                  direction="top"
                  offset={[0, -50]}
                  opacity={1}
                  className="oaktime-pin-label"
                >
                  <strong>{active.title}</strong>
                  <span>{cityLabel(active.city, locale)}</span>
                </Tooltip>
              )}
            </Marker>
          );
        })}
      </MapContainer>
      {tileError && (
        <p role="status" className="map-error">
          {t(
            "Map tiles are unavailable. Browse the project list to explore our work.",
            "地图暂时无法加载，请通过案例列表浏览我们的作品。",
            "地圖暫時無法加載，請通過案例列表瀏覽我們的作品。",
          )}
        </p>
      )}
    </>
  );
}
