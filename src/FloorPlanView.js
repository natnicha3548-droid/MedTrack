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
    IconBoxModel,
    IconLayout2,
    IconZoomIn,
    IconZoomOut,
    IconX
} from "@tabler/icons-react";
import infusionPumpImg from "./infusion-pump.jpg";

const FALLBACK_STATUS = {
    key: "default",
    label: "พร้อมใช้งาน",
    color: "#2778c8",
    icon: IconActivity
};

// รูปเริ่มต้นจากไฟล์ในโปรเจกต์ ใช้เป็น fallback เมื่ออุปกรณ์ไม่มีรูปเฉพาะหรือโหลดรูปไม่สำเร็จ
const DEFAULT_INFUSION_PUMP_IMAGE = infusionPumpImg;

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

    componentDidCatch() {
        // Error captured in state for graceful UI fallback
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

function getStatusMeta(statusList, statusKey) {
    const list = Array.isArray(statusList) ? statusList : [];
    return list.find((item) => item && item.key === statusKey) || list[0] || FALLBACK_STATUS;
}

function renderStatusLabelLines(text) {
    const raw = String(text || "");
    const match = raw.match(/^(.+?)\s*(\(.+\))$/);
    if (!match) {
        return <span>{raw}</span>;
    }
    return (
        <span className="status-pill-text">
            <span>{match[1]}</span>
            <small className="status-pill-sub">{match[2]}</small>
        </span>
    );
}

function SingleFloorPlan2DBox({
    buildingTitle,
    devices,
    selectedDeviceId,
    onSelectDevice,
    floorName,
    departmentName,
    statusList,
    compact = false
}) {
    return (
        <div className={`floorplan-split-card ${compact ? "is-compact" : ""}`}>
            <div className="floorplan-topbar">
                <div>
                    <span className="floorplan-badge">2D · {buildingTitle} · {floorName}</span>
                    <strong>{departmentName}</strong>
                </div>
                <small>{devices.length} เครื่อง</small>
            </div>

            <div className={`floorplan-canvas ${compact ? "is-compact" : ""}`}>
                <div className="floorplan-building-tag">{buildingTitle}</div>
                <svg className="floorplan-svg" viewBox="0 0 800 460" aria-hidden="true">
                    <rect x="24" y="20" width="752" height="420" rx="8" className="room-outer" />
                    <rect x="24" y="20" width="250" height="420" className="room-wall" />
                    <line x1="24" y1="150" x2="274" y2="150" className="room-wall" />
                    <line x1="160" y1="150" x2="160" y2="235" className="room-wall" />
                    <rect x="274" y="20" width="260" height="175" className="room-wall" />
                    <rect x="534" y="20" width="242" height="190" className="room-wall" />
                    <rect x="274" y="245" width="275" height="195" className="room-wall" />
                    <rect x="549" y="265" width="227" height="175" className="room-wall" />
                    <line x1="365" y1="195" x2="435" y2="195" className="room-door" />
                    <line x1="610" y1="210" x2="680" y2="210" className="room-door" />
                    <line x1="380" y1="245" x2="450" y2="245" className="room-door" />
                </svg>

                {devices.map((device) => {
                    const statusMeta = getStatusMeta(statusList, device.statusKey);
                    const Icon = statusMeta.icon || IconActivity;
                    const isSelected = device.id === selectedDeviceId;

                    return (
                        <button
                            type="button"
                            key={`${buildingTitle}-${device.id}`}
                            className={`map-pin ${isSelected ? "is-selected" : ""}`}
                            style={{
                                left: `${device.x ?? 50}%`,
                                top: `${device.y ?? 50}%`,
                                "--pin-color": statusMeta.color
                            }}
                            onClick={() => onSelectDevice(device.id)}
                        >
                            <span className="pin-badge">{device.markerNo}</span>
                            <span className="pin-circle">
                                <Icon size={18} stroke={2.2} />
                            </span>
                            <span className="pin-card">
                                <strong>{device.id}</strong>
                                <small>{device.mapLabel}</small>
                            </span>
                        </button>
                    );
                })}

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
    departmentName,
    statusList
}) {
    const safeDevices = Array.isArray(devices) ? devices : [];
    const isAllBuildings = buildingName === "ทุกอาคาร";

    if (isAllBuildings) {
        const buildingADevices = safeDevices.filter((d) => d.building === "อาคาร A");
        const buildingBDevices = safeDevices.filter((d) => d.building === "อาคาร B");

        return (
            <div className="floorplan-box">
                <div className="floorplan-split-grid">
                    <SingleFloorPlan2DBox
                        buildingTitle="อาคาร A"
                        devices={buildingADevices}
                        selectedDeviceId={selectedDeviceId}
                        onSelectDevice={onSelectDevice}
                        floorName={floorName}
                        departmentName={departmentName}
                        statusList={statusList}
                        compact
                    />
                    <SingleFloorPlan2DBox
                        buildingTitle="อาคาร B"
                        devices={buildingBDevices}
                        selectedDeviceId={selectedDeviceId}
                        onSelectDevice={onSelectDevice}
                        floorName={floorName}
                        departmentName={departmentName}
                        statusList={statusList}
                        compact
                    />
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
                departmentName={departmentName}
                statusList={statusList}
            />
        </div>
    );
}

function mapPercentToFloorCoords(xPct, yPct) {
    const rawX = Number(xPct);
    const rawY = Number(yPct);
    const pctX = Number.isFinite(rawX) ? Math.min(95, Math.max(5, rawX)) : 50;
    const pctY = Number.isFinite(rawY) ? Math.min(95, Math.max(5, rawY)) : 50;
    const localX = -7.0 + (pctX / 100) * 14.0;
    const localZ = -2.0 + (pctY / 100) * 4.0;
    return { localX, localZ };
}

/* โมเดล 3D เฉพาะเครื่อง Infusion Pump ตามตำแหน่ง x/y ที่ตรงกับแผนผัง 2D */
function InfusionPumpUnit3D({ x, z, color, isSelected, onSelect }) {
    return (
        <group
            position={[x, 0.09, z]}
            onClick={(event) => {
                event.stopPropagation();
                if (onSelect) onSelect();
            }}
        >
            {/* วงแหวนแสดงตำแหน่งบนพื้นห้อง */}
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.24, isSelected ? 0.36 : 0.31, 24]} />
                <meshBasicMaterial color={color} side={THREE.DoubleSide} />
            </mesh>
            {/* ฐานเสา Infusion Pump */}
            <mesh position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.14, 0.16, 0.05, 14]} />
                <meshStandardMaterial color="#7b96ab" roughness={0.5} />
            </mesh>
            {/* เสาตั้ง */}
            <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.58, 10]} />
                <meshStandardMaterial color="#b4c9d8" roughness={0.4} />
            </mesh>
            {/* ตัวเครื่อง Infusion Pump */}
            <mesh position={[0, 0.56, 0]}>
                <boxGeometry args={[0.24, 0.28, 0.18]} />
                <meshStandardMaterial color="#e8f1f8" roughness={0.35} />
            </mesh>
            {/* หน้าจอและแถบสีสถานะบนตัวเครื่อง */}
            <mesh position={[0, 0.61, 0.095]}>
                <boxGeometry args={[0.16, 0.11, 0.012]} />
                <meshStandardMaterial color="#274c6e" roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.49, 0.095]}>
                <boxGeometry args={[0.16, 0.045, 0.012]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
            </mesh>
            {/* เสาหมุดชี้ตำแหน่งด้านบน */}
            <mesh position={[0, 0.86, 0]}>
                <cylinderGeometry args={[0.032, 0.032, 0.34, 10]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.22} />
            </mesh>
        </group>
    );
}

