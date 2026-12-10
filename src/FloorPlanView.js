import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
    IconSearch,
    IconHistory,
    IconMapPin,
    IconClock,
    IconBatteryCharging,
    IconCalendarEvent,
    IconDeviceImac,
    IconActivity,
    IconCircleCheck,
    IconBed,
    IconClipboardCheck,
    IconWifiOff,
    IconBoxModel,
    IconLayout2,
    IconZoomIn,
    IconZoomOut,
    IconX
} from "@tabler/icons-react";
import infusionPumpImg from "./infusion-pump.jpg";

function IconMovingMonitor(props) {
    const size = props.size || 16;
    const stroke = props.stroke || 2;
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={props.style}
            aria-hidden="true"
        >
            <rect x="2.5" y="3.5" width="19" height="13.5" rx="2.2" />
            <path d="M6.2 10.5h2.3l1.4-3.3 2.1 6.6 1.7-3.3h4.1" />
            <path d="M9.5 17v3.2" />
            <path d="M14.5 17v3.2" />
            <path d="M7.2 20.2h9.6" />
        </svg>
    );
}

const CANONICAL_STATUS_LIST = [
    {
        key: "ready",
        label: "พร้อมใช้",
        meaning: "ตรวจสอบแล้ว หยิบไปใช้ได้",
        trigger: "เครื่องอยู่บนชั้นพร้อมใช้หรือ Sub-stock หลังผ่านการตรวจสอบ",
        color: "#00875A",
        icon: IconCircleCheck
    },
    {
        key: "bedside",
        label: "กำลังใช้งาน (ข้างเตียง)",
        meaning: "กำลังใช้กับผู้ป่วย",
        trigger: "เครื่องเข้าห้องผู้ป่วย",
        color: "#0065A3",
        icon: IconBed
    },
    {
        key: "moving",
        label: "กำลังใช้งาน (ระหว่างเคลื่อนย้าย)",
        meaning: "ยังใช้กับผู้ป่วยอยู่ แต่กำลังเคลื่อนที่",
        trigger: "ผู้ป่วยไปทำหัตถการหรือย้ายห้องพร้อมเครื่อง",
        color: "#2589C9",
        icon: IconMovingMonitor
    },
    {
        key: "waiting",
        label: "รอตรวจสอบ",
        meaning: "ใช้เสร็จแล้ว รอฝ่าย Biomedical Engineering ตรวจ",
        trigger: "เครื่องเข้าโซนรับคืน",
        color: "#A64D85",
        icon: IconClock
    },
    {
        key: "checking",
        label: "กำลังตรวจสอบ",
        meaning: "อยู่ระหว่างตรวจและรีเซ็ต",
        trigger: "เครื่องอยู่ที่จุดตรวจสอบ",
        color: "#C98200",
        icon: IconClipboardCheck
    },
    {
        key: "offline",
        label: "ไม่พบสัญญาณ",
        meaning: "ระบบไม่ได้ยินสัญญาณจาก Tag",
        trigger: "ออกนอกอาคาร แบตเตอรี่หมด Tag หลุด หรืออยู่ในจุดอับสัญญาณ",
        color: "#64748B",
        icon: IconWifiOff
    }
];

const FALLBACK_STATUS = CANONICAL_STATUS_LIST[0];

const SHARED_STATUS_COORDS = {
    readyMain: { x: 15.0, y: 29.0 },
    readySubstock: { x: 15.0, y: 78.0 },
    bedsideSlots: [
        { x: 35.75, y: 34.0 },
        { x: 53.25, y: 34.0 },
        { x: 70.75, y: 34.0 },
        { x: 84.5, y: 34.0 }
    ],
    movingCorridor: [
        { x: 68.0, y: 49.0 },
        { x: 74.5, y: 49.0 },
        { x: 80.5, y: 49.0 },
        { x: 85.0, y: 49.0 }
    ],
    waitingZone: { x: 38.5, y: 78.0 },
    checkingZone: { x: 75.5, y: 78.0 },
    offlineZone: { x: 88.8, y: 47.5 }
};

const SUPPLEMENTAL_ROOM_DEVICES = [
    {
        id: "MED-103",
        markerNo: 3,
        name: "Infusion Pump",
        model: "Terumo TE-LM700",
        building: "อาคาร A",
        floor: "ชั้น 2",
        department: "หอผู้ป่วย ICU",
        statusKey: "moving",
        statusText: "กำลังใช้งาน (ระหว่างเคลื่อนย้าย)",
        currentLocation: "อาคาร A · ชั้น 2 · ทางเดินเชื่อมหอผู้ป่วย ICU",
        zoneLabel: "ทางเดินเชื่อมหอผู้ป่วย ICU",
        zoneDuration: "25 นาที",
        battery: "84%",
        pmDate: "18 ม.ค. 2570",
        x: 54,
        y: 50,
        history: [
            { time: "10:30 น.", detail: "ผู้ป่วยกำลังย้ายห้องพร้อมเครื่องบนทางเดินเชื่อมหอผู้ป่วย ICU อาคาร A ชั้น 2" }
        ]
    },
    {
        id: "MED-104",
        markerNo: 4,
        name: "Infusion Pump",
        model: "B.Braun Infusomat Space",
        building: "อาคาร A",
        floor: "ชั้น 2",
        department: "หอผู้ป่วยอายุรกรรม",
        statusKey: "waiting",
        statusText: "รอตรวจสอบ",
        currentLocation: "อาคาร A · ชั้น 2 · โซนรับคืนอุปกรณ์",
        zoneLabel: "โซนรับคืนอุปกรณ์",
        zoneDuration: "1 ชม. 10 นาที",
        battery: "58%",
        pmDate: "15 ธ.ค. 2569",
        x: 38,
        y: 74,
        history: [
            { time: "09:45 น.", detail: "ใช้เสร็จแล้ว เข้าโซนรับคืนอุปกรณ์ รอฝ่าย Biomedical Engineering ตรวจ" }
        ]
    },
    {
        id: "MED-203",
        markerNo: 3,
        name: "Infusion Pump",
        model: "B.Braun Infusomat Space",
        building: "อาคาร B",
        floor: "ชั้น 1",
        department: "หอผู้ป่วย ICU",
        statusKey: "bedside",
        statusText: "กำลังใช้งาน (ข้างเตียง)",
        currentLocation: "อาคาร B · ชั้น 1 · ห้องผู้ป่วยใน · เตียง 2",
        zoneLabel: "ห้องผู้ป่วยใน · เตียง 2",
        zoneDuration: "4 ชม. 05 นาที",
        battery: "87%",
        pmDate: "12 ธ.ค. 2569",
        x: 48,
        y: 22,
        history: [
            { time: "06:50 น.", detail: "เครื่องเข้าห้องผู้ป่วย ข้างเตียง 2 เริ่มใช้งานกับผู้ป่วย (ใกล้ครบกำหนดรอบ PM 12 ธ.ค. 2569)" }
        ]
    },
    {
        id: "MED-204",
        markerNo: 4,
        name: "Infusion Pump",
        model: "Terumo TE-LM700",
        building: "อาคาร B",
        floor: "ชั้น 1",
        department: "หอผู้ป่วยศัลยกรรม",
        statusKey: "ready",
        statusText: "พร้อมใช้",
        currentLocation: "อาคาร B · ชั้น 1 · จุด Sub-stock ศัลยกรรม",
        zoneLabel: "จุด Sub-stock ศัลยกรรม",
        zoneDuration: "2 ชม. 15 นาที",
        battery: "100%",
        pmDate: "28 ม.ค. 2570",
        x: 16,
        y: 71,
        history: [
            { time: "08:30 น.", detail: "ผ่านการตรวจสอบ ชาร์จแบตเตอรี่เต็ม 100% และจัดเก็บที่จุด Sub-stock ศัลยกรรม" }
        ]
    },
    {
        id: "MED-301",
        markerNo: 1,
        name: "Infusion Pump",
        model: "Terumo TE-LM700",
        building: "อาคาร B",
        floor: "ชั้น 2",
        department: "หอผู้ป่วยอายุรกรรม",
        statusKey: "ready",
        statusText: "พร้อมใช้",
        currentLocation: "อาคาร B · ชั้น 2 · ชั้นอุปกรณ์พร้อมใช้",
        zoneLabel: "ชั้นอุปกรณ์พร้อมใช้",
        zoneDuration: "5 ชม. 20 นาที",
        battery: "100%",
        pmDate: "10 มี.ค. 2570",
        x: 16,
        y: 26,
        history: [
            { time: "08:00 น.", detail: "ผ่านการตรวจสอบแล้ว ชาร์จแบตเตอรี่เต็ม 100% อยู่บนชั้นอุปกรณ์พร้อมใช้ อาคาร B ชั้น 2" }
        ]
    },
    {
        id: "MED-302",
        markerNo: 2,
        name: "Infusion Pump",
        model: "B.Braun Infusomat Space",
        building: "อาคาร B",
        floor: "ชั้น 2",
        department: "หอผู้ป่วยอายุรกรรม",
        statusKey: "bedside",
        statusText: "กำลังใช้งาน (ข้างเตียง)",
        currentLocation: "อาคาร B · ชั้น 2 · ห้องผู้ป่วยใน · เตียง 1",
        zoneLabel: "ห้องผู้ป่วยใน · เตียง 1",
        zoneDuration: "2 ชม. 40 นาที",
        battery: "85%",
        pmDate: "18 ธ.ค. 2569",
        x: 33,
        y: 22,
        history: [
            { time: "08:15 น.", detail: "เครื่องเข้าห้องผู้ป่วย ข้างเตียง 1 ใช้งานข้างเตียงกับผู้ป่วย" }
        ]
    },
    {
        id: "MED-303",
        markerNo: 3,
        name: "Infusion Pump",
        model: "Terumo TE-LM700",
        building: "อาคาร B",
        floor: "ชั้น 2",
        department: "หอผู้ป่วยศัลยกรรม",
        statusKey: "checking",
        statusText: "กำลังตรวจสอบ",
        currentLocation: "อาคาร B · ชั้น 2 · จุดตรวจสอบอุปกรณ์",
        zoneLabel: "จุดตรวจสอบอุปกรณ์",
        zoneDuration: "35 นาที",
        battery: "72%",
        pmDate: "25 ม.ค. 2570",
        x: 74,
        y: 74,
        history: [
            { time: "10:20 น.", detail: "อยู่ที่จุดตรวจสอบ อยู่ระหว่างตรวจและรีเซ็ตระบบ" }
        ]
    }
];

class SceneErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, message: "" };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            message: error?.message || "ไม่สามารถแสดงผลโมเดล 3 มิติได้ในขณะนี้"
        };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="floorplan-empty" role="alert">
                    <div>
                        <strong>ไม่สามารถโหลดมุมมอง 3 มิติได้</strong>
                        <p style={{ margin: "6px 0 0", fontSize: "12px" }}>{this.state.message}</p>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

function normalizeStatusKey(statusKey, statusText = "") {
    const k = String(statusKey || "").trim().toLowerCase();
    const t = String(statusText || "").trim();
    if (k === "ready" || t.includes("พร้อมใช้") || t.includes("พร้อมใช้งาน")) return "ready";
    if (k === "bedside" || t.includes("ข้างเตียง")) return "bedside";
    if (k === "moving" || t.includes("เคลื่อนย้าย")) return "moving";
    if (k === "waiting" || t.includes("รอตรวจสอบ")) return "waiting";
    if (k === "checking" || t.includes("กำลังตรวจสอบ")) return "checking";
    if (k === "offline" || t.includes("ไม่พบสัญญาณ")) return "offline";
    return "ready";
}

function getStatusMeta(statusList, statusKey, statusText = "") {
    const resolvedKey = normalizeStatusKey(statusKey, statusText);
    const canonical =
        CANONICAL_STATUS_LIST.find((item) => item.key === resolvedKey) || FALLBACK_STATUS;
    const list = Array.isArray(statusList) ? statusList : [];
    const custom = list.find(
        (item) => item && normalizeStatusKey(item.key, item.label) === resolvedKey
    );

    return {
        ...canonical,
        ...(custom || {}),
        key: canonical.key,
        label: canonical.label,
        meaning: canonical.meaning,
        trigger: canonical.trigger,
        color: (custom && custom.color) || canonical.color,
        icon: canonical.icon || (custom && custom.icon)
    };
}

function extractBedSlotIndex(device, fallbackIndex = 0) {
    const text = `${device?.zoneLabel || ""} ${device?.currentLocation || ""}`;
    const match = text.match(/เตียง\s*0*([1-4])/);
    if (match) {
        return Math.max(0, Math.min(3, parseInt(match[1], 10) - 1));
    }
    return fallbackIndex % SHARED_STATUS_COORDS.bedsideSlots.length;
}

function resolveStatusAlignedCoords(device, statusKey, indexInFloor = 0) {
    if (statusKey === "ready") {
        const isSubStock =
            String(device?.zoneLabel || device?.currentLocation || "").includes("Sub-stock") ||
            indexInFloor % 2 === 1;
        const base = isSubStock ? SHARED_STATUS_COORDS.readySubstock : SHARED_STATUS_COORDS.readyMain;
        const offsetX = ((indexInFloor % 3) - 1) * 2.8;
        return {
            x: Math.min(22.5, Math.max(9.5, base.x + offsetX)),
            y: base.y
        };
    }

    if (statusKey === "bedside") {
        const bedIdx = extractBedSlotIndex(device, indexInFloor);
        const slot = SHARED_STATUS_COORDS.bedsideSlots[bedIdx];
        return { x: slot.x, y: slot.y };
    }

    if (statusKey === "moving") {
        const slot = SHARED_STATUS_COORDS.movingCorridor[indexInFloor % SHARED_STATUS_COORDS.movingCorridor.length];
        return { x: slot.x, y: slot.y };
    }

    if (statusKey === "waiting") {
        const jitterX = ((indexInFloor % 3) - 1) * 3.6;
        return {
            x: Math.min(55.0, Math.max(30.5, SHARED_STATUS_COORDS.waitingZone.x + jitterX)),
            y: SHARED_STATUS_COORDS.waitingZone.y
        };
    }

    if (statusKey === "checking") {
        const jitterX = ((indexInFloor % 3) - 1) * 3.6;
        return {
            x: Math.min(88.0, Math.max(65.0, SHARED_STATUS_COORDS.checkingZone.x + jitterX)),
            y: SHARED_STATUS_COORDS.checkingZone.y
        };
    }

    return {
        x: SHARED_STATUS_COORDS.offlineZone.x,
        y: Math.min(56, Math.max(44, SHARED_STATUS_COORDS.offlineZone.y + (((indexInFloor % 3) - 1) * 4)))
    };
}

function renderLocationLines(locText) {
    const raw = String(locText || "").trim();
    if (!raw) return null;

    const normalized = raw.replace(/\s*·\s*/g, " ");
    const buildingFloorMatch = normalized.match(/^(อาคาร\s*[A-Za-zก-ฮ0-9]+\s+ชั้น\s*[A-Za-zก-ฮ0-9]+)\s+(.+)$/);

    if (buildingFloorMatch) {
        return (
            <span className="spec-multiline-value">
                <span>{buildingFloorMatch[1].trim()}</span>
                <span>{buildingFloorMatch[2].trim()}</span>
            </span>
        );
    }

    const parts = raw.split("·").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
        return (
            <span className="spec-multiline-value">
                <span>{`${parts[0]} ${parts[1]}`.trim()}</span>
                <span>{parts.slice(2).join(" · ").trim() || parts[1].trim()}</span>
            </span>
        );
    }

    return <span className="spec-single-line">{raw}</span>;
}

function PatientBedSvgGroup({ x, y, bedNumber }) {
    const w = 84;
    const h = 56;
    const left = x - w / 2;
    const top = y - h / 2;
    return (
        <g className="patient-bed-group">
            <rect x={left} y={top} width={w} height={h} rx="7" className="bed-frame-rect" />
            <rect x={left + 5} y={top + 17} width={w - 10} height={h - 21} rx="5" className="bed-blanket-rect" />
            <rect x={left + 17} y={top + 5} width={w - 34} height="10.5" rx="3" className="bed-pillow-rect" />
            <text x={x} y={y + 11} textAnchor="middle" className="bed-number-text">
                {bedNumber}
            </text>
        </g>
    );
}

function DoorOpening2DSvg({ x1, y1, x2, y2 }) {
    return (
        <g className="room-door-opening">
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="room-door-gap" />
        </g>
    );
}

