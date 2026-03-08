"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { IRAQ_GOVERNORATES } from "@/data/iraq-shipping";
import { reverseGeocodeIraq } from "@/lib/reverse-geocode";
import { useLocale } from "./LocaleProvider";

const DEFAULT_CENTER: [number, number] = [33.3152, 44.3661]; // Baghdad

/** Fixes blank/mis-sized tiles by invalidating map size after modal is visible */
function MapSizeFix() {
  const map = useMap();
  const didFix = useRef(false);
  useEffect(() => {
    if (didFix.current) return;
    didFix.current = true;
    const t = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

/** Ensures map dragging is enabled (pan with mouse/touch) */
function MapDragEnable() {
  const map = useMap();
  useEffect(() => {
    map.dragging.enable();
  }, [map]);
  return null;
}

/** Zoom control (+ / -) — added with high z-index so it stays visible */
function MapZoomControl() {
  const map = useMap();
  useEffect(() => {
    const ctrl = L.control.zoom({ position: "topright" });
    ctrl.addTo(map);
    const el = (ctrl as unknown as { _container?: HTMLElement })._container;
    if (el) el.style.zIndex = "9999";
    return () => {
      ctrl.remove();
    };
  }, [map]);
  return null;
}

/** Flies map to given coords when set (e.g. after geolocation) */
function FlyToPosition({
  flyToCoords,
  onDone,
}: {
  flyToCoords: [number, number] | null;
  onDone: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!flyToCoords) return;
    map.flyTo(flyToCoords, 16);
    onDone();
  }, [flyToCoords, map, onDone]);
  return null;
}

function LocationMarker({
  position,
  setPosition,
}: {
  position: [number, number] | null;
  setPosition: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng.lat, e.latlng.lng);
    },
  });
  if (!position) return null;
  return (
    <Marker
      position={position}
      icon={L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      })}
    />
  );
}

export type MapPickerLocationDetails = {
  addressDescription?: string;
  governorateId?: string;
  districtId?: string;
};

type MapPickerModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: (lat: number, lng: number, details?: MapPickerLocationDetails) => void;
  initialLat?: number | null;
  initialLng?: number | null;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