function TreeUnit3D({ x, z, scale = 1 }) {
    return (
        <group position={[x, 0.09, z]} scale={scale}>
            {/* โคนต้นไม้ */}
            <mesh position={[0, 0.22, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.13, 0.44, 10]} />
                <meshStandardMaterial color="#6d4c3d" roughness={0.85} />
            </mesh>
            {/* ทรงพุ่มใบไม้ 3 ชั้นให้ดูฟูสวย */}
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
    return (
        <group position={[xOffset, 0, zOffset]} scale={floorScale}>
            {/* ฐานอาคารและพื้นรอบอาคาร */}
            <mesh position={[0, 0.02, 0]} receiveShadow>
                <boxGeometry args={[18.4, 0.14, 9.6]} />
                <meshStandardMaterial color="#d4e2d4" roughness={0.85} />
            </mesh>

            {/* ถนนทางเดิน/ถนนหน้าอาคารพร้อมเส้นแบ่งเลน */}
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

            {/* แนวต้นไม้แบบพอดีๆ สองฝั่งถนนหน้าอาคาร */}
            {[-6.5, -3.2, 3.2, 6.5].map((treeX, idx) => (
                <React.Fragment key={`trees-${buildingTitle}-${treeX}`}>
                    <TreeUnit3D x={treeX} z={4.25} scale={idx % 2 === 0 ? 1.02 : 0.92} />
                    <TreeUnit3D x={treeX + 0.8} z={6.25} scale={idx % 2 === 0 ? 0.95 : 1.04} />
                </React.Fragment>
            ))}

            {/* เสาตอม่อยกพื้นอาคาร */}
            {columnX.map((x) =>
                [-2.6, 0, 2.6].map((z) => (
                    <mesh key={`pier-${buildingTitle}-${x}-${z}`} position={[x, 0.26, z]} castShadow>
                        <boxGeometry args={[0.24, 0.42, 0.24]} />
                        {creamPanelMaterial}
                    </mesh>
                ))
            )}

            {/* คานพื้นฐานชั้นล่าง */}
            <mesh position={[0, 0.48, 0]} castShadow>
                <boxGeometry args={[16.2, 0.2, 5.8]} />
                {frameMaterial}
            </mesh>

            {/* มุขทางเข้าหลังคาจั่วและบันไดทางขึ้นตรงกลางด้านหน้า */}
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

            {/* กล่องห้องกระจกยื่นด้านขวาของทางเข้าชั้น 1 */}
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

            {/* โครงสร้างแต่ละชั้น */}
            {stories.map((story, storyIdx) => {
                const floorDevices = devices.filter((device) => device.floor === story.id);
                return (
                    <group key={`${buildingTitle}-${story.id}`} position={[0, story.y, 0]}>
                        <mesh position={[0, 0, 0]} receiveShadow>
                            <boxGeometry args={[16.2, 0.18, 5.8]} />
                            {frameMaterial}
                        </mesh>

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

                        <mesh position={[0, 0.92, -0.4]}>
                            <boxGeometry args={[0.06, 1.7, 4.4]} />
                            <meshStandardMaterial color="#d4e4ef" transparent opacity={0.45} />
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

                        {floorDevices.map((device) => {
                            const statusMeta = getStatusMeta(statusList, device.statusKey);
                            const { localX, localZ } = mapPercentToFloorCoords(device.x, device.y);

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
    const rootScale = zoom * (isSplitBuildings ? 0.56 : 0.74);

    useFrame(({ scene }) => {
        scene.updateMatrixWorld();
        for (const marker of pinMarkers) {
            const el = overlayRefs.current[marker.pinKey];
            if (!el) continue;
            const { localX, localZ } = mapPercentToFloorCoords(marker.device.x, marker.device.y);
            const bOffsetX = isSplitBuildings
                ? (marker.buildingName === "อาคาร A" ? -10.5 : 10.5)
                : 0;
            const bOffsetZ = 0;

            worldVec.set(
                (bOffsetX + localX) * rootScale,
                ((marker.storyY + 1.12) * rootScale) - 0.95,
                (bOffsetZ + localZ) * rootScale
            );
            const yaw = -16 * (Math.PI / 180);
            const cosY = Math.cos(yaw);
            const sinY = Math.sin(yaw);
            const rotX = worldVec.x * cosY + worldVec.z * sinY;
            const rotZ = -worldVec.x * sinY + worldVec.z * cosY;
            worldVec.x = rotX;
            worldVec.z = rotZ;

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
            position={[0, -0.95, 0]}
        >
            {isSplitBuildings && (
                <group>
                    {/* พื้นเชื่อมระหว่างอาคาร A และอาคาร B */}
                    <mesh position={[0, 0.02, 0]} receiveShadow>
                        <boxGeometry args={[5.2, 0.14, 9.6]} />
                        <meshStandardMaterial color="#d4e2d4" roughness={0.85} />
                    </mesh>
                    {/* ถนนเชื่อมต่อเนื่องระหว่างสองอาคาร */}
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
                for (const device of floorDevices) {
                    list.push({
                        pinKey: `${bName}-${story.id}-${device.id}`,
                        buildingName: bName,
                        storyY: story.y,
                        device
                    });
                }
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

    const handleZoomIn = () => setZoom((value) => Math.min(1.35, Number((value + 0.08).toFixed(2))));
    const handleZoomOut = () => setZoom((value) => Math.max(0.7, Number((value - 0.08).toFixed(2))));

    return (
        <div className="floorplan-box">
            <div className="floorplan-topbar scene-3d-topbar">
                <div>
                    <span className="floorplan-badge badge-3d">3D · {activeBuildingLabel}</span>
                    <strong>โมเดลอาคาร 3 มิติและตำแหน่งอุปกรณ์</strong>
                </div>
                <small>{visibleDevices.length} เครื่อง</small>
            </div>

            <div className="bldg3d-viewport r3f-viewport">
                {/* แถบเลือกชั้นและปุ่มซูมเข้า/ซูมออกอยู่ในการ์ดอาคาร 3D */}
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
                        camera={{ position: [0, 3.2, 16.5], fov: 40 }}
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
                            minDistance={7}
                            maxDistance={26}
                            maxPolarAngle={Math.PI * 0.49}
                        />
                    </Canvas>
                </SceneErrorBoundary>

                <div className="r3f-pin-overlay-layer" aria-hidden="false">
                    {pinMarkers.map(({ pinKey, device }) => {
                        const statusMeta = getStatusMeta(statusList, device.statusKey);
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
                                title={`${device.id} · ${device.mapLabel}`}
                            >
                                <span className="r3f-pin-number">{device.markerNo}</span>
                                <span className="r3f-pin-icon"><Icon size={14} stroke={2.2} /></span>
                                <span className="r3f-pin-label">
                                    <strong>{isAllBuildings ? `${device.building} · ${device.id}` : device.id}</strong>
                                    <small>{device.mapLabel}</small>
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
                            const statusMeta = getStatusMeta(statusList, device.statusKey);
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
                                            {renderStatusLabelLines(device.statusText)}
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

function DeviceDetailSection({ device, showHistory, onOpenHistory, onCloseHistory, statusList }) {
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
    }, [device?.id, device?.image, device?.photoUrl]);

    if (!device) {
        return (
            <section className="section-card detail-section">
                <div className="section-heading">
                    <div className="heading-icon blue">
                        <IconDeviceImac size={22} />
                    </div>
                    <div>
                        <h3>รายละเอียดเครื่อง</h3>
                        <p>เลือกรายการเครื่องหรือหมุดบนแผนผังเพื่อดูข้อมูล</p>
                    </div>
                </div>
                <div className="detail-empty">ไม่พบข้อมูลรายละเอียดเครื่องที่เลือก</div>
            </section>
        );
    }

    const statusMeta = getStatusMeta(statusList, device.statusKey);
    const imageSrc = device.image || device.photoUrl || DEFAULT_INFUSION_PUMP_IMAGE;

    return (
        <section className="section-card detail-section">
            <div className="section-heading">
                <div className="heading-icon blue">
                    <IconDeviceImac size={22} />
                </div>
                <div>
                    <h3>รายละเอียดเครื่อง</h3>
                    <p>ข้อมูลสถานะ ตำแหน่ง และรอบการบำรุงรักษาของอุปกรณ์</p>
                </div>
            </div>

            <div className="detail-grid">
                <div className="device-photo-placeholder">
                    {!imgError && imageSrc ? (
                        <div className="device-photo-frame has-image">
                            <img
                                src={imageSrc}
                                alt={device.name || "รูปภาพอุปกรณ์"}
                                className="device-photo-img"
                                onError={() => setImgError(true)}
                            />
                            <strong>{device.name || "รูปภาพอุปกรณ์"}</strong>
                            {device.model && <span>{device.model}</span>}
                        </div>
                    ) : (
                        <div className="device-photo-frame">
                            <IconDeviceImac size={46} stroke={1.6} />
                            <strong>รูปภาพอุปกรณ์</strong>
                            <span>{device.model}</span>
                        </div>
                    )}
                </div>

                <div className="device-meta-box">
                    <div className="device-meta-header">
                        <div>
                            <h4>{device.id}</h4>
                            <p>{device.name}</p>
                        </div>
                        <span
                            className="status-pill"
                            style={{
                                color: statusMeta.color,
                                background: `${statusMeta.color}14`,
                                borderColor: `${statusMeta.color}40`
                            }}
                        >
                            <span className="status-dot" style={{ background: statusMeta.color }} />
                            {device.statusText}
                        </span>
                    </div>

                    <dl className="device-spec-list">
                        <div className="spec-item">
                            <dt>
                                <IconMapPin size={15} />
                                ตำแหน่งปัจจุบัน
                            </dt>
                            <dd>{device.currentLocation}</dd>
                        </div>

                        <div className="spec-item">
                            <dt>
                                <IconActivity size={15} />
                                สถานะการใช้งาน
                            </dt>
                            <dd>{device.statusText}</dd>
                        </div>

                        <div className="spec-item">
                            <dt>
                                <IconClock size={15} />
                                เวลาที่อยู่ในโซน
                            </dt>
                            <dd>{device.zoneDuration}</dd>
                        </div>

                        <div className="spec-item">
                            <dt>
                                <IconBatteryCharging size={15} />
                                แบตเตอรี่
                            </dt>
                            <dd>{device.battery}</dd>
                        </div>

                        <div className="spec-item">
                            <dt>
                                <IconCalendarEvent size={15} />
                                กำหนดรอบ PM
                            </dt>
                            <dd>{device.pmDate}</dd>
                        </div>
                    </dl>

                    <div className="detail-actions">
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
        </section>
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
    onChangeBuilding = () => { },
    onChangeFloor = () => { },
    onChangeStatus = () => { },
    onChangeDepartment = () => { },
    onChangeSearch = () => { },
    onSelectDevice = () => { }
}) {
    const [viewMode, setViewMode] = useState("3d");
    const [showHistory, setShowHistory] = useState(false);

    const safeDevices = Array.isArray(devices) ? devices : [];
    const safeStatusList = Array.isArray(statusList) ? statusList : [];

    const filteredDevices = useMemo(() => {
        const q = String(searchQuery || "").trim().toLowerCase();
        return safeDevices.filter((device) => {
            const matchBuilding = buildingFilter === "all" || device.building === buildingFilter;
            const matchFloor =
                viewMode === "3d" || floorFilter === "all" || device.floor === floorFilter;
            const matchStatus = statusFilter === "all" || device.statusKey === statusFilter;
            const matchDept = departmentFilter === "all" || device.department === departmentFilter;
            const matchSearch =
                !q ||
                String(device.id || "").toLowerCase().includes(q) ||
                String(device.name || "").toLowerCase().includes(q) ||
                String(device.zoneLabel || "").toLowerCase().includes(q);
            return matchBuilding && matchFloor && matchStatus && matchDept && matchSearch;
        });
    }, [safeDevices, buildingFilter, floorFilter, statusFilter, departmentFilter, searchQuery, viewMode]);

    const activeDevice =
        filteredDevices.find((item) => item.id === selectedDeviceId) ||
        filteredDevices[0] ||
        safeDevices.find((item) => item.id === selectedDeviceId) ||
        safeDevices[1] ||
        safeDevices[0] ||
        null;

    const handleSelectAndResetHistory = (id) => {
        onSelectDevice(id);
        setShowHistory(false);
    };

    return (
        <div className="dashboard-content">
            <section className="section-card filter-toolbar">
                <div className="filter-controls">
                    <div className="view-mode-switch" role="group" aria-label="สลับมุมมอง 3D และ 2D">
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === "3d" ? "active" : ""}`}
                            onClick={() => setViewMode("3d")}
                        >
                            <IconBoxModel size={16} />
                            3D
                        </button>
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === "2d" ? "active" : ""}`}
                            onClick={() => setViewMode("2d")}
                        >
                            <IconLayout2 size={16} />
                            2D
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
                        className="filter-select"
                        value={statusFilter}
                        onChange={(e) => onChangeStatus(e.target.value)}
                    >
                        <option value="all">สถานะทั้งหมด</option>
                        {safeStatusList.map((st) => (
                            <option key={st.key} value={st.key}>
                                {st.label}
                            </option>
                        ))}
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
                        onSelectDevice={handleSelectAndResetHistory}
                        buildingName={buildingFilter === "all" ? "ทุกอาคาร" : buildingFilter}
                        floorFilter={floorFilter}
                        onChangeFloorFilter={onChangeFloor}
                        statusList={safeStatusList}
                    />
                ) : (
                    <FloorPlan2DCanvas
                        devices={filteredDevices}
                        selectedDeviceId={activeDevice?.id}
                        onSelectDevice={handleSelectAndResetHistory}
                        buildingName={buildingFilter === "all" ? "ทุกอาคาร" : buildingFilter}
                        floorName={floorFilter === "all" ? "ทุกชั้น" : floorFilter}
                        departmentName={departmentFilter === "all" ? "ทุกหอผู้ป่วย" : departmentFilter}
                        statusList={safeStatusList}
                    />
                )}

                <EquipmentListPanel
                    devices={filteredDevices}
                    selectedDeviceId={activeDevice?.id}
                    onSelectDevice={handleSelectAndResetHistory}
                    statusList={safeStatusList}
                />
            </section>

            <DeviceDetailSection
                device={activeDevice}
                showHistory={showHistory}
                onOpenHistory={() => setShowHistory(true)}
                onCloseHistory={() => setShowHistory(false)}
                statusList={safeStatusList}
            />
        </div>
    );
}