function FloorPlan2DStage({
    buildingTitle,
    floorLabel,
    devices,
    selectedDeviceId,
    onSelectDevice,
    statusList,
    compact = false,
    showFloorHeader = false
}) {
    return (
        <div className={`floorplan-floor-block ${showFloorHeader ? "is-stacked" : ""}`}>
            {showFloorHeader && (
                <div className="floorplan-floor-header">
                    <div className="floorplan-floor-title-stack">
                        <span className="floorplan-floor-pill">{floorLabel}</span>
                    </div>
                    <small className="floorplan-floor-count">{devices.length} เครื่อง</small>
                </div>
            )}

            <div className="floorplan-stage">
                <svg className="floorplan-svg" viewBox="0 0 800 460" aria-hidden="true">
                    <rect x="24" y="20" width="752" height="420" rx="8" className="room-outer" />

                    <rect x="216" y="206" width="558" height="48" className="corridor-path-rect" />
                    <line x1="228" y1="230" x2="254" y2="230" className="corridor-center-line" strokeDasharray="8 6" />
                    <line x1="442" y1="230" x2="758" y2="230" className="corridor-center-line" strokeDasharray="10 8" />
                    <text x="348" y="234" textAnchor="middle" className="corridor-label-text">
                        ทางเดินหลักหอผู้ป่วย (Corridor)
                    </text>

                    <rect x="24" y="20" width="192" height="200" className="room-wall" />
                    <rect x="24" y="220" width="192" height="220" className="room-wall" />

                    <g>
                        <rect x="32" y="32" width="176" height="28" rx="7" className="room-shelf-tag-bg" />
                        <text x="120" y="50" textAnchor="middle" className="room-shelf-text">
                            ชั้นอุปกรณ์พร้อมใช้ (Ready)
                        </text>
                    </g>

                    <g>
                        <rect x="34" y="266" width="172" height="28" rx="7" className="room-shelf-tag-bg" />
                        <text x="120" y="284" textAnchor="middle" className="room-shelf-text">
                            จุด Sub-stock อุปกรณ์
                        </text>
                    </g>

                    <rect x="216" y="20" width="560" height="186" className="room-wall patient-ward-rect" />
                    <line x1="356" y1="48" x2="356" y2="206" className="room-partition-line" />
                    <line x1="496" y1="48" x2="496" y2="206" className="room-partition-line" />
                    <line x1="636" y1="48" x2="636" y2="206" className="room-partition-line" />
                    <DoorOpening2DSvg x1={261} y1={206} x2={311} y2={206} />
                    <DoorOpening2DSvg x1={401} y1={206} x2={451} y2={206} />
                    <DoorOpening2DSvg x1={541} y1={206} x2={591} y2={206} />
                    <DoorOpening2DSvg x1={681} y1={206} x2={731} y2={206} />

                    <text x="496" y="38" textAnchor="middle" className="ward-header-text">
                        ห้องผู้ป่วยใน · เตียงผู้ป่วยข้างเตียง (Bedside)
                    </text>

                    <PatientBedSvgGroup x={286} y={92} bedNumber="1" />
                    <PatientBedSvgGroup x={426} y={92} bedNumber="2" />
                    <PatientBedSvgGroup x={566} y={92} bedNumber="3" />
                    <PatientBedSvgGroup x={706} y={92} bedNumber="4" />

                    <rect x="216" y="254" width="275" height="186" className="room-wall" />
                    <DoorOpening2DSvg x1={325} y1={254} x2={385} y2={254} />
                    <rect x="230" y="278" width="182" height="26" rx="7" className="zone-tag-waiting" />
                    <text x="321" y="295" textAnchor="middle" className="zone-tag-text">
                        โซนรับคืน (รอตรวจสอบ)
                    </text>

                    <rect x="491" y="254" width="285" height="186" className="room-wall" />
                    <DoorOpening2DSvg x1={600} y1={254} x2={660} y2={254} />
                    <rect x="506" y="278" width="182" height="26" rx="7" className="zone-tag-checking" />
                    <text x="597" y="295" textAnchor="middle" className="zone-tag-text">
                        จุดตรวจสอบ (กำลังตรวจสอบ)
                    </text>

                    <DoorOpening2DSvg x1={216} y1={95} x2={216} y2={145} />
                    <DoorOpening2DSvg x1={216} y1={305} x2={216} y2={355} />
                </svg>

                {devices.map((device, idx) => {
                    const statusMeta = getStatusMeta(statusList, device.statusKey, device.statusText);
                    const Icon = statusMeta.icon || IconActivity;
                    const isSelected = device.id === selectedDeviceId;
                    const coords = resolveStatusAlignedCoords(device, statusMeta.key, idx);
                    const finalX = Math.min(91.5, Math.max(9.5, coords.x));
                    const finalY = Math.min(82.0, Math.max(18.0, coords.y));

                    return (
                        <button
                            type="button"
                            key={`${buildingTitle}-${floorLabel}-${device.id}`}
                            className={`map-pin ${compact ? "is-compact" : ""} ${isSelected ? "is-selected" : ""}`}
                            style={{
                                left: `${finalX}%`,
                                top: `${finalY}%`,
                                "--pin-color": statusMeta.color
                            }}
                            onClick={() => onSelectDevice(device.id)}
                        >
                            <span className="pin-badge">{device.markerNo}</span>
                            <span className="pin-circle">
                                <Icon size={compact ? 14 : 18} stroke={2.35} />
                            </span>
                            <span className="pin-card">
                                <strong>{device.id}</strong>
                                <small>{statusMeta.label}</small>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function SingleFloorPlan2DBox({
    buildingTitle,
    devices,
    selectedDeviceId,
    onSelectDevice,
    floorName,
    statusList
}) {
    const isAllFloors = floorName === "ทุกชั้น";
    const floorsToRender = isAllFloors ? ["ชั้น 1", "ชั้น 2"] : [floorName];

    return (
        <div className="floorplan-split-card">
            <div className="floorplan-topbar">
                <div>
                    <span className="floorplan-badge">2D · {buildingTitle}</span>
                </div>
                <span className="floorplan-count-pill">{devices.length} รายการ</span>
            </div>

            <div className={`floorplan-canvas ${isAllFloors ? "is-all-floors" : ""}`}>
                {!isAllFloors && (
                    <div className="floorplan-building-tag">
                        <div>{buildingTitle} · {floorName}</div>
                    </div>
                )}

                <div className="floorplan-floors-stack">
                    {floorsToRender.map((fl) => (
                        <FloorPlan2DStage
                            key={`${buildingTitle}-${fl}`}
                            buildingTitle={buildingTitle}
                            floorLabel={fl}
                            devices={devices.filter((d) => d.floor === fl)}
                            selectedDeviceId={selectedDeviceId}
                            onSelectDevice={onSelectDevice}
                            statusList={statusList}
                            compact={isAllFloors}
                            showFloorHeader={isAllFloors}
                        />
                    ))}
                </div>

                {devices.length === 0 && (
                    <div className="floorplan-empty">
                        ไม่พบอุปกรณ์ใน {buildingTitle} ตามตัวกรองที่เลือก
                    </div>
                )}
            </div>
        </div>
    );
}

function FloorPlan2DCanvas({
    devices,
    selectedDeviceId,
    onSelectDevice,
    buildingName,
    floorName,
    statusList
}) {
    const safeDevices = Array.isArray(devices) ? devices : [];
    const isAllBuildings = buildingName === "ทุกอาคาร";

    if (isAllBuildings) {
        const buildingADevices = safeDevices.filter((d) => d.building === "อาคาร A");
        const buildingBDevices = safeDevices.filter((d) => d.building === "อาคาร B");
        const floorsToRender = floorName === "ทุกชั้น" ? ["ชั้น 1", "ชั้น 2"] : [floorName];

        return (
            <div className="floorplan-box">
                <div className="floorplan-topbar">
                    <div>
                        <span className="floorplan-badge">2D · แยก อาคาร A และ อาคาร B</span>
                    </div>
                    <span className="floorplan-count-pill">{safeDevices.length} รายการ</span>
                </div>

                <div className="floorplan-canvas is-all-buildings">
                    <div className="floorplan-unified-buildings">
                        {[
                            { title: "อาคาร A", list: buildingADevices },
                            { title: "อาคาร B", list: buildingBDevices }
                        ].map((bldg) => (
                            <div key={bldg.title} className="floorplan-unified-bldg-col">
                                <div className="floorplan-outer-bldg-header">
                                    <span className="floorplan-outer-bldg-title">{bldg.title}</span>
                                    <span className="floorplan-outer-bldg-count">{bldg.list.length} รายการ</span>
                                </div>
                                <div className="floorplan-floors-stack">
                                    {floorsToRender.map((fl) => (
                                        <div key={`${bldg.title}-${fl}`} className="floorplan-inner-floor-card">
                                            {floorsToRender.length > 1 && (
                                                <div className="floorplan-floor-header">
                                                    <span className="floorplan-floor-pill">{fl}</span>
                                                </div>
                                            )}
                                            <FloorPlan2DStage
                                                buildingTitle={bldg.title}
                                                floorLabel={fl}
                                                devices={bldg.list.filter((d) => d.floor === fl)}
                                                selectedDeviceId={selectedDeviceId}
                                                onSelectDevice={onSelectDevice}
                                                statusList={statusList}
                                                compact
                                                showFloorHeader={false}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {safeDevices.length === 0 && (
                        <div className="floorplan-empty">
                            ไม่พบอุปกรณ์ตามตัวกรองที่เลือก
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="floorplan-box">
            <SingleFloorPlan2DBox
                buildingTitle={buildingName}
                devices={safeDevices}
                selectedDeviceId={selectedDeviceId}
                onSelectDevice={onSelectDevice}
                floorName={floorName}
                statusList={statusList}
            />
        </div>
    );
}

function x2dTo3d(x2d) {
    return -7.75 + ((x2d - 24.0) / 752.0) * 15.5;
}

function z2dTo3d(y2d) {
    return -2.70 + ((y2d - 20.0) / 420.0) * 5.4;
}

function mapPercentToFloorCoords(xPct, yPct) {
    const rawX = Number(xPct);
    const rawY = Number(yPct);
    const pctX = Number.isFinite(rawX) ? Math.min(95, Math.max(5, rawX)) : 50;
    const pctY = Number.isFinite(rawY) ? Math.min(95, Math.max(5, rawY)) : 50;
    const x2d = 24 + (pctX / 100) * 752;
    const y2d = 20 + (pctY / 100) * 420;
    return { localX: x2dTo3d(x2d), localZ: z2dTo3d(y2d) };
}

function DoorOpening3D({ position, length = 0.64, axis = "x" }) {
    const isAlongX = axis === "x";
    return (
        <group position={position}>
            <mesh position={[0, 0.012, 0]}>
                <boxGeometry args={isAlongX ? [length, 0.022, 0.12] : [0.12, 0.022, length]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
            </mesh>
        </group>
    );
}

function EquipmentShelf3D({ x, z, width = 1.65, depth = 0.42, accentColor = "#00875A", frameMaterial }) {
    return (
        <group position={[x, 0.09, z]}>
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
                <boxGeometry args={[width, 0.04, depth]} />
                {frameMaterial}
            </mesh>
            <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
                <boxGeometry args={[width, 0.04, depth]} />
                {frameMaterial}
            </mesh>
            <mesh position={[0, 0.545, depth / 2 - 0.015]}>
                <boxGeometry args={[width * 0.92, 0.025, 0.02]} />
                <meshStandardMaterial color={accentColor} roughness={0.4} />
            </mesh>
            {[-1, 1].map((sx) =>
                [-1, 1].map((sz) => (
                    <mesh
                        key={`post-${sx}-${sz}`}
                        position={[sx * (width / 2 - 0.04), 0.28, sz * (depth / 2 - 0.04)]}
                    >
                        <boxGeometry args={[0.035, 0.56, 0.035]} />
                        <meshStandardMaterial color="#64748b" roughness={0.5} />
                    </mesh>
                ))
            )}
        </group>
    );
}

function PatientBed3D({ x, z, isHighlighted = false }) {
    return (
        <group position={[x, 0.09, z]}>
            <mesh position={[0, 0.14, 0]} castShadow>
                <boxGeometry args={[0.95, 0.12, 1.55]} />
                <meshStandardMaterial color={isHighlighted ? "#dbeafe" : "#f1f5f9"} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.24, 0.12]} castShadow>
                <boxGeometry args={[0.84, 0.1, 1.05]} />
                <meshStandardMaterial color={isHighlighted ? "#2563eb" : "#60a5fa"} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.25, -0.52]} castShadow>
                <boxGeometry args={[0.62, 0.08, 0.3]} />
                <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.36, -0.72]} castShadow>
                <boxGeometry args={[0.98, 0.36, 0.08]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
            </mesh>
        </group>
    );
}

function InfusionPumpUnit3D({ x, z, color, isSelected, onSelect }) {
    const unitScale = isSelected ? 1.48 : 1.32;
    return (
        <group
            position={[x, 0.09, z]}
            scale={unitScale}
            onClick={(event) => {
                event.stopPropagation();
                if (onSelect) onSelect();
            }}
        >
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3, isSelected ? 0.46 : 0.4, 28]} />
                <meshBasicMaterial color={color} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.035, 0]}>
                <cylinderGeometry args={[0.18, 0.21, 0.06, 16]} />
                <meshStandardMaterial color="#64748b" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.62, 12]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.6, 0]}>
                <boxGeometry args={[0.32, 0.34, 0.22]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.66, 0.115]}>
                <boxGeometry args={[0.22, 0.13, 0.014]} />
                <meshStandardMaterial color="#1e3a8a" roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.52, 0.115]}>
                <boxGeometry args={[0.22, 0.055, 0.014]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[0, 0.94, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.4, 12]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
            </mesh>
        </group>
    );
}

function TreeUnit3D({ x, z, scale = 1 }) {
    return (
        <group position={[x, 0.09, z]} scale={scale}>
            <mesh position={[0, 0.22, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.13, 0.44, 10]} />
                <meshStandardMaterial color="#6d4c3d" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.62, 0]} castShadow>
                <sphereGeometry args={[0.38, 16, 14]} />
                <meshStandardMaterial color="#2e7d32" roughness={0.7} />
            </mesh>
            <mesh position={[0.16, 0.54, 0.12]} castShadow>
                <sphereGeometry args={[0.27, 14, 12]} />
                <meshStandardMaterial color="#388e3c" roughness={0.7} />
            </mesh>
            <mesh position={[-0.14, 0.72, -0.08]} castShadow>
                <sphereGeometry args={[0.29, 14, 12]} />
                <meshStandardMaterial color="#43a047" roughness={0.68} />
            </mesh>
        </group>
    );
}

