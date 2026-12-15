import React, { useState } from "react";
import {
  IconHome,
  IconMap,
  IconBell,
  IconAlertTriangle,
  IconCircleCheck,
  IconBed,
  IconHeartRateMonitor,
  IconClock,
  IconClipboardList,
  IconWifiOff,
  IconBuilding,
  IconArrowRight,
  IconActivity,
  IconPackage
} from "@tabler/icons-react";
import bhLogo from "./bangkok-hospital-logo.png";
import infusionPumpImg from "./infusion-pump.jpg";
import FloorPlanPage from "./components/FloorPlanView";
import AlertsView from "./components/AlertsView";
import "./App.css";

// ======================================
// MASTER DATA
// ======================================

const STATUS_LIST = [
  { key: "ready", label: "พร้อมใช้", color: "#009E73", icon: IconCircleCheck },
  { key: "bedside", label: "กำลังใช้งาน (ข้างเตียง)", color: "#0072B2", icon: IconBed },
  { key: "moving", label: "กำลังใช้งาน\n(ระหว่างการเคลื่อนย้าย)", color: "#56B4E9", icon: IconHeartRateMonitor },
  { key: "waiting", label: "รอตรวจสอบ", color: "#CC79A7", icon: IconClock },
  { key: "checking", label: "กำลังตรวจสอบ", color: "#E69F00", icon: IconClipboardList },
  { key: "offline", label: "ไม่พบสัญญาณ", color: "#808080", icon: IconWifiOff }
];

const SUMMARY_DATA = [
  { key: "all", label: "อุปกรณ์ทั้งหมด", value: 200, icon: IconPackage, color: "#002D72" },
  ...STATUS_LIST.map((status) => {
    const counts = {
      ready: 135,
      bedside: 30,
      moving: 19,
      waiting: 8,
      checking: 6,
      offline: 2
    };
    return { ...status, value: counts[status.key] };
  })
];

const ALERT_ITEMS = [
  {
    location: "ห้องฉุกเฉิน · อาคาร A · ชั้น 1",
    description: "ต้องการเครื่องเพิ่ม",
    amount: "2 เครื่อง"
  },
  {
    location: "หอผู้ป่วยศัลยกรรม · อาคาร B · ชั้น 1",
    description: "ต้องการเครื่องเพิ่ม",
    amount: "1 เครื่อง"
  }
];

const BUILDINGS = [
  {
    name: "อาคาร A",
    total: 100,
    departments: [
      { name: "หอผู้ป่วยศัลยกรรม", total: 10, ready: 3, bedside: 2, moving: 1, waiting: 2, checking: 1, offline: 1 },
      { name: "หอผู้ป่วยอายุรกรรม", total: 15, ready: 5, bedside: 2, moving: 3, waiting: 2, checking: 3, offline: 0 },
      { name: "หอผู้ป่วย ICU", total: 20, ready: 5, bedside: 3, moving: 3, waiting: 4, checking: 3, offline: 2 }
    ]
  },
  {
    name: "อาคาร B",
    total: 100,
    departments: [
      { name: "หอผู้ป่วยศัลยกรรม", total: 13, ready: 3, bedside: 2, moving: 1, waiting: 4, checking: 2, offline: 1 },
      { name: "หอผู้ป่วยอายุรกรรม", total: 18, ready: 5, bedside: 2, moving: 3, waiting: 2, checking: 3, offline: 3 },
      { name: "หอผู้ป่วย ICU", total: 25, ready: 5, bedside: 5, moving: 5, waiting: 4, checking: 4, offline: 2 }
    ]
  }
];

