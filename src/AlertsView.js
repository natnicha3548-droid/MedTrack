import React, { useState } from "react";
import {
  IconBell,
  IconAlertTriangle,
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
      meta: "MED-001 อาคาร A ชั้น 1 ห้อง ICU",
      detail: "ตรวจพบการนำเครื่องออกจากโซนโดยยังไม่ได้ผ่านกระบวนการตรวจสอบและรีเซ็ตของฝ่าย Biomedical Engineering"
    },
    {
      id: "notif-2",
      level: "ควรดู",
      tone: "warning",
      title: "เครื่องใกล้ถึงรอบ PM",
      meta: "MED-002 อาคาร B ชั้น 1 ห้องฉุกเฉิน ED",
      detail: "ครบกำหนดบำรุงรักษาเชิงป้องกัน (PM) ภายใน 7 วันข้างหน้า ควรจัดคิวตรวจสอบล่วงหน้า"
    },
    {
      id: "notif-3",
      level: "แจ้งให้ทราบ",
      tone: "info",
      title: "Tag แบตเตอรี่ต่ำ",
      meta: "MED-005 อาคาร B ชั้น 3 หอผู้ป่วยศัลยกรรม",
      detail: "ระดับแบตเตอรี่ของ Tag ต่ำกว่าเกณฑ์ที่กำหนด ควรเปลี่ยน Tag หรือตรวจสอบสัญญาณ"
    }
  ];

  const pmScheduleRows = [
    { code: "MED-007", building: "B", floor: "3", room: "ศัลยกรรม", dueDate: "29 พ.ย. 2569", status: "ถึงกำหนดแล้ว", statusTone: "overdue" },
    { code: "MED-008", building: "A", floor: "1", room: "อายุรกรรม", dueDate: "2 ธ.ค. 2569", status: "ใกล้ครบกำหนด", statusTone: "upcoming" },
    { code: "MED-009", building: "A", floor: "1", room: "ICU", dueDate: "5 ธ.ค. 2569", status: "ใกล้ครบกำหนด", statusTone: "upcoming" },
    { code: "MED-010", building: "B", floor: "2", room: "อายุรกรรม", dueDate: "8 ธ.ค. 2569", status: "ใกล้ครบกำหนด", statusTone: "upcoming" }
  ];

  const waitingCheckZones = [
    {
      id: "zone-a1",
      title: "จุดรับคืน ชั้น 1 อาคาร A",
      count: 5,
      codes: ["MED-021", "MED-024", "MED-022", "MED-025", "MED-023"]
    },
    {
      id: "zone-a2",
      title: "จุดรับคืน ชั้น 2 อาคาร A",
      count: 3,
      codes: ["MED-031", "MED-032", "MED-033"]
    },
    {
      id: "zone-b1",
      title: "จุดรับคืน ชั้น 1 อาคาร B",
      count: 4,
      codes: ["MED-041", "MED-044", "MED-042", "MED-043"]
    },
    {
      id: "zone-b2",
      title: "จุดรับคืน ชั้น 2 อาคาร B",
      count: 6,
      codes: ["MED-061", "MED-064", "MED-062", "MED-065", "MED-063", "MED-066"]
    }
  ];

  const ticketItems = [
    {
      code: "IV-095",
      deviceName: "เครื่อง Infusion Pump · อาคาร A ชั้น 1",
      status: "รับเรื่องแล้ว",
      detail: "ตรวจสอบสัญญาณ Tag",
      assignee: "คุณณัฐพล",
      date: "29 พ.ย. 2569",
      time: "14:25 น."
    },
    {
      code: "IV-096",
      deviceName: "เครื่อง Infusion Pump · อาคาร B ชั้น 1",
      status: "รับเรื่องแล้ว",
      detail: "ตรวจสอบรอบ PM และแบตเตอรี่",
      assignee: "คุณกมลชนก",
      date: "29 พ.ย. 2569",
      time: "15:10 น."
    }
  ];

  const activeTicket = selectedTicket || ticketItems[0];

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
              <div key={item.id} className={`alert-notice-row tone-${item.tone}`}>
                <span className={`alert-level-badge tone-${item.tone}`}>
                  <IconAlertTriangle size={15} stroke={2.1} />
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
                    onClick={() => onOpenFloorPlan(item.meta.includes("อาคาร B") ? "อาคาร B" : "อาคาร A")}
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
                  <tr key={row.code}>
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
            <h3>เครื่องรอตรวจสอบ</h3>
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
                      <span key={code}>{code}</span>
                    ))}
                  </div>
                  <div className="waiting-code-col">
                    {rightCol.map((code) => (
                      <span key={code}>{code}</span>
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
              <span className="ticket-status-pill">{activeTicket.status}</span>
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