export function MapPickerModal({
  open,
  onClose,
  onConfirm,
  initialLat,
  initialLng,
  title = "Choose location",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
}: MapPickerModalProps) {
  const { t, locale } = useLocale();
  const [position, setPosition] = useState<[number, number] | null>(() => {
    if (initialLat != null && initialLng != null && Number.isFinite(initialLat) && Number.isFinite(initialLng)) {
      return [initialLat, initialLng];
    }
    return null;
  });
  const [mapKey, setMapKey] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [flyToCoords, setFlyToCoords] = useState<[number, number] | null>(null);
  const clearFlyTo = useCallback(() => setFlyToCoords(null), []);
  const [modalPosition, setModalPosition] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ startX: number; startY: number; posX: number; posY: number } | null>(null);

  useEffect(() => {
    if (open) setModalPosition({ x: 0, y: 0 });
  }, [open]);

  useEffect(() => {
    if (open) {
      setMapKey((k) => k + 1);
      const id = requestAnimationFrame(() => setMapReady(true));
      return () => cancelAnimationFrame(id);
    }
    setMapReady(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (initialLat != null && initialLng != null && Number.isFinite(initialLat) && Number.isFinite(initialLng)) {
      setPosition([initialLat, initialLng]);
    } else {
      setPosition(null);
    }
  }, [open, initialLat, initialLng]);

  const handleSetPosition = useCallback((lat: number, lng: number) => {
    setPosition([lat, lng]);
    setGeoError(null);
  }, []);

  const handleUseMyLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError(t("locationUnavailable"));
      return;
    }
    setGeoError(null);
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition([lat, lng]);
        setFlyToCoords([lat, lng]);
        setGeoLoading(false);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === 1) setGeoError(t("locationDenied"));
        else if (err.code === 2) setGeoError(t("locationUnavailable"));
        else if (err.code === 3) setGeoError(t("locationTimeout"));
        else setGeoError(t("locationError"));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [t]);

  const handleConfirm = useCallback(async () => {
    if (!position) return;
    setConfirmLoading(true);
    setGeoError(null);
    try {
      const details = await reverseGeocodeIraq(position[0], position[1], IRAQ_GOVERNORATES, { lang: locale });
      onConfirm(position[0], position[1], {
        addressDescription: details.addressDescription,
        governorateId: details.governorateId,
        districtId: details.districtId,
      });
      onClose();
    } catch {
      onConfirm(position[0], position[1], {
        addressDescription: `${position[0].toFixed(5)}, ${position[1].toFixed(5)}`,
      });
      onClose();
    } finally {
      setConfirmLoading(false);
    }
  }, [position, onConfirm, onClose]);

  const onHeaderPointerDown = useCallback(
    (clientX: number, clientY: number) => {
      dragStartRef.current = {
        startX: clientX,
        startY: clientY,
        posX: modalPosition.x,
        posY: modalPosition.y,
      };
      const onMove = (e: MouseEvent) => {
        const s = dragStartRef.current;
        if (!s) return;
        setModalPosition({
          x: s.posX + (e.clientX - s.startX),
          y: s.posY + (e.clientY - s.startY),
        });
      };
      const onTouchMove = (e: TouchEvent) => {
        if (!e.changedTouches.length) return;
        const s = dragStartRef.current;
        if (!s) return;
        const t = e.changedTouches[0];
        setModalPosition({
          x: s.posX + (t.clientX - s.startX),
          y: s.posY + (t.clientY - s.startY),
        });
      };
      const onUp = () => {
        dragStartRef.current = null;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("touchmove", onTouchMove, { capture: true });
        window.removeEventListener("touchend", onUp, { capture: true });
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      window.addEventListener("touchmove", onTouchMove, { capture: true });
      window.addEventListener("touchend", onUp, { capture: true });
    },
    [modalPosition.x, modalPosition.y]
  );

  const modalContent = !open ? null : (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="relative z-[10000] flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-xl"
        style={{ transform: `translate(${modalPosition.x}px, ${modalPosition.y}px)` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          id="map-picker-modal-header"
          className="flex cursor-grab active:cursor-grabbing items-center justify-between border-b border-[rgb(var(--border))] px-4 py-3 select-none"
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            e.preventDefault();
            onHeaderPointerDown(e.clientX, e.clientY);
          }}
          onTouchStart={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            if (e.changedTouches[0]) {
              e.preventDefault();
              onHeaderPointerDown(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={t("mapDragToMove")}
        >
          <h2 className="text-base font-semibold text-[rgb(var(--text))]">{title}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={geoLoading}
              className="flex items-center gap-1.5 rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
              aria-label={t("useMyLocation")}
            >
              {geoLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[rgb(var(--border))] border-t-[rgb(var(--primary))]" />
              ) : (
                <svg className="h-4 w-4 text-[rgb(var(--primary))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
              <span>{t("useMyLocation")}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/20 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
              aria-label="Close"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        {geoError && (
          <div className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--destructive))]/10 px-4 py-2 text-[0.8125rem] text-[rgb(var(--destructive))]">
            {geoError}
          </div>
        )}
        <div className="relative z-0 min-h-[300px] flex-1 overflow-visible rounded-b-lg w-full" style={{ minHeight: "300px" }}>
          {mapReady && (
          <MapContainer
            key={mapKey}
            center={position ?? DEFAULT_CENTER}
            zoom={position ? 16 : 10}
            className="h-[300px] w-full relative z-0 [&_.leaflet-control-zoom]:!z-[9999]"
            style={{ height: "300px", width: "100%" }}
            scrollWheelZoom
            zoomControl={false}
            dragging={true}
          >
            <MapSizeFix />
            <MapDragEnable />
            <MapZoomControl />
            <FlyToPosition flyToCoords={flyToCoords} onDone={clearFlyTo} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker position={position} setPosition={handleSetPosition} />
          </MapContainer>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-[rgb(var(--border))] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!position || confirmLoading}
            className="rounded border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 hover:text-white disabled:border-[rgb(var(--border))] disabled:bg-[rgb(var(--muted))]/30 disabled:text-[rgb(var(--muted))]"
          >
            {confirmLoading ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ...
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}
