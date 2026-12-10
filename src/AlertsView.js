import React, { useState } from "react";
import {
  IconBell,
  IconAlertTriangle,
  IconBellRinging,
  IconInfoCircle,
  IconClipboardList,
  IconActivity,
  IconBuilding,
  IconArrowRight,
  IconCircleCheck
} from "@tabler/icons-react";
import "./AlertsView.css";

export default function AlertsView({ onOpenFloorPlan }) {
  const [expandedSection, setExpandedSection] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const notificationItems = [
    {
      id: "notif-1",
      level: "ด่วน",
      tone: "urgent",
      title: "เครื่องถูกใช้ซ้ำโดยไม่ผ่านการตรวจสอบ",
      meta: "MED-104 · อาคาร A ชั้น 2 โซนรับคืนอุปกรณ์",
      detail: "ตรวจพบการนำเครื่องออกจากโซนรับคืนโดยยังไม่ได้ผ่านกระบวนการตรวจสอบและรีเซ็ตของฝ่าย Biomedical Engineering",
      target: {
        deviceId: "MED-104",
        building: "อาคาร A",
        floor: "ชั้น 2",
        searchQuery: "MED-104",
        openDetail: true
      }
    },
    {
      id: "notif-2",
      level: "ควรดู",
      tone: "warning",
      title: "เครื่องใกล้ถึงรอบ PM",
      meta: "MED-203 · อาคาร B ชั้น 1 ห้องผู้ป่วยใน · เตียง 2",
      detail: "ครบกำหนดบำรุงรักษาเชิงป้องกัน (PM) ภายใน 7 วันข้างหน้า (12 ธ.ค. 2569) ควรจัดคิวตรวจสอบล่วงหน้า",
      target: {
        deviceId: "MED-203",
        building: "อาคาร B",
        floor: "ชั้น 1",
        searchQuery: "MED-203",
        openDetail: true
      }
    },
    {
      id: "notif-3",
      level: "แจ้งให้ทราบ",
      tone: "info",
      title: "Tag แบตเตอรี่ต่ำ",
      meta: "MED-104 · อาคาร A ชั้น 2 โซนรับคืนอุปกรณ์ (แบตเตอรี่ 58%)",
      detail: "ระดับแบตเตอรี่ของ Tag ต่ำกว่าเกณฑ์ที่กำหนด ควรเปลี่ยน Tag หรือตรวจสอบสัญญาณระหว่างรอตรวจสอบเครื่อง",
      target: {
        deviceId: "MED-104",
        building: "อาคาร A",
        floor: "ชั้น 2",
        searchQuery: "MED-104",
        openDetail: true
      }
    }
  ];

  const renderAlertIcon = (tone) => {
    switch (tone) {
      case "urgent":
        return <IconAlertTriangle size={16} stroke={2.2} />;
      case "warning":
        return <IconBellRinging size={16} stroke={2.2} />;
      case "info":
      default:
        return <IconInfoCircle size={16} stroke={2.2} />;
    }
  };

  const pmScheduleRows = [
    {
      code: "MED-203",
      building: "อาคาร B",
      floor: "ชั้น 1",
      room: "ห้องผู้ป่วยใน · เตียง 2",
      dueDate: "12 ธ.ค. 2569",
      status: "ถึงกำหนดแล้ว",
      statusTone: "overdue",
      target: { deviceId: "MED-203", building: "อาคาร B", floor: "ชั้น 1", searchQuery: "MED-203", openDetail: true }
    },
    {
      code: "MED-104",
      building: "อาคาร A",
      floor: "ชั้น 2",
      room: "โซนรับคืนอุปกรณ์",
      dueDate: "15 ธ.ค. 2569",
      status: "ใกล้ครบกำหนด",
      statusTone: "upcoming",
      target: { deviceId: "MED-104", building: "อาคาร A", floor: "ชั้น 2", searchQuery: "MED-104", openDetail: true }
    },
    {
      code: "MED-302",
      building: "อาคาร B",
      floor: "ชั้น 2",
      room: "ห้องผู้ป่วยใน · เตียง 1",
      dueDate: "18 ธ.ค. 2569",
      status: "ใกล้ครบกำหนด",
      statusTone: "upcoming",
      target: { deviceId: "MED-302", building: "อาคาร B", floor: "ชั้น 2", searchQuery: "MED-302", openDetail: true }
    },
    {
      code: "MED-303",
      building: "อาคาร B",
      floor: "ชั้น 2",
      room: "จุดตรวจสอบอุปกรณ์",
      dueDate: "25 ม.ค. 2570",
      status: "ตามกำหนด",
      statusTone: "upcoming",
      target: { deviceId: "MED-303", building: "อาคาร B", floor: "ชั้น 2", searchQuery: "MED-303", openDetail: true }
    }
  ];

  const waitingCheckZones = [
    {
      id: "zone-a1",
      title: "โซนรับคืน ชั้น 1 อาคาร A",
      building: "อาคาร A",
      floor: "ชั้น 1",
      count: 1,
      codes: ["MED-004"]
    },
    {
      id: "zone-a2",
      title: "โซนรับคืน ชั้น 2 อาคาร A",
      building: "อาคาร A",
      floor: "ชั้น 2",
      count: 1,
      codes: ["MED-104"]
    },
    {
      id: "zone-b1",
      title: "จุดตรวจสอบ ชั้น 1 อาคาร B",
      building: "อาคาร B",
      floor: "ชั้น 1",
      count: 1,
      codes: ["MED-202"]
    },
    {
      id: "zone-b2",
      title: "จุดตรวจสอบ ชั้น 2 อาคาร B",
      building: "อาคาร B",
      floor: "ชั้น 2",
      count: 1,
      codes: ["MED-303"]
    }
  ];

  const ticketItems = [
    {
      code: "IV-095",
      deviceId: "MED-104",
      building: "อาคาร A",
      floor: "ชั้น 2",
      deviceName: "Infusion Pump · อาคาร A ชั้น 2 · โซนรับคืนอุปกรณ์",
      status: "รับเรื่องแล้ว",
      detail: "ตรวจสอบสถานะเครื่องรอตรวจสอบหลังใช้งานและเปลี่ยน Tag แบตเตอรี่",
      assignee: "คุณณัฐพล",
      date: "10 ธ.ค. 2569",
      time: "10:15 น."
    },
    {
      code: "IV-096",
      deviceId: "MED-203",
      building: "อาคาร B",
      floor: "ชั้น 1",
      deviceName: "Infusion Pump · อาคาร B ชั้น 1 · ห้องผู้ป่วยใน · เตียง 2",
      status: "รับเรื่องแล้ว",
      detail: "วางแผนบำรุงรักษาเชิงป้องกัน (PM) รอบวันที่ 12 ธ.ค. 2569",
      assignee: "คุณกมลชนก",
      date: "10 ธ.ค. 2569",
      time: "11:05 น."
    }
  ];

  const activeTicket = selectedTicket || ticketItems[0];

  const handleOpenOnFloorPlan = (target) => {
    if (!onOpenFloorPlan || !target) return;
    onOpenFloorPlan({
      deviceId: target.deviceId || "",
      building: target.building || "all",
      floor: target.floor || "all",
      status: "all",
      department: "all",
      searchQuery: target.searchQuery || target.deviceId || "",
      openDetail: Boolean(target.openDetail)
    });
  };

  return (
    <div className="dashboard-content alerts-page">
      <div className="alerts-top-grid">
        <section className="section-card alert-panel-card">
          <div className="alert-panel-header">
            <div className="alert-panel-title-group">
              <span className="alert-panel-icon">
                <IconBell size={22} stroke={2} />
              </span>
              <h3>รายการแจ้งเตือน</h3>
            </div>
            <button
              type="button"
              className="alert-view-all-btn"
              onClick={() => setExpandedSection(expandedSection === "notifications" ? null : "notifications")}
            >
              <span>{expandedSection === "notifications" ? "ย่อรายการ" : "ดูทั้งหมด"}</span>
              <IconArrowRight size={16} />
            </button>
          </div>

          <div className="alert-notice-stack">
            {notificationItems.map((item) => (
              <div
                key={item.id}
                className={`alert-notice-row tone-${item.tone} ${item.id === "notif-2" ? "alert-notice-row--pm" : ""}`}
              >
                <span className={`alert-level-badge tone-${item.tone}`}>
                  {renderAlertIcon(item.tone)}
                  <span>{item.level}</span>
                </span>
                <div className="alert-notice-content">
                  <strong>{item.title}</strong>
                  <small>{item.meta}</small>
                  {expandedSection === "notifications" && (
                    <p className="alert-notice-extra">{item.detail}</p>
                  )}
                </div>
                {onOpenFloorPlan && (
                  <button
                    type="button"
                    className="alert-inline-link"
                    onClick={() => handleOpenOnFloorPlan(item.target)}
                  >
                    ดูบนผัง
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="section-card alert-panel-card">
          <div className="alert-panel-header">
            <div className="alert-panel-title-group">
              <span className="alert-panel-icon">
                <IconClipboardList size={22} stroke={2} />
              </span>
              <h3>เครื่องที่ถึงรอบ PM</h3>
            </div>
            <button
              type="button"
              className="alert-view-all-btn"
              onClick={() => setExpandedSection(expandedSection === "pm" ? null : "pm")}
            >
              <span>{expandedSection === "pm" ? "ย่อรายการ" : "ดูทั้งหมด"}</span>
              <IconArrowRight size={16} />
            </button>
          </div>

          <div className="pm-table-wrap">
            <table className="pm-schedule-table">
              <thead>
                <tr>
                  <th>หมายเลขครุภัณฑ์</th>
                  <th>อาคาร</th>
                  <th>ชั้น</th>
                  <th>ห้อง</th>
                  <th>วันที่ครบกำหนด</th>
                  <th>สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {pmScheduleRows.map((row) => (
                  <tr
                    key={row.code}
                    style={{ cursor: onOpenFloorPlan ? "pointer" : "default" }}
                    onClick={() => handleOpenOnFloorPlan(row.target)}
                  >
                    <td className="pm-code-cell">{row.code}</td>
                    <td>{row.building}</td>
                    <td>{row.floor}</td>
                    <td>{row.room}</td>
                    <td>{row.dueDate}</td>
                    <td>
                      <span className={`pm-status-tag tone-${row.statusTone}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="section-card alert-panel-card">
        <div className="alert-panel-header">
          <div className="alert-panel-title-group">
            <span className="alert-panel-icon">
              <IconActivity size={22} stroke={2} />
            </span>
            <h3>เครื่องรอตรวจสอบและกำลังตรวจสอบ</h3>
          </div>
          <button
            type="button"
            className="alert-view-all-btn"
            onClick={() => setExpandedSection(expandedSection === "checking" ? null : "checking")}
          >
            <span>{expandedSection === "checking" ? "ย่อรายการ" : "ดูทั้งหมด"}</span>
            <IconArrowRight size={16} />
          </button>
        </div>

        <div className="waiting-zones-grid">
          {waitingCheckZones.map((zone) => {
            const leftCol = zone.codes.filter((_, idx) => idx % 2 === 0);
            const rightCol = zone.codes.filter((_, idx) => idx % 2 === 1);
            return (
              <div key={zone.id} className="waiting-zone-card">
                <div className="waiting-zone-header">
                  <IconBuilding size={16} stroke={1.9} />
                  <span>{zone.title}</span>
                </div>
                <div className="waiting-zone-count">
                  <strong>{zone.count}</strong>
                  <span>เครื่อง</span>
                </div>
                <div className="waiting-zone-divider" />
                <div className="waiting-zone-codes">
                  <div className="waiting-code-col">
                    {leftCol.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="waiting-code-btn"
                        onClick={() =>
                          handleOpenOnFloorPlan({
                            deviceId: code,
                            building: zone.building,
                            floor: zone.floor,
                            searchQuery: code,
                            openDetail: true
                          })
                        }
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <div className="waiting-code-col">
                    {rightCol.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="waiting-code-btn"
                        onClick={() =>
                          handleOpenOnFloorPlan({
                            deviceId: code,
                            building: zone.building,
                            floor: zone.floor,
                            searchQuery: code,
                            openDetail: true
                          })
                        }
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="alerts-bottom-grid">
        <section className="section-card alert-panel-card">
          <div className="alert-panel-header">
            <div className="alert-panel-title-group">
              <span className="alert-panel-icon">
                <IconCircleCheck size={22} stroke={2} />
              </span>
              <h3>สถานะการรับเรื่อง</h3>
            </div>
            <button
              type="button"
              className="alert-view-all-btn"
              onClick={() =>
                setSelectedTicket(
                  ticketItems[(ticketItems.findIndex((t) => t.code === activeTicket.code) + 1) % ticketItems.length]
                )
              }
            >
              <span>ดูทั้งหมด</span>
              <IconArrowRight size={16} />
            </button>
          </div>

          <div className="ticket-detail-box">
            <div className="ticket-top-row">
              <div>
                <h4 className="ticket-code">{activeTicket.code}</h4>
                <p className="ticket-device-sub">{activeTicket.deviceName}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="ticket-status-pill">{activeTicket.status}</span>
                {onOpenFloorPlan && (
                  <button
                    type="button"
                    className="alert-inline-link"
                    onClick={() =>
                      handleOpenOnFloorPlan({
                        deviceId: activeTicket.deviceId,
                        building: activeTicket.building,
                        floor: activeTicket.floor,
                        searchQuery: activeTicket.deviceId,
                        openDetail: true
                      })
                    }
                  >
                    ดูบนผัง
                  </button>
                )}
              </div>
            </div>

            <dl className="ticket-meta-list">
              <div className="ticket-meta-row">
                <dt>รายละเอียด</dt>
                <dd>{activeTicket.detail}</dd>
              </div>
              <div className="ticket-meta-row">
                <dt>ผู้รับผิดชอบ</dt>
                <dd>{activeTicket.assignee}</dd>
              </div>
              <div className="ticket-meta-row">
                <dt>วันที่รับเรื่อง</dt>
                <dd>{activeTicket.date}</dd>
              </div>
              <div className="ticket-meta-row">
                <dt>เวลารับเรื่อง</dt>
                <dd>{activeTicket.time}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