const FLOOR_DEVICES = [
  {
    id: "MED-001",
    markerNo: 1,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-882101",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "ชั้นอุปกรณ์",
    statusKey: "ready",
    statusText: "พร้อมใช้",
    mapLabel: "พร้อมใช้",
    x: 24,
    y: 66,
    currentLocation: "อาคาร A ชั้น 1 ห้องอุปกรณ์กลาง ICU",
    zoneDuration: "45 นาที",
    battery: "100%",
    pmDate: "18/12/2569",
    history: [
      { time: "13:35 น.", detail: "ย้ายเข้าพื้นที่พร้อมใช้งาน · หอผู้ป่วย ICU" },
      { time: "11:10 น.", detail: "ตรวจสอบความปลอดภัยและแบตเตอรี่เรียบร้อย" }
    ]
  },
  {
    id: "MED-002",
    markerNo: 2,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-882104",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "เตียง ICU-04",
    statusKey: "bedside",
    statusText: "กำลังใช้งาน (ข้างเตียง)",
    mapLabel: "กำลังใช้ข้างเตียง",
    x: 54,
    y: 34,
    currentLocation: "อาคาร A ชั้น 1 ห้อง ICU (ข้างเตียง 04)",
    zoneDuration: "30 นาที",
    battery: "90%",
    pmDate: "25/11/2569",
    history: [
      { time: "13:50 น.", detail: "เริ่มใช้งานข้างเตียงผู้ป่วย ICU-04" },
      { time: "09:15 น.", detail: "รับเครื่องจากจุดเตรียมอุปกรณ์ ชั้น 1" }
    ]
  },
  {
    id: "MED-003",
    markerNo: 3,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-882109",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "โถงทางเดิน ICU",
    statusKey: "moving",
    statusText: "กำลังใช้งาน (ระหว่างเคลื่อนย้าย)",
    mapLabel: "กำลังใช้เคลื่อนย้าย",
    x: 78,
    y: 38,
    currentLocation: "อาคาร A ชั้น 1 โถงทางเดินหน้าหอผู้ป่วย ICU",
    zoneDuration: "12 นาที",
    battery: "84%",
    pmDate: "05/01/2570",
    history: [
      { time: "14:08 น.", detail: "ตรวจพบการเคลื่อนที่ระหว่างโถงทางเดิน อาคาร A ชั้น 1" },
      { time: "12:40 น.", detail: "ใช้งานต่อเนื่องในโซนผู้ป่วยวิกฤต" }
    ]
  },
  {
    id: "MED-004",
    markerNo: 4,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-882115",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "จุดพักเครื่องตรวจสอบ",
    statusKey: "waiting",
    statusText: "รอตรวจสอบ",
    mapLabel: "รอตรวจสอบ",
    x: 53,
    y: 62,
    currentLocation: "อาคาร A ชั้น 1 จุดพักอุปกรณ์รอตรวจสอบ",
    zoneDuration: "1 ชั่วโมง 15 นาที",
    battery: "72%",
    pmDate: "10/12/2569",
    history: [
      { time: "13:05 น.", detail: "ส่งคืนหลังเสร็จสิ้นการใช้งาน · สถานะ รอตรวจสอบ" },
      { time: "08:30 น.", detail: "ใช้งานประจำหอผู้ป่วย ICU" }
    ]
  },
  {
    id: "MED-005",
    markerNo: 5,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-882122",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "มุมอับสัญญาณโซนใต้",
    statusKey: "offline",
    statusText: "ไม่พบสัญญาณ",
    mapLabel: "ไม่พบสัญญาณ",
    x: 74,
    y: 75,
    currentLocation: "อาคาร A ชั้น 1 บริเวณโซนใต้ (จุดอ่านสัญญาณล่าสุด)",
    zoneDuration: "2 ชั่วโมง 5 นาที",
    battery: "18%",
    pmDate: "20/12/2569",
    history: [
      { time: "12:15 น.", detail: "ขาดการเชื่อมต่อสัญญาณล่าสุดที่โซนใต้ อาคาร A ชั้น 1" },
      { time: "10:00 น.", detail: "ตรวจพบระดับแบตเตอรี่ต่ำกว่า 20%" }
    ]
  },
  {
    id: "MED-101",
    markerNo: 1,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-883010",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 2",
    department: "หอผู้ป่วยศัลยกรรม",
    zoneLabel: "ห้องเตรียมเครื่อง",
    statusKey: "ready",
    statusText: "พร้อมใช้",
    mapLabel: "พร้อมใช้",
    x: 28,
    y: 55,
    currentLocation: "อาคาร A ชั้น 2 ห้องเตรียมเครื่องมือศัลยกรรม",
    zoneDuration: "50 นาที",
    battery: "100%",
    pmDate: "22/12/2569",
    history: [
      { time: "13:30 น.", detail: "พร้อมใช้งานประจำหอผู้ป่วยศัลยกรรม ชั้น 2" }
    ]
  },
  {
    id: "MED-102",
    markerNo: 2,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-883014",
    image: infusionPumpImg,
    building: "อาคาร A",
    floor: "ชั้น 2",
    department: "หอผู้ป่วยอายุรกรรม",
    zoneLabel: "เตียงอายุรกรรม 08",
    statusKey: "bedside",
    statusText: "กำลังใช้งาน (ข้างเตียง)",
    mapLabel: "กำลังใช้ข้างเตียง",
    x: 62,
    y: 42,
    currentLocation: "อาคาร A ชั้น 2 หอผู้ป่วยอายุรกรรม เตียง 08",
    zoneDuration: "40 นาที",
    battery: "88%",
    pmDate: "29/11/2569",
    history: [
      { time: "13:40 น.", detail: "กำลังใช้งานข้างเตียงผู้ป่วยอายุรกรรม 08" }
    ]
  },
  {
    id: "MED-201",
    markerNo: 1,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-884002",
    image: infusionPumpImg,
    building: "อาคาร B",
    floor: "ชั้น 1",
    department: "หอผู้ป่วยศัลยกรรม",
    zoneLabel: "โซนเตรียมอุปกรณ์ B1",
    statusKey: "ready",
    statusText: "พร้อมใช้",
    mapLabel: "พร้อมใช้",
    x: 27,
    y: 62,
    currentLocation: "อาคาร B ชั้น 1 โซนเตรียมอุปกรณ์ศัลยกรรม",
    zoneDuration: "20 นาที",
    battery: "100%",
    pmDate: "15/12/2569",
    history: [
      { time: "14:00 น.", detail: "พร้อมใช้งานที่อาคาร B ชั้น 1" }
    ]
  },
  {
    id: "MED-202",
    markerNo: 2,
    name: "Infusion Pump",
    model: "Alaris GH Plus · SN-884008",
    image: infusionPumpImg,
    building: "อาคาร B",
    floor: "ชั้น 1",
    department: "หอผู้ป่วย ICU",
    zoneLabel: "เตียง B-ICU-02",
    statusKey: "checking",
    statusText: "กำลังตรวจสอบ",
    mapLabel: "กำลังตรวจสอบ",
    x: 64,
    y: 48,
    currentLocation: "อาคาร B ชั้น 1 หอผู้ป่วย ICU โซนตรวจสอบ",
    zoneDuration: "25 นาที",
    battery: "81%",
    pmDate: "12/12/2569",
    history: [
      { time: "13:55 น.", detail: "เจ้าหน้าที่กำลังตรวจสอบความแม่นยำการให้สารน้ำ" }
    ]
  }
];