function SingleBuildingStructure({
    buildingTitle,
    xOffset,
    zOffset,
    floorScale,
    devices,
    onSelectDevice,
    statusList,
    stories,
    glassMaterial,
    frameMaterial,
    creamPanelMaterial,
    columnX,
    roomBaysX,
    floorFilter
}) {
    const partitionMaterial = <meshStandardMaterial color="#64748b" roughness={0.55} />;
    const readyZoneMat = <meshStandardMaterial color="#d1fae5" roughness={0.7} />;
    const substockZoneMat = <meshStandardMaterial color="#dcfce7" roughness={0.72} />;
    const bedsideZoneMat = <meshStandardMaterial color="#dbeafe" roughness={0.7} />;
    const corridorMat = <meshStandardMaterial color="#e2e8f0" roughness={0.75} />;
    const waitingZoneMat = <meshStandardMaterial color="#fce7f3" roughness={0.7} />;
    const checkingZoneMat = <meshStandardMaterial color="#fef3c7" roughness={0.7} />;
    const offlineZoneMat = <meshStandardMaterial color="#cbd5e1" roughness={0.75} />;

    const leftX = x2dTo3d(24);
    const wallLeftDivX = x2dTo3d(216);
    const rightX = x2dTo3d(776);

    const topZ = z2dTo3d(20);
    const wardBottomZ = z2dTo3d(206);
    const leftMidZ = z2dTo3d(220);
    const corridorMidZ = z2dTo3d(230);
    const lowerTopZ = z2dTo3d(254);
    const bottomZ = z2dTo3d(440);

    const leftRoomCenterX = (leftX + wallLeftDivX) / 2;
    const leftRoomWidth = Math.abs(wallLeftDivX - leftX);
    const readyTopDepth = Math.abs(leftMidZ - topZ);
    const readyTopCenterZ = (topZ + leftMidZ) / 2;
    const substockDepth = Math.abs(bottomZ - leftMidZ);
    const substockCenterZ = (leftMidZ + bottomZ) / 2;

    const wardWidth = Math.abs(rightX - wallLeftDivX);
    const wardCenterX = (wallLeftDivX + rightX) / 2;
    const wardDepth = Math.abs(wardBottomZ - topZ);
    const wardCenterZ = (topZ + wardBottomZ) / 2;

    const lowerDepth = Math.abs(bottomZ - lowerTopZ);
    const lowerCenterZ = (lowerTopZ + bottomZ) / 2;
    const waitingCenterX = (wallLeftDivX + x2dTo3d(491)) / 2;
    const waitingWidth = Math.abs(x2dTo3d(491) - wallLeftDivX);
    const checkingCenterX = (x2dTo3d(491) + rightX) / 2;
    const checkingWidth = Math.abs(rightX - x2dTo3d(491));

    const wallHeight = 0.96;
    const wallY = 0.09 + wallHeight / 2;

    const vWallSegments = [
        [topZ, z2dTo3d(95)],
        [z2dTo3d(145), z2dTo3d(305)],
        [z2dTo3d(355), bottomZ]
    ];

    const wardBottomSegments = [
        [wallLeftDivX, x2dTo3d(261)],
        [x2dTo3d(311), x2dTo3d(401)],
        [x2dTo3d(451), x2dTo3d(541)],
        [x2dTo3d(591), x2dTo3d(681)],
        [x2dTo3d(731), rightX]
    ];

    const lowerTopSegments = [
        [wallLeftDivX, x2dTo3d(325)],
        [x2dTo3d(385), x2dTo3d(600)],
        [x2dTo3d(660), rightX]
    ];

    return (
        <group position={[xOffset, 0, zOffset]} scale={floorScale}>
            <mesh position={[0, 0.02, 0]} receiveShadow>
                <boxGeometry args={[18.4, 0.14, 9.6]} />
                <meshStandardMaterial color="#d4e2d4" roughness={0.85} />
            </mesh>

            <mesh position={[0, 0.095, 5.2]} receiveShadow>
                <boxGeometry args={[18.2, 0.03, 1.45]} />
                <meshStandardMaterial color="#4b5a6a" roughness={0.78} />
            </mesh>
            {[-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map((dashX) => (
                <mesh key={`dash-${buildingTitle}-${dashX}`} position={[dashX, 0.115, 5.2]}>
                    <boxGeometry args={[1.1, 0.01, 0.08]} />
                    <meshStandardMaterial color="#f8fafc" roughness={0.5} />
                </mesh>
            ))}

            {[-6.5, -3.2, 3.2, 6.5].map((treeX, idx) => (
                <React.Fragment key={`trees-${buildingTitle}-${treeX}`}>
                    <TreeUnit3D x={treeX} z={4.25} scale={idx % 2 === 0 ? 1.02 : 0.92} />
                    <TreeUnit3D x={treeX + 0.8} z={6.25} scale={idx % 2 === 0 ? 0.95 : 1.04} />
                </React.Fragment>
            ))}

            {columnX.map((x) =>
                [-2.6, 0, 2.6].map((z) => (
                    <mesh key={`pier-${buildingTitle}-${x}-${z}`} position={[x, 0.26, z]} castShadow>
                        <boxGeometry args={[0.24, 0.42, 0.24]} />
                        {creamPanelMaterial}
                    </mesh>
                ))
            )}

            <mesh position={[0, 0.48, 0]} castShadow>
                <boxGeometry args={[16.2, 0.2, 5.8]} />
                {frameMaterial}
            </mesh>

            <group position={[-0.75, 0, 3.35]}>
                <mesh position={[0, 0.24, 0.08]}>
                    <boxGeometry args={[2.25, 0.42, 1.3]} />
                    {creamPanelMaterial}
                </mesh>
                {[0, 1, 2, 3, 4].map((step) => (
                    <mesh key={`step-${buildingTitle}-${step}`} position={[0, 0.08 + step * 0.085, 0.9 - step * 0.22]}>
                        <boxGeometry args={[2.08, 0.08, 0.25]} />
                        <meshStandardMaterial color={step % 2 === 0 ? "#efede2" : "#b8c0c8"} />
                    </mesh>
                ))}
                <mesh position={[-1.0, 1.38, 0.7]}>
                    <boxGeometry args={[0.16, 1.85, 0.16]} />
                    {creamPanelMaterial}
                </mesh>
                <mesh position={[1.0, 1.38, 0.7]}>
                    <boxGeometry args={[0.16, 1.85, 0.16]} />
                    {creamPanelMaterial}
                </mesh>
                <group position={[0, 2.42, 0.35]}>
                    <mesh position={[-0.62, 0.16, 0]} rotation={[0, 0, 0.32]}>
                        <boxGeometry args={[1.38, 0.12, 1.35]} />
                        {frameMaterial}
                    </mesh>
                    <mesh position={[0.62, 0.16, 0]} rotation={[0, 0, -0.32]}>
                        <boxGeometry args={[1.38, 0.12, 1.35]} />
                        {frameMaterial}
                    </mesh>
                </group>
            </group>

            <group position={[1.45, 0.95, 3.15]}>
                <mesh position={[0, -0.24, 0]}>
                    <boxGeometry args={[2.15, 0.42, 0.88]} />
                    {creamPanelMaterial}
                </mesh>
                <mesh position={[0, 0.26, 0]}>
                    <boxGeometry args={[2.1, 0.62, 0.82]} />
                    {glassMaterial}
                </mesh>
                <mesh position={[0, 0.6, 0]}>
                    <boxGeometry args={[2.18, 0.1, 0.9]} />
                    {creamPanelMaterial}
                </mesh>
            </group>

            {stories.map((story, storyIdx) => {
                const floorDevices = devices.filter((device) => device.floor === story.id);
                return (
                    <group key={`${buildingTitle}-${story.id}`} position={[0, story.y, 0]}>
                        <mesh position={[0, 0, 0]} receiveShadow>
                            <boxGeometry args={[16.2, 0.18, 5.8]} />
                            {frameMaterial}
                        </mesh>

                        <mesh position={[leftRoomCenterX, 0.098, readyTopCenterZ]} receiveShadow>
                            <boxGeometry args={[leftRoomWidth - 0.12, 0.025, readyTopDepth - 0.12]} />
                            {readyZoneMat}
                        </mesh>
                        <mesh position={[leftRoomCenterX, 0.098, substockCenterZ]} receiveShadow>
                            <boxGeometry args={[leftRoomWidth - 0.12, 0.025, substockDepth - 0.12]} />
                            {substockZoneMat}
                        </mesh>

                        <mesh position={[wardCenterX, 0.098, wardCenterZ]} receiveShadow>
                            <boxGeometry args={[wardWidth - 0.12, 0.025, wardDepth - 0.12]} />
                            {bedsideZoneMat}
                        </mesh>

                        <mesh position={[wardCenterX, 0.098, corridorMidZ]} receiveShadow>
                            <boxGeometry args={[wardWidth - 0.12, 0.025, Math.abs(lowerTopZ - wardBottomZ) - 0.04]} />
                            {corridorMat}
                        </mesh>

                        <mesh position={[waitingCenterX, 0.098, lowerCenterZ]} receiveShadow>
                            <boxGeometry args={[waitingWidth - 0.12, 0.025, lowerDepth - 0.12]} />
                            {waitingZoneMat}
                        </mesh>

                        <mesh position={[checkingCenterX, 0.098, lowerCenterZ]} receiveShadow>
                            <boxGeometry args={[checkingWidth - 0.12, 0.025, lowerDepth - 0.12]} />
                            {checkingZoneMat}
                        </mesh>

                        <mesh position={[x2dTo3d(745), 0.098, corridorMidZ]} receiveShadow>
                            <boxGeometry args={[0.9, 0.025, 0.42]} />
                            {offlineZoneMat}
                        </mesh>

                        <EquipmentShelf3D
                            x={leftRoomCenterX - 0.85}
                            z={topZ + 0.52}
                            width={1.75}
                            depth={0.38}
                            accentColor="#00875A"
                            frameMaterial={frameMaterial}
                        />
                        <EquipmentShelf3D
                            x={leftRoomCenterX - 0.85}
                            z={leftMidZ + 0.56}
                            width={1.75}
                            depth={0.38}
                            accentColor="#059669"
                            frameMaterial={frameMaterial}
                        />

                        {vWallSegments.map(([zA, zB], idx) => (
                            <mesh
                                key={`vwall-left-${buildingTitle}-${story.id}-${idx}`}
                                position={[wallLeftDivX, wallY, (zA + zB) / 2]}
                                castShadow
                            >
                                <boxGeometry args={[0.1, wallHeight, Math.max(0.05, Math.abs(zB - zA))]} />
                                {partitionMaterial}
                            </mesh>
                        ))}

                        <DoorOpening3D
                            position={[wallLeftDivX, 0.09, (z2dTo3d(95) + z2dTo3d(145)) / 2]}
                            length={Math.abs(z2dTo3d(145) - z2dTo3d(95))}
                            axis="z"
                        />
                        <DoorOpening3D
                            position={[wallLeftDivX, 0.09, (z2dTo3d(305) + z2dTo3d(355)) / 2]}
                            length={Math.abs(z2dTo3d(355) - z2dTo3d(305))}
                            axis="z"
                        />

                        <mesh
                            position={[leftRoomCenterX, wallY, leftMidZ]}
                            castShadow
                        >
                            <boxGeometry args={[leftRoomWidth, wallHeight, 0.1]} />
                            {partitionMaterial}
                        </mesh>

                        {wardBottomSegments.map(([xA, xB], idx) => (
                            <mesh
                                key={`ward-bot-${buildingTitle}-${story.id}-${idx}`}
                                position={[(xA + xB) / 2, wallY, wardBottomZ]}
                                castShadow
                            >
                                <boxGeometry args={[Math.max(0.05, Math.abs(xB - xA)), wallHeight, 0.1]} />
                                {partitionMaterial}
                            </mesh>
                        ))}
                        {[
                            [261, 311],
                            [401, 451],
                            [541, 591],
                            [681, 731]
                        ].map(([dA, dB], idx) => (
                            <DoorOpening3D
                                key={`ward-door-${buildingTitle}-${story.id}-${idx}`}
                                position={[(x2dTo3d(dA) + x2dTo3d(dB)) / 2, 0.09, wardBottomZ]}
                                length={Math.abs(x2dTo3d(dB) - x2dTo3d(dA))}
                                axis="x"
                            />
                        ))}

                        {[356, 496, 636].map((divX2d) => {
                            const zStart = z2dTo3d(48);
                            const zEnd = wardBottomZ;
                            return (
                                <mesh
                                    key={`ward-div-${buildingTitle}-${story.id}-${divX2d}`}
                                    position={[x2dTo3d(divX2d), wallY, (zStart + zEnd) / 2]}
                                    castShadow
                                >
                                    <boxGeometry args={[0.09, wallHeight, Math.abs(zEnd - zStart)]} />
                                    {partitionMaterial}
                                </mesh>
                            );
                        })}

                        {lowerTopSegments.map(([xA, xB], idx) => (
                            <mesh
                                key={`lower-top-${buildingTitle}-${story.id}-${idx}`}
                                position={[(xA + xB) / 2, wallY, lowerTopZ]}
                                castShadow
                            >
                                <boxGeometry args={[Math.max(0.05, Math.abs(xB - xA)), wallHeight, 0.1]} />
                                {partitionMaterial}
                            </mesh>
                        ))}
                        {[
                            [325, 385],
                            [600, 660]
                        ].map(([dA, dB], idx) => (
                            <DoorOpening3D
                                key={`lower-door-${buildingTitle}-${story.id}-${idx}`}
                                position={[(x2dTo3d(dA) + x2dTo3d(dB)) / 2, 0.09, lowerTopZ]}
                                length={Math.abs(x2dTo3d(dB) - x2dTo3d(dA))}
                                axis="x"
                            />
                        ))}

                        <mesh
                            position={[x2dTo3d(491), wallY, lowerCenterZ]}
                            castShadow
                        >
                            <boxGeometry args={[0.1, wallHeight, lowerDepth]} />
                            {partitionMaterial}
                        </mesh>

                        {[286, 426, 566, 706].map((bedX2d, bIdx) => (
                            <PatientBed3D
                                key={`bed3d-${buildingTitle}-${story.id}-${bIdx}`}
                                x={x2dTo3d(bedX2d)}
                                z={z2dTo3d(92)}
                                isHighlighted={bIdx === 0}
                            />
                        ))}

                        <mesh position={[0, 0.92, 2.82]}>
                            <boxGeometry args={[15.8, 1.72, 0.04]} />
                            {glassMaterial}
                        </mesh>
                        <mesh position={[0, 0.92, -2.82]}>
                            <boxGeometry args={[15.8, 1.72, 0.04]} />
                            {glassMaterial}
                        </mesh>
                        <mesh position={[-7.88, 0.92, 0]}>
                            <boxGeometry args={[0.04, 1.72, 5.65]} />
                            {glassMaterial}
                        </mesh>
                        <mesh position={[7.88, 0.92, 0]}>
                            <boxGeometry args={[0.04, 1.72, 5.65]} />
                            {glassMaterial}
                        </mesh>

                        {columnX.map((x) => (
                            <React.Fragment key={`cols-${buildingTitle}-${story.id}-${x}`}>
                                <mesh position={[x, 0.92, 2.8]}>
                                    <boxGeometry args={[0.2, 1.74, 0.2]} />
                                    {frameMaterial}
                                </mesh>
                                <mesh position={[x, 0.92, -2.8]}>
                                    <boxGeometry args={[0.2, 1.74, 0.2]} />
                                    {frameMaterial}
                                </mesh>
                            </React.Fragment>
                        ))}

                        {storyIdx === 1 && (
                            <group position={[0.15, 0.92, 1.9]}>
                                {[-0.8, 0, 0.8].map((fx) => (
                                    <mesh key={fx} position={[fx, 0, 0]}>
                                        <boxGeometry args={[0.06, 1.7, 0.06]} />
                                        {frameMaterial}
                                    </mesh>
                                ))}
                                <mesh position={[0, 0.05, 0]}>
                                    <boxGeometry args={[2.4, 0.06, 0.06]} />
                                    {frameMaterial}
                                </mesh>
                            </group>
                        )}

                        {roomBaysX.map((bx, idx) => (
                            <group key={`balcony-${buildingTitle}-${story.id}-${idx}`} position={[bx, 0, 2.88]}>
                                <mesh position={[0, 0.34, 0]}>
                                    <boxGeometry args={[2.44, 0.46, 0.08]} />
                                    {creamPanelMaterial}
                                </mesh>
                                <mesh position={[0, 0.64, 0]}>
                                    <boxGeometry args={[2.44, 0.035, 0.04]} />
                                    {frameMaterial}
                                </mesh>
                            </group>
                        ))}

                        {floorDevices.map((device, dIdx) => {
                            const statusMeta = getStatusMeta(statusList, device.statusKey, device.statusText);
                            const coords = resolveStatusAlignedCoords(device, statusMeta.key, dIdx);
                            const { localX, localZ } = mapPercentToFloorCoords(coords.x, coords.y);

                            return (
                                <InfusionPumpUnit3D
                                    key={`pump3d-${buildingTitle}-${story.id}-${device.id}`}
                                    x={localX}
                                    z={localZ}
                                    color={statusMeta.color}
                                    isSelected={false}
                                    onSelect={() => onSelectDevice(device.id)}
                                />
                            );
                        })}
                    </group>
                );
            })}

            {floorFilter === "all" && (
                <group position={[0, 4.28, 0]}>
                    <mesh position={[0, 0.2, 0]}>
                        <boxGeometry args={[17.2, 0.16, 6.5]} />
                        {frameMaterial}
                    </mesh>
                    <mesh position={[0, -0.1, 0]}>
                        <boxGeometry args={[16.9, 0.48, 6.2]} />
                        <meshPhysicalMaterial
                            color="#7cc4e4"
                            transparent
                            opacity={0.55}
                            roughness={0.1}
                            depthWrite={false}
                        />
                    </mesh>
                    <mesh position={[0, -0.36, 0]}>
                        <boxGeometry args={[17.1, 0.08, 6.4]} />
                        {frameMaterial}
                    </mesh>
                </group>
            )}
        </group>
    );
}

function HospitalBuildingModel({
    devices,
    onSelectDevice,
    statusList,
    buildingName,
    floorFilter,
    zoom,
    pinMarkers,
    overlayRefs
}) {
    const { camera, size } = useThree();
    const projectedVec = useMemo(() => new THREE.Vector3(), []);
    const worldVec = useMemo(() => new THREE.Vector3(), []);

    const safeDevices = Array.isArray(devices) ? devices : [];
    const stories = useMemo(
        () =>
            [
                { id: "ชั้น 1", y: 0.55 },
                { id: "ชั้น 2", y: 2.38 }
            ].filter((story) => floorFilter === "all" || story.id === floorFilter),
        [floorFilter]
    );

    const columnX = [-7.8, -5.2, -2.6, 0, 2.6, 5.2, 7.8];
    const roomBaysX = [-6.5, -3.9, 3.9, 6.5];

    const glassMaterial = (
        <meshPhysicalMaterial
            color="#9fd3ea"
            transparent
            opacity={0.36}
            roughness={0.12}
            metalness={0.05}
            depthWrite={false}
        />
    );

    const frameMaterial = <meshStandardMaterial color="#dde5ec" roughness={0.55} />;
    const creamPanelMaterial = <meshStandardMaterial color="#eae8da" roughness={0.65} />;

    const isSplitBuildings = buildingName === "ทุกอาคาร";
    const widthFactor = size.width < 420 ? 0.58 : size.width < 768 ? 0.72 : 1;
    const baseScale = (isSplitBuildings ? 0.56 : 0.74) * widthFactor;
    const rootScale = zoom * baseScale;
    const groupPosY = size.width < 420 ? -0.35 : size.width < 768 ? -0.55 : -0.95;

    useEffect(() => {
        if (size.width < 420) {
            camera.position.set(0, 2.5, 15.6);
        } else if (size.width < 768) {
            camera.position.set(0, 2.9, 16.4);
        } else {
            camera.position.set(0, 3.4, 17.2);
        }
        camera.updateProjectionMatrix();
    }, [camera, size.width]);

    useFrame(({ scene }) => {
        scene.updateMatrixWorld();
        const yaw = -16 * (Math.PI / 180);
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);

        for (const marker of pinMarkers) {
            const el = overlayRefs.current[marker.pinKey];
            if (!el) continue;
            const coords = resolveStatusAlignedCoords(marker.device, marker.statusKey, marker.floorIndex);
            const { localX, localZ } = mapPercentToFloorCoords(coords.x, coords.y);
            const bOffsetX = isSplitBuildings
                ? (marker.buildingName === "อาคาร A" ? -10.5 : 10.5)
                : 0;

            const rawX = (bOffsetX + localX) * rootScale;
            const rawY = ((marker.storyY + 1.48) * rootScale) + groupPosY;
            const rawZ = localZ * rootScale;

            worldVec.set(
                rawX * cosY + rawZ * sinY,
                rawY,
                -rawX * sinY + rawZ * cosY
            );

            projectedVec.copy(worldVec).project(camera);
            const visible = projectedVec.z >= -1 && projectedVec.z <= 1;
            const screenX = (projectedVec.x * 0.5 + 0.5) * size.width;
            const screenY = (-projectedVec.y * 0.5 + 0.5) * size.height;

            el.style.opacity = visible ? "1" : "0";
            el.style.pointerEvents = visible ? "auto" : "none";
            el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
    });

    const buildingConfigs = isSplitBuildings
        ? [
            { title: "อาคาร A", xOffset: -10.5, zOffset: 0, floorScale: 1 },
            { title: "อาคาร B", xOffset: 10.5, zOffset: 0, floorScale: 1 }
        ]
        : [{ title: buildingName, xOffset: 0, zOffset: 0, floorScale: 1 }];

    return (
        <group
            rotation={[3 * (Math.PI / 180), -16 * (Math.PI / 180), 0]}
            scale={rootScale}
            position={[0, groupPosY, 0]}
        >
            {isSplitBuildings && (
                <group>
                    <mesh position={[0, 0.02, 0]} receiveShadow>
                        <boxGeometry args={[5.2, 0.14, 9.6]} />
                        <meshStandardMaterial color="#d4e2d4" roughness={0.85} />
                    </mesh>
                    <mesh position={[0, 0.095, 5.2]} receiveShadow>
                        <boxGeometry args={[5.4, 0.03, 1.45]} />
                        <meshStandardMaterial color="#4b5a6a" roughness={0.78} />
                    </mesh>
                    {[-1.5, 0, 1.5].map((dashX) => (
                        <mesh key={`conn-dash-${dashX}`} position={[dashX, 0.115, 5.2]}>
                            <boxGeometry args={[0.9, 0.01, 0.08]} />
                            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
                        </mesh>
                    ))}
                    <TreeUnit3D x={0} z={4.25} scale={0.98} />
                    <TreeUnit3D x={0.4} z={6.25} scale={1.0} />
                </group>
            )}
            {buildingConfigs.map((cfg) => (
                <SingleBuildingStructure
                    key={cfg.title}
                    buildingTitle={cfg.title}
                    xOffset={cfg.xOffset}
                    zOffset={cfg.zOffset}
                    floorScale={cfg.floorScale}
                    devices={safeDevices.filter((d) => !isSplitBuildings || d.building === cfg.title)}
                    onSelectDevice={onSelectDevice}
                    statusList={statusList}
                    stories={stories}
                    glassMaterial={glassMaterial}
                    frameMaterial={frameMaterial}
                    creamPanelMaterial={creamPanelMaterial}
                    columnX={columnX}
                    roomBaysX={roomBaysX}
                    floorFilter={floorFilter}
                />
            ))}
        </group>
    );
}

function Building3DCanvas({
    devices,
    selectedDeviceId,
    onSelectDevice,
    buildingName,
    floorFilter,
    onChangeFloorFilter,
    statusList
}) {
    const [zoom, setZoom] = useState(1);
    const overlayRefs = useRef({});

    const isAllBuildings = buildingName === "ทุกอาคาร";
    const activeBuildingLabel = isAllBuildings ? "แยก อาคาร A และ อาคาร B" : buildingName;
    const safeDevices = Array.isArray(devices) ? devices : [];
    const visibleDevices = safeDevices.filter(
        (device) => isAllBuildings || device.building === buildingName
    );

    const stories = useMemo(
        () =>
            [
                { id: "ชั้น 1", y: 0.55 },
                { id: "ชั้น 2", y: 2.38 }
            ].filter((story) => floorFilter === "all" || story.id === floorFilter),
        [floorFilter]
    );

    const pinMarkers = useMemo(() => {
        const list = [];
        const targetBuildings = isAllBuildings ? ["อาคาร A", "อาคาร B"] : [buildingName];
        for (const bName of targetBuildings) {
            for (const story of stories) {
                const floorDevices = visibleDevices.filter(
                    (device) => device.building === bName && device.floor === story.id
                );
                floorDevices.forEach((device, idx) => {
                    list.push({
                        pinKey: `${bName}-${story.id}-${device.id}`,
                        buildingName: bName,
                        storyY: story.y,
                        floorIndex: idx,
                        statusKey: normalizeStatusKey(device.statusKey, device.statusText),
                        device
                    });
                });
            }
        }
        return list;
    }, [stories, visibleDevices, isAllBuildings, buildingName]);

    const setPinRef = useCallback(
        (pinKey) => (node) => {
            if (node) {
                overlayRefs.current[pinKey] = node;
            } else {
                delete overlayRefs.current[pinKey];
            }
        },
        []
    );

    const handleZoomIn = () => setZoom((value) => Math.min(1.45, Number((value + 0.1).toFixed(2))));
    const handleZoomOut = () => setZoom((value) => Math.max(0.65, Number((value - 0.1).toFixed(2))));

    return (
        <div className="floorplan-box">
            <div className="floorplan-topbar scene-3d-topbar">
                <div>
                    <span className="floorplan-badge badge-3d">3D · {activeBuildingLabel}</span>
                </div>
                <span className="floorplan-count-pill">{visibleDevices.length} รายการ</span>
            </div>

            <div className="bldg3d-viewport r3f-viewport">
                <div className="scene-3d-floating-controls">
                    <div className="floor-chip-group" role="group" aria-label="เลือกชั้นอาคาร">
                        {[
                            { value: "all", label: "ทั้งหมด" },
                            { value: "ชั้น 1", label: "ชั้น 1" },
                            { value: "ชั้น 2", label: "ชั้น 2" }
                        ].map((fl) => (
                            <button
                                type="button"
                                key={fl.value}
                                className={`floor-chip ${floorFilter === fl.value ? "active" : ""}`}
                                onClick={() => onChangeFloorFilter(fl.value)}
                            >
                                {fl.label}
                            </button>
                        ))}
                    </div>
                    <div className="scene-zoom-group">
                        <button type="button" className="scene-tool-btn" onClick={handleZoomOut} title="ซูมออก">
                            <IconZoomOut size={15} />
                        </button>
                        <button type="button" className="scene-tool-btn" onClick={handleZoomIn} title="ซูมเข้า">
                            <IconZoomIn size={15} />
                        </button>
                    </div>
                </div>

                <SceneErrorBoundary>
                    <Canvas
                        camera={{ position: [0, 3.4, 17.2], fov: 42 }}
                        dpr={[1, 2]}
                        gl={{ antialias: true, powerPreference: "default" }}
                    >
                        <color attach="background" args={["#f3f7fa"]} />
                        <ambientLight intensity={1.35} />
                        <directionalLight position={[8, 12, 8]} intensity={1.4} />
                        <directionalLight position={[-8, 6, -6]} intensity={0.6} />
                        <HospitalBuildingModel
                            devices={visibleDevices}
                            onSelectDevice={onSelectDevice}
                            statusList={statusList}
                            buildingName={buildingName}
                            floorFilter={floorFilter}
                            zoom={zoom}
                            pinMarkers={pinMarkers}
                            overlayRefs={overlayRefs}
                        />
                        <OrbitControls
                            enableDamping
                            dampingFactor={0.08}
                            minDistance={6.5}
                            maxDistance={28}
                            maxPolarAngle={Math.PI * 0.49}
                        />
                    </Canvas>
                </SceneErrorBoundary>

                <div className="r3f-pin-overlay-layer" aria-hidden="false">
                    {pinMarkers.map(({ pinKey, device }) => {
                        const statusMeta = getStatusMeta(statusList, device.statusKey, device.statusText);
                        const Icon = statusMeta.icon || IconActivity;
                        const isSelected = device.id === selectedDeviceId;

                        return (
                            <button
                                key={pinKey}
                                ref={setPinRef(pinKey)}
                                type="button"
                                className={`r3f-device-pin r3f-projected-pin ${isSelected ? "is-selected" : ""}`}
                                style={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    "--pin-color": statusMeta.color
                                }}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onSelectDevice(device.id);
                                }}
                                title={`${device.id} · ${statusMeta.label}`}
                            >
                                <span className="r3f-pin-number">{device.markerNo}</span>
                                <span className="r3f-pin-status-icon" style={{ color: statusMeta.color }}>
                                    <Icon size={15} stroke={2.35} />
                                </span>
                                <span className="r3f-pin-label">
                                    <strong>{device.id}</strong>
                                    <small>{statusMeta.label}</small>
                                </span>
                            </button>
                        );
                    })}
                </div>

                {visibleDevices.length === 0 && (
                    <div className="floorplan-empty">ไม่พบอุปกรณ์ในโมเดลอาคาร 3D ตามตัวกรองที่เลือก</div>
                )}
                <div className="scene-3d-hint">
                    {activeBuildingLabel} · ลากเพื่อหมุนโมเดล และคลิกหมุดเพื่อดูรายละเอียดเครื่อง
                </div>
            </div>
        </div>
    );
}

function EquipmentListPanel({ devices, selectedDeviceId, onSelectDevice, statusList }) {
    const safeDevices = Array.isArray(devices) ? devices : [];

    return (
        <aside className="equipment-list-panel">
            <div className="panel-title-row">
                <h3>รายการเครื่อง</h3>
                <span>{safeDevices.length} รายการ</span>
            </div>

            <div className="equipment-table-wrap">
                <table className="equipment-table">
                    <thead>
                        <tr>
                            <th className="th-id">หมายเลขครุภัณฑ์</th>
                            <th>ชื่ออุปกรณ์</th>
                            <th>สถานะอุปกรณ์</th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeDevices.map((device) => {
                            const statusMeta = getStatusMeta(statusList, device.statusKey, device.statusText);
                            const isSelected = device.id === selectedDeviceId;

                            return (
                                <tr
                                    key={device.id}
                                    className={isSelected ? "is-selected" : ""}
                                    onClick={() => onSelectDevice(device.id)}
                                >
                                    <td className="col-id">{device.id}</td>
                                    <td>
                                        <div>{device.name}</div>
                                        <small className="row-sublocation">{device.building} · {device.floor}</small>
                                    </td>
                                    <td>
                                        <span
                                            className="status-pill"
                                            style={{
                                                color: statusMeta.color,
                                                background: `${statusMeta.color}14`,
                                                borderColor: `${statusMeta.color}40`
                                            }}
                                        >
                                            <span
                                                className="status-dot"
                                                style={{ background: statusMeta.color }}
                                            />
                                            <span className="status-pill-single">{statusMeta.label}</span>
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}

                        {safeDevices.length === 0 && (
                            <tr>
                                <td colSpan={3} className="empty-row">
                                    ไม่พบรายการเครื่องที่ตรงกับเงื่อนไข
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </aside>
    );
}

function DeviceHistoryModal({ device, isOpen, onClose }) {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !device) return null;

    const historyItems = Array.isArray(device.history) ? device.history : [];

    return (
        <div
            className="history-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-modal-title"
            onClick={onClose}
        >
            <div
                className="history-modal-card"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="history-modal-header">
                    <div>
                        <span className="history-modal-badge">{device.id}</span>
                        <h4 id="history-modal-title">ประวัติการใช้งานและตำแหน่งล่าสุด</h4>
                        <p>{device.name}</p>
                    </div>
                    <button
                        type="button"
                        className="history-modal-close"
                        onClick={onClose}
                        aria-label="ปิดหน้าต่างประวัติ"
                    >
                        <IconX size={18} />
                    </button>
                </div>

                <div className="history-modal-body">
                    {historyItems.length > 0 ? (
                        <ul className="history-modal-list">
                            {historyItems.map((entry, idx) => (
                                <li key={idx} className="history-modal-item">
                                    <span className="history-modal-time">{entry.time}</span>
                                    <p className="history-modal-detail">{entry.detail}</p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="history-modal-empty">
                            ไม่มีข้อมูลประวัติเพิ่มเติมสำหรับอุปกรณ์นี้
                        </div>
                    )}
                </div>

                <div className="history-modal-footer">
                    <button
                        type="button"
                        className="history-modal-done-btn"
                        onClick={onClose}
                    >
                        ปิด
                    </button>
                </div>
            </div>
        </div>
    );
}

function DeviceDetailModal({ device, isOpen, onClose, showHistory, onOpenHistory, onCloseHistory, statusList }) {
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
    }, [device?.id, device?.image, device?.photoUrl]);

    useEffect(() => {
        if (!isOpen || showHistory) return;
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, showHistory, onClose]);

    if (!isOpen || !device) return null;

    const statusMeta = getStatusMeta(statusList, device.statusKey, device.statusText);
    const imageSrc = device.image || device.photoUrl || infusionPumpImg;

    return (
        <>
            <div
                className="history-modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="detail-modal-title"
                onClick={onClose}
            >
                <div
                    className="history-modal-card detail-modal-card"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="history-modal-header">
                        <div>
                            <span className="history-modal-badge">{device.id}</span>
                            <h4 id="detail-modal-title">{device.name}</h4>
                        </div>
                        <button
                            type="button"
                            className="history-modal-close"
                            onClick={onClose}
                            aria-label="ปิดหน้าต่างรายละเอียดเครื่อง"
                        >
                            <IconX size={18} />
                        </button>
                    </div>

                    <div className="history-modal-body detail-modal-body">
                        <div className="detail-grid detail-modal-grid">
                            <div className="device-photo-placeholder">
                                {!imgError && imageSrc ? (
                                    <div className="device-photo-frame has-image">
                                        <img
                                            src={imageSrc}
                                            alt={device.name || "รูปภาพอุปกรณ์"}
                                            className="device-photo-img"
                                            onError={() => setImgError(true)}
                                        />
                                        {device.model && <span>{device.model}</span>}
                                    </div>
                                ) : (
                                    <div className="device-photo-frame">
                                        <IconDeviceImac size={46} stroke={1.6} />
                                        <span>{device.model}</span>
                                    </div>
                                )}
                            </div>

                            <div className="device-meta-box">
                                <dl className="device-spec-list">
                                    <div className="spec-item">
                                        <dt>
                                            <IconMapPin size={15} style={{ color: "#475569" }} />
                                            ตำแหน่งปัจจุบัน
                                        </dt>
                                        <dd>{renderLocationLines(device.currentLocation)}</dd>
                                    </div>

                                    <div className="spec-item">
                                        <dt>
                                            {(() => {
                                                const StatusIcon = statusMeta.icon || IconActivity;
                                                return (
                                                    <span
                                                        className="spec-status-icon-badge"
                                                        style={{
                                                            color: statusMeta.color,
                                                            background: `${statusMeta.color}16`,
                                                            borderColor: `${statusMeta.color}40`
                                                        }}
                                                    >
                                                        <StatusIcon size={14} stroke={2.2} />
                                                    </span>
                                                );
                                            })()}
                                            สถานะของเครื่อง
                                        </dt>
                                        <dd className="spec-single-line" style={{ color: statusMeta.color }}>
                                            {statusMeta.label}
                                        </dd>
                                    </div>

                                    <div className="spec-item">
                                        <dt>
                                            <IconClock size={15} style={{ color: "#475569" }} />
                                            เวลาที่อยู่ในโซน
                                        </dt>
                                        <dd className="spec-single-line">{device.zoneDuration}</dd>
                                    </div>

                                    <div className="spec-item">
                                        <dt>
                                            <IconBatteryCharging size={15} style={{ color: "#475569" }} />
                                            แบตเตอรี่
                                        </dt>
                                        <dd className="spec-single-line">{device.battery}</dd>
                                    </div>

                                    <div className="spec-item">
                                        <dt>
                                            <IconCalendarEvent size={15} style={{ color: "#475569" }} />
                                            กำหนดรอบ PM
                                        </dt>
                                        <dd className="spec-single-line">{device.pmDate}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </div>

                    <div className="history-modal-footer">
                        <button
                            type="button"
                            className="history-btn"
                            onClick={onOpenHistory}
                        >
                            <IconHistory size={17} />
                            ดูประวัติ
                        </button>
                    </div>
                </div>
            </div>

            <DeviceHistoryModal
                device={device}
                isOpen={showHistory}
                onClose={onCloseHistory}
            />
        </>
    );
}

export default function FloorPlanPage({
    devices,
    statusList,
    buildingFilter = "all",
    floorFilter = "all",
    statusFilter = "all",
    departmentFilter = "all",
    searchQuery = "",
    selectedDeviceId,
    focusTarget = null,
    onClearFocusTarget = () => { },
    onChangeBuilding = () => { },
    onChangeFloor = () => { },
    onChangeStatus = () => { },
    onChangeDepartment = () => { },
    onChangeSearch = () => { },
    onSelectDevice = () => { }
}) {
    const [viewMode, setViewMode] = useState("3d");
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showHistory, setShowHistory] = useState(false);

    useEffect(() => {
        if (!focusTarget) return;

        if (focusTarget.building) onChangeBuilding(focusTarget.building);
        if (focusTarget.floor) onChangeFloor(focusTarget.floor);
        if (focusTarget.status) onChangeStatus(focusTarget.status);
        if (focusTarget.department) onChangeDepartment(focusTarget.department);
        if (typeof focusTarget.searchQuery === "string") {
            onChangeSearch(focusTarget.searchQuery);
        }
        if (focusTarget.deviceId) {
            onSelectDevice(focusTarget.deviceId);
            if (focusTarget.openDetail) {
                setShowHistory(false);
                setShowDetailModal(true);
            }
        }

        onClearFocusTarget();
    }, [
        focusTarget,
        onChangeBuilding,
        onChangeFloor,
        onChangeStatus,
        onChangeDepartment,
        onChangeSearch,
        onSelectDevice,
        onClearFocusTarget
    ]);

    const safeDevices = useMemo(() => {
        const base = Array.isArray(devices) ? devices : [];
        const existingIds = new Set(base.map((d) => d && d.id));
        const extras = SUPPLEMENTAL_ROOM_DEVICES.filter((d) => !existingIds.has(d.id));
        return [...base, ...extras].map((device) => {
            const key = normalizeStatusKey(device.statusKey, device.statusText);
            const meta = getStatusMeta(statusList, key, device.statusText);
            const bldg = String(device.building || "อาคาร A").trim();
            const flr = String(device.floor || "ชั้น 1").trim();

            const alignedZoneLabel = (() => {
                if (key === "ready") {
                    const currentZone = String(device.zoneLabel || "").trim();
                    if (currentZone && (currentZone.includes("ชั้นอุปกรณ์พร้อมใช้") || currentZone.includes("Sub-stock"))) {
                        return currentZone;
                    }
                    return "ชั้นอุปกรณ์พร้อมใช้";
                }
                if (key === "bedside") {
                    const combined = `${device.zoneLabel || ""} ${device.currentLocation || ""}`;
                    const bedMatch = combined.match(/เตียง\s*0*([1-4])/);
                    if (bedMatch) {
                        return `ห้องผู้ป่วยใน · เตียง ${parseInt(bedMatch[1], 10)}`;
                    }
                    const currentZone = String(device.zoneLabel || "").trim();
                    return currentZone.includes("เตียง") ? currentZone : "ห้องผู้ป่วยใน · เตียง 1";
                }
                if (key === "moving") return "ทางเดินเชื่อมหอผู้ป่วย";
                if (key === "waiting") return "โซนรับคืนอุปกรณ์";
                if (key === "checking") return "จุดตรวจสอบอุปกรณ์";
                return "จุดอับสัญญาณ";
            })();

            const normalizedBattery = key === "ready" ? "100%" : (device.battery || "85%");

            const rawId = String(device.id || "").trim().toUpperCase();
            const digitsMatch = rawId.match(/(\d+)/);
            const medId = rawId.startsWith("MED-")
                ? rawId
                : (digitsMatch ? `MED-${digitsMatch[1].padStart(3, "0")}` : `MED-${rawId || "000"}`);

            return {
                ...device,
                id: medId,
                statusKey: key,
                statusText: meta.label,
                battery: normalizedBattery,
                zoneLabel: alignedZoneLabel,
                currentLocation: `${bldg} · ${flr} · ${alignedZoneLabel}`
            };
        });
    }, [devices, statusList]);

    const safeStatusList = Array.isArray(statusList) ? statusList : [];

    const filteredDevices = useMemo(() => {
        const q = String(searchQuery || "").trim().toLowerCase();
        return safeDevices.filter((device) => {
            const matchBuilding = buildingFilter === "all" || device.building === buildingFilter;
            const matchFloor = floorFilter === "all" || device.floor === floorFilter;
            const matchStatus = statusFilter === "all" || device.statusKey === statusFilter;
            const matchDept = departmentFilter === "all" || device.department === departmentFilter;
            const matchSearch =
                !q ||
                String(device.id || "").toLowerCase().includes(q) ||
                String(device.name || "").toLowerCase().includes(q) ||
                String(device.zoneLabel || "").toLowerCase().includes(q) ||
                String(device.statusText || "").toLowerCase().includes(q);
            return matchBuilding && matchFloor && matchStatus && matchDept && matchSearch;
        });
    }, [safeDevices, buildingFilter, floorFilter, statusFilter, departmentFilter, searchQuery]);

    const activeDevice =
        filteredDevices.find((item) => item.id === selectedDeviceId) ||
        filteredDevices[0] ||
        safeDevices.find((item) => item.id === selectedDeviceId) ||
        safeDevices[1] ||
        safeDevices[0] ||
        null;

    const handleSelectAndOpenDetail = (id) => {
        onSelectDevice(id);
        setShowHistory(false);
        setShowDetailModal(true);
    };

    return (
        <div className="dashboard-content">
            <section className="section-card filter-toolbar">
                <div className="filter-controls">
                    <div className="view-mode-switch" role="group" aria-label="สลับมุมมอง 3D และ 2D">
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === "2d" ? "active" : ""}`}
                            onClick={() => setViewMode("2d")}
                        >
                            <IconLayout2 size={16} />
                            2D
                        </button>
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === "3d" ? "active" : ""}`}
                            onClick={() => setViewMode("3d")}
                        >
                            <IconBoxModel size={16} />
                            3D
                        </button>
                    </div>

                    <select
                        aria-label="เลือกอาคาร"
                        className="filter-select"
                        value={buildingFilter}
                        onChange={(e) => onChangeBuilding(e.target.value)}
                    >
                        <option value="all">ทุกอาคาร</option>
                        <option value="อาคาร A">อาคาร A</option>
                        <option value="อาคาร B">อาคาร B</option>
                    </select>

                    <select
                        aria-label="เลือกชั้น"
                        className="filter-select"
                        value={floorFilter}
                        onChange={(e) => onChangeFloor(e.target.value)}
                    >
                        <option value="all">ทุกชั้น</option>
                        <option value="ชั้น 1">ชั้น 1</option>
                        <option value="ชั้น 2">ชั้น 2</option>
                    </select>

                    <select
                        aria-label="เลือกสถานะ"
                        className="filter-select filter-select-status"
                        value={statusFilter}
                        title={
                            statusFilter === "all"
                                ? "สถานะทั้งหมด"
                                : (safeStatusList.find((s) => s.key === statusFilter)?.label || "")
                        }
                        onChange={(e) => onChangeStatus(e.target.value)}
                    >
                        <option value="all">สถานะทั้งหมด</option>
                        {CANONICAL_STATUS_LIST.map((st) => {
                            const norm = getStatusMeta(safeStatusList, st.key, st.label);
                            return (
                                <option key={norm.key} value={norm.key}>
                                    {norm.label}
                                </option>
                            );
                        })}
                    </select>

                    <select
                        aria-label="เลือกหอผู้ป่วย"
                        className="filter-select"
                        value={departmentFilter}
                        onChange={(e) => onChangeDepartment(e.target.value)}
                    >
                        <option value="all">ทุกหอผู้ป่วย</option>
                        <option value="หอผู้ป่วย ICU">หอผู้ป่วย ICU</option>
                        <option value="หอผู้ป่วยศัลยกรรม">หอผู้ป่วยศัลยกรรม</option>
                        <option value="หอผู้ป่วยอายุรกรรม">หอผู้ป่วยอายุรกรรม</option>
                    </select>

                    <label className="search-input-box">
                        <IconSearch size={18} />
                        <input
                            type="text"
                            placeholder="ค้นหาหมายเลขครุภัณฑ์หรือชื่อเครื่อง..."
                            value={searchQuery}
                            onChange={(e) => onChangeSearch(e.target.value)}
                        />
                    </label>
                </div>
            </section>

            <section className="section-card floorplan-workspace">
                {viewMode === "3d" ? (
                    <Building3DCanvas
                        devices={filteredDevices}
                        selectedDeviceId={activeDevice?.id}
                        onSelectDevice={handleSelectAndOpenDetail}
                        buildingName={buildingFilter === "all" ? "ทุกอาคาร" : buildingFilter}
                        floorFilter={floorFilter}
                        onChangeFloorFilter={onChangeFloor}
                        statusList={safeStatusList}
                    />
                ) : (
                    <FloorPlan2DCanvas
                        devices={filteredDevices}
                        selectedDeviceId={activeDevice?.id}
                        onSelectDevice={handleSelectAndOpenDetail}
                        buildingName={buildingFilter === "all" ? "ทุกอาคาร" : buildingFilter}
                        floorName={floorFilter === "all" ? "ทุกชั้น" : floorFilter}
                        statusList={safeStatusList}
                    />
                )}

                <EquipmentListPanel
                    devices={filteredDevices}
                    selectedDeviceId={activeDevice?.id}
                    onSelectDevice={handleSelectAndOpenDetail}
                    statusList={safeStatusList}
                />
            </section>

            <DeviceDetailModal
                device={activeDevice}
                isOpen={showDetailModal}
                onClose={() => {
                    setShowHistory(false);
                    setShowDetailModal(false);
                }}
                showHistory={showHistory}
                onOpenHistory={() => setShowHistory(true)}
                onCloseHistory={() => setShowHistory(false)}
                statusList={safeStatusList}
            />
        </div>
    );
}