const SIDEBAR_MENUS = [
  { name: "ภาพรวม", icon: IconHome },
  { name: "แผนผังอาคาร", icon: IconMap },
  { name: "การแจ้งเตือน", icon: IconBell }
];

// ======================================
// SUB-COMPONENTS
// ======================================

function Sidebar({ activeMenu, onSelectMenu }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <img src={bhLogo} alt="Bangkok Hospital Logo" className="brand-logo" />
        </div>
        <div>
          <h1>MedTrack</h1>
          <p>Bangkok Hospital Chiang Mai</p>
        </div>
      </div>

      <nav className="sidebar-menu">
        {SIDEBAR_MENUS.map(({ name, icon: Icon }) => (
          <button
            type="button"
            key={name}
            className={`menu-item ${activeMenu === name ? "active" : ""}`}
            onClick={() => onSelectMenu(name)}
          >
            <Icon size={24} stroke={1.8} />
            <span>{name}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}

function PageHeader({ eyebrow, title, subtitle }) {
  return (
    <header className="page-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </header>
  );
}

function AlertSection() {
  return (
    <section className="urgent-alert">
      <div className="urgent-heading">
        <div className="urgent-icon">
          <IconAlertTriangle size={32} />
        </div>

        <div className="urgent-title">
          <h3>แจ้งเตือนด่วน · อุปกรณ์พร้อมใช้ไม่เพียงพอ</h3>
          <p>มีหอผู้ป่วยที่ต้องการเครื่อง Infusion Pump เพิ่ม</p>
        </div>

        <strong className="urgent-total">{ALERT_ITEMS.length} รายการ</strong>
      </div>

      <div className="urgent-list">
        {ALERT_ITEMS.map((item, index) => (
          <div className="urgent-item" key={index}>
            <div className="urgent-item-info">
              <h4>{item.location}</h4>
              <p>{item.description}</p>
            </div>
            <strong>{item.amount}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function SummarySection({ selectedStatus, onSelectStatus }) {
  return (
    <section className="summary-section">
      <div className="section-heading simple-heading">
        <div className="heading-icon blue">
          <IconActivity size={22} />
        </div>
        <div>
          <h3>สรุปสถานะอุปกรณ์</h3>
          <p>คลิกเพื่อเลือกดูสถานะเครื่องมือแพทย์</p>
        </div>
      </div>

      <div className="summary-grid">
        {SUMMARY_DATA.map(({ key, label, value, icon: Icon, color }) => {
          const active = selectedStatus === key;
          return (
            <button
              type="button"
              key={key}
              className={`summary-card ${active ? "selected" : ""}`}
              style={{
                "--status-color": color,
                "--status-bg": `${color}12`,
                "--status-shadow": `${color}25`
              }}
              onClick={() => onSelectStatus(key)}
              aria-pressed={active}
            >
              <div
                className="summary-icon"
                style={{ color, background: `${color}14` }}
              >
                <Icon size={28} stroke={1.9} />
              </div>

              <div className="summary-info">
                <span className="status-label">
                  {label.split("\n").map((part, idx, arr) => (
                    <React.Fragment key={idx}>
                      {part}
                      {idx < arr.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </span>
                <strong style={{ color }}>
                  {value}
                  <small> / 200</small>
                </strong>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DepartmentCard({ department, selectedStatus }) {
  const filteredStatus = STATUS_LIST.filter(
    (status) => selectedStatus === "all" || status.key === selectedStatus
  );
  const activeStatus = STATUS_LIST.find((status) => status.key === selectedStatus);

  return (
    <article
      className="department-card"
      style={{
        "--status-color": activeStatus?.color || "#002D72",
        "--status-bg": activeStatus ? `${activeStatus.color}10` : "#f8fafc"
      }}
    >
      <div className="department-header">
        <h4>{department.name}</h4>
        <strong>{department.total} เครื่อง</strong>
      </div>

      <div className={`department-status-grid ${selectedStatus !== "all" ? "filtered" : ""}`}>
        {filteredStatus.map(({ key, label, color, icon: Icon }) => {
          const count = department[key];
          const isZero = count === 0;
          return (
            <div
              className={`mini-status ${isZero ? "is-zero" : ""}`}
              key={key}
              style={{ "--item-color": color }}
            >
              <span className="mini-status-icon">
                <Icon size={20} style={{ color }} />
              </span>
              <strong className="mini-status-count" style={{ color }}>{count}</strong>
              <span className="mini-status-label">
                {label.split("\n").map((part, idx, arr) => (
                  <React.Fragment key={idx}>
                    {part}
                    {idx < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function BuildingSection({ building, selectedStatus, onOpenBuildingMap }) {
  return (
    <section className="building-section">
      <div className="building-heading">
        <div className="building-name">
          <div className="building-icon">
            <IconBuilding size={26} />
          </div>
          <h3>{building.name}</h3>
          <span>รวมทั้งหมด {building.total} เครื่อง</span>
        </div>
        {/* ซ่อนปุ่ม/ข้อความ "ดูทั้งหมด" ชั่วคราว */}
        <span
          className="text-button is-disabled"
          aria-disabled="true"
        >
          ดูทั้งหมด
          <IconArrowRight size={17} />
        </span>
      </div>

      <div className="department-grid">
        {building.departments.map((department) => (
          <DepartmentCard
            key={department.name}
            department={department}
            selectedStatus={selectedStatus}
          />
        ))}
      </div>
    </section>
  );
}

// ======================================
// MAIN APP
// ======================================

export default function App() {
  const [activeMenu, setActiveMenu] = useState("ภาพรวม");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Floor plan filter & selection states
  const [buildingFilter, setBuildingFilter] = useState("อาคาร A");
  const [floorFilter, setFloorFilter] = useState("ชั้น 1");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeviceId, setSelectedDeviceId] = useState("MED-002");
  const [floorPlanFocusTarget, setFloorPlanFocusTarget] = useState(null);

  const handleSelectStatus = (status) => {
    setSelectedStatus((current) =>
      current === status && status !== "all" ? "all" : status
    );
  };

  const handleOpenBuildingMap = (buildingName) => {
    setFloorPlanFocusTarget({
      building: buildingName,
      floor: "all",
      status: "all",
      department: "all",
      searchQuery: "",
      deviceId: "",
      openDetail: false
    });
    setActiveMenu("แผนผังอาคาร");
  };

  const handleOpenFloorPlanFromAlert = (target) => {
    if (typeof target === "string") {
      setFloorPlanFocusTarget({
        building: target,
        floor: "all",
        status: "all",
        department: "all",
        searchQuery: "",
        deviceId: "",
        openDetail: false
      });
    } else if (target && typeof target === "object") {
      setFloorPlanFocusTarget({
        deviceId: target.deviceId || "",
        building: target.building || "all",
        floor: target.floor || "all",
        status: target.status || "all",
        department: target.department || "all",
        searchQuery: typeof target.searchQuery === "string" ? target.searchQuery : (target.deviceId || ""),
        openDetail: Boolean(target.openDetail)
      });
    }
    setActiveMenu("แผนผังอาคาร");
  };

  const isFloorPlan = activeMenu === "แผนผังอาคาร";
  const isAlerts = activeMenu === "การแจ้งเตือน";

  const headerEyebrow = isFloorPlan
    ? "FLOOR PLAN / EQUIPMENT"
    : isAlerts
      ? "ALERTS / MAINTENANCE"
      : "DASHBOARD / OVERVIEW";

  const headerTitle = isFloorPlan
    ? "แผนผังและรายการเครื่อง"
    : isAlerts
      ? "การแจ้งเตือน"
      : "ภาพรวมเครื่องมือแพทย์";

  const headerSubtitle = isFloorPlan
    ? "ตรวจสอบตำแหน่งอุปกรณ์บนโมเดลอาคาร 3D และผัง 2D พร้อมรายการครุภัณฑ์และรายละเอียดเครื่อง"
    : isAlerts
      ? "ติดตามรายการแจ้งเตือน เครื่องที่ถึงรอบ PM เครื่องรอตรวจสอบ และสถานะการรับเรื่อง"
      : "ติดตามสถานะและตำแหน่งเครื่องมือแพทย์ภายในโรงพยาบาล";

  return (
    <div className="app">
      <Sidebar activeMenu={activeMenu} onSelectMenu={setActiveMenu} />

      <main className="main-content">
        <PageHeader
          eyebrow={headerEyebrow}
          title={headerTitle}
          subtitle={headerSubtitle}
        />

        {isFloorPlan ? (
          <FloorPlanPage
            devices={FLOOR_DEVICES}
            statusList={STATUS_LIST}
            buildingFilter={buildingFilter}
            floorFilter={floorFilter}
            statusFilter={statusFilter}
            departmentFilter={departmentFilter}
            searchQuery={searchQuery}
            selectedDeviceId={selectedDeviceId}
            focusTarget={floorPlanFocusTarget}
            onClearFocusTarget={() => setFloorPlanFocusTarget(null)}
            onChangeBuilding={setBuildingFilter}
            onChangeFloor={setFloorFilter}
            onChangeStatus={setStatusFilter}
            onChangeDepartment={setDepartmentFilter}
            onChangeSearch={setSearchQuery}
            onSelectDevice={setSelectedDeviceId}
          />
        ) : isAlerts ? (
          <AlertsView onOpenFloorPlan={handleOpenFloorPlanFromAlert} />
        ) : (
          <div className="dashboard-content">
            <AlertSection />

            <SummarySection
              selectedStatus={selectedStatus}
              onSelectStatus={handleSelectStatus}
            />

            {BUILDINGS.map((building) => (
              <BuildingSection
                key={building.name}
                building={building}
                selectedStatus={selectedStatus}
                onOpenBuildingMap={handleOpenBuildingMap}
              />
            ))}
          </div>
        )}

        <footer className="page-footer">
          <div>MedTrack · Medical Equipment Tracking System</div>
          <p className="page-footer-note">หมายเหตุ: ข้อมูลทั้งหมดเป็นข้อมูลสมมุติเพื่อใช้ในการออกแบบระบบเท่านั้น(หากเลือกใช้ RFID จะไม่มีการแจ้งเตือนแบตเตอรี่ Tag ต่ำ โดยตำแหน่งจะอ้างอิงจากจุดอ่านล่าสุด และปรับสถานะให้เหลือ 3 รูปแบบ)</p>
        </footer>
      </main>
    </div>
  );
}
