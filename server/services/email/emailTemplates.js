/**
 * Flonix / Paani Alert — Theme-matched responsive HTML email templates.
 * Palette mirrors client/src/styles/tokens.css:
 *   bg: #f4f8f8, surface: #ffffff, ink: #142f36, brand: #1f7a8c,
 *   fixed: #3f9872, progress: #dfa23d, new/danger: #d96467
 */

function escapeHtml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getClientUrl() {
    return (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
}

function pillHtml(label, tone = "teal") {
    const map = {
        teal: { bg: "#e7f3f5", fg: "#1f7a8c", bd: "#cde3e6" },
        green: { bg: "#ecf7f1", fg: "#2f7a5a", bd: "#cbe8d9" },
        amber: { bg: "#fef6e8", fg: "#9f6a16", bd: "#f4dfb6" },
        red: { bg: "#fdf0f0", fg: "#b84448", bd: "#f5d3d4" },
        sky: { bg: "#eef3fd", fg: "#3b6fd4", bd: "#d5e1fa" },
    };
    const c = map[tone] || map.teal;
    return `<span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${c.bg};color:${c.fg};border:1px solid ${c.bd};font-size:12px;font-weight:700;letter-spacing:0.02em;">${escapeHtml(label)}</span>`;
}

function detailRow(label, value) {
    return `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #edf2f2;font-size:13px;color:#76888d;font-weight:600;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #edf2f2;font-size:13.5px;color:#142f36;font-weight:600;text-align:right;vertical-align:top;">${escapeHtml(value)}</td>
      </tr>`;
}

function baseLayout({ preheader, badge, badgeTone = "teal", title, intro, bodyHtml, ctaLabel, ctaPath }) {
    const clientUrl = getClientUrl();
    const ctaHref = ctaPath ? `${clientUrl}${ctaPath}` : clientUrl;

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f8f8;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#142f36;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f8f8;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background:#ffffff;border-radius:18px;border:1px solid #e2eaea;overflow:hidden;box-shadow:0 8px 28px rgba(20,47,54,0.08);">
          <!-- Gradient Header -->
          <tr>
            <td style="padding:24px 28px;background:linear-gradient(135deg,#176473 0%,#1f7a8c 55%,#2f8f71 100%);color:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:20px;font-weight:800;letter-spacing:-0.03em;color:#ffffff;">
                    Flonix <span style="opacity:0.8;font-weight:500;font-size:13px;">· Paani Alert</span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.18);color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                      Karachi Water Watch
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 28px 24px;">
              ${badge ? `<div style="margin-bottom:14px;">${pillHtml(badge, badgeTone)}</div>` : ""}
              <h1 style="margin:0 0 10px;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-0.025em;color:#142f36;">
                ${escapeHtml(title)}
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4e666c;">
                ${escapeHtml(intro)}
              </p>

              ${bodyHtml || ""}

              ${ctaLabel
            ? `<div style="margin-top:24px;text-align:center;">
                    <a href="${escapeHtml(ctaHref)}" style="display:inline-block;padding:12px 26px;border-radius:11px;background:#1f7a8c;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;box-shadow:0 6px 16px rgba(31,122,140,0.28);">
                      ${escapeHtml(ctaLabel)}
                    </a>
                  </div>`
            : ""}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;background:#f7fbfb;border-top:1px solid #edf2f2;text-align:center;font-size:11.5px;line-height:1.55;color:#76888d;">
              <strong style="color:#4e666c;">Flonix · Paani Alert</strong> — Civic Water Response Platform<br />
              This is an automated update for your account. Please do not reply directly to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function reportSubmittedTemplate({ userName, report }) {
    const typeLabel = report.type === "flood" ? "Flooded Street" : "Water Leak";
    const rows = [
        detailRow("Report ID", `#PA-${String(report._id).slice(-4).toUpperCase()}`),
        detailRow("Area", report.area),
        detailRow("Issue Type", typeLabel),
        detailRow("Current Status", "New · Pending Review"),
        detailRow("Urgency Level", `${report.urgencyLevel || "Pending Review"} (${report.urgencyScore || 5}/10)`),
    ].join("");

    const html = baseLayout({
        preheader: `Your water report at ${report.area} has been received.`,
        badge: "Report Filed",
        badgeTone: "sky",
        title: "Your water report is live",
        intro: `Hi ${userName || "Resident"}, thank you for helping Karachi stay safe. Our civic response team has received your report and queued it for review.`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
          ${report.description ? `<p style="margin:16px 0 0;padding:12px 14px;border-left:3px solid #1f7a8c;background:#f4f8f8;border-radius:8px;font-size:13px;line-height:1.5;color:#4e666c;"><strong>Note:</strong> ${escapeHtml(report.description)}</p>` : ""}
        `,
        ctaLabel: "Track on Live Map",
        ctaPath: "/map",
    });

    const text = `Hi ${userName || "Resident"},\n\nYour ${typeLabel} report at ${report.area} has been filed.\nStatus: New (Pending Review)\nUrgency: ${report.urgencyScore || 5}/10\n\nTrack live at ${getClientUrl()}/map`;
    return {
        subject: `[Paani Alert] Report Filed — ${report.area}`,
        html,
        text,
    };
}

export function reportStatusTemplate({ userName, report }) {
    const statusMap = {
        new: {
            badge: "Reopened · Pending",
            tone: "sky",
            title: "Your report has been reopened",
            intro: `Hi ${userName || "Resident"}, your water report at ${report.area} has been moved back to Pending Review so our team can inspect it again.`,
            label: "New · Pending Review",
        },
        in_progress: {
            badge: "In Progress",
            tone: "amber",
            title: "Crew dispatched to your area",
            intro: `Hi ${userName || "Resident"}, good news! Our response team is actively working on your reported issue at ${report.area}.`,
            label: "In Progress",
        },
        fixed: {
            badge: "Fixed & Verified",
            tone: "green",
            title: "Your reported issue has been fixed",
            intro: `Hi ${userName || "Resident"}, the water issue you reported at ${report.area} has been resolved and verified by our admin team. Thank you for making your neighborhood better!`,
            label: "Fixed & Verified",
        },
    };
    const meta = statusMap[report.status] || statusMap.new;
    const rows = [
        detailRow("Report ID", `#PA-${String(report._id).slice(-4).toUpperCase()}`),
        detailRow("Area", report.area),
        detailRow("Issue Type", report.type === "flood" ? "Flooded Street" : "Water Leak"),
        detailRow("Updated Status", meta.label),
    ].join("");

    const html = baseLayout({
        preheader: `${meta.badge}: ${report.area}`,
        badge: meta.badge,
        badgeTone: meta.tone,
        title: meta.title,
        intro: meta.intro,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
        `,
        ctaLabel: "View Report on Map",
        ctaPath: "/map",
    });

    const text = `Hi ${userName || "Resident"},\n\nUpdate on your report at ${report.area}: ${meta.label}.\nView live at ${getClientUrl()}/map`;
    return {
        subject: `[Paani Alert] ${meta.badge} — ${report.area}`,
        html,
        text,
    };
}

export function reportRejectedTemplate({ userName, report }) {
    const rows = [
        detailRow("Report ID", `#PA-${String(report._id).slice(-4).toUpperCase()}`),
        detailRow("Area", report.area),
        detailRow("Issue Type", report.type === "flood" ? "Flooded Street" : "Water Leak"),
        detailRow("Decision", "Rejected & Removed"),
    ].join("");

    const html = baseLayout({
        preheader: `Update: Your report at ${report.area} was rejected.`,
        badge: "Report Rejected",
        badgeTone: "red",
        title: "Your report could not be verified",
        intro: `Hi ${userName || "Resident"}, after reviewing your submission at ${report.area}, our admin team had to reject and remove it from the live map. This can happen due to unclear photos, duplicate reports, or missing details. You're welcome to submit a new report anytime.`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#fdf6f6;border:1px solid #f5d3d4;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
        `,
        ctaLabel: "Submit a New Report",
        ctaPath: "/report",
    });

    const text = `Hi ${userName || "Resident"},\n\nYour report at ${report.area} was reviewed and rejected.\nYou can submit a new report anytime at ${getClientUrl()}/report`;
    return {
        subject: `[Paani Alert] Report Rejected — ${report.area}`,
        html,
        text,
    };
}

export function tankerPlacedTemplate({ userName, tanker, queuePosition }) {
    const rows = [
        detailRow("Queue Position", `#${queuePosition ?? 1}`),
        detailRow("Area", tanker.area),
        detailRow("Address", tanker.address),
        detailRow("Tanker Size", `${Number(tanker.tankerSize).toLocaleString()} gal`),
        detailRow("Status", "Queued · Placed"),
    ].join("");

    const html = baseLayout({
        preheader: `Tanker request confirmed at Queue #${queuePosition ?? 1}.`,
        badge: `Queued #${queuePosition ?? 1}`,
        badgeTone: "teal",
        title: "Water tanker request confirmed",
        intro: `Hi ${userName || tanker.requesterName || "Resident"}, your water tanker request has been placed in the live dispatch queue. We'll notify you as soon as a tanker is dispatched.`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
        `,
        ctaLabel: "Track Live Queue",
        ctaPath: "/queue",
    });

    const text = `Hi ${userName || tanker.requesterName},\n\nYour ${tanker.tankerSize} gal water tanker request for ${tanker.area} is queued at position #${queuePosition ?? 1}.\nTrack live at ${getClientUrl()}/queue`;
    return {
        subject: `[Paani Alert] Tanker Request Placed (#${queuePosition ?? 1}) — ${tanker.area}`,
        html,
        text,
    };
}

export function tankerStatusTemplate({ userName, tanker }) {
    const isDelivered = tanker.status === "delivered";
    const meta = isDelivered
        ? {
            badge: "Tanker Delivered",
            tone: "green",
            title: "Your water tanker has arrived",
            intro: `Hi ${userName || tanker.requesterName || "Resident"}, your ${Number(tanker.tankerSize).toLocaleString()} gal water tanker delivery at ${tanker.area} has been marked delivered.`,
            label: "Delivered",
        }
        : {
            badge: "Tanker Dispatched",
            tone: "amber",
            title: "Your water tanker is on the way",
            intro: `Hi ${userName || tanker.requesterName || "Resident"}, a ${Number(tanker.tankerSize).toLocaleString()} gal water tanker has been dispatched toward ${tanker.area}. Please stay available at the delivery address.`,
            label: "Dispatched · En Route",
        };

    const rows = [
        detailRow("Area", tanker.area),
        detailRow("Address", tanker.address),
        detailRow("Tanker Size", `${Number(tanker.tankerSize).toLocaleString()} gal`),
        detailRow("Status", meta.label),
    ].join("");

    const html = baseLayout({
        preheader: `${meta.badge} — ${tanker.area}`,
        badge: meta.badge,
        badgeTone: meta.tone,
        title: meta.title,
        intro: meta.intro,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
        `,
        ctaLabel: "Open Tanker Queue",
        ctaPath: "/queue",
    });

    const text = `Hi ${userName || tanker.requesterName},\n\nTanker update for ${tanker.area}: ${meta.label}.\nView queue at ${getClientUrl()}/queue`;
    return {
        subject: `[Paani Alert] ${meta.badge} — ${tanker.area}`,
        html,
        text,
    };
}

export function adminNewReportTemplate({ report }) {
    const typeLabel = report.type === "flood" ? "Flooded Street" : "Water Leak";
    const tone = (report.urgencyScore || 5) >= 8 ? "red" : (report.urgencyScore || 5) >= 6 ? "amber" : "teal";
    const rows = [
        detailRow("Reporter", report.reporterName || "Citizen"),
        detailRow("Area", report.area),
        detailRow("Type", typeLabel),
        detailRow("AI Urgency", `${report.urgencyScore || 5}/10 (${report.urgencyLevel || "Pending Review"})`),
    ].join("");

    const html = baseLayout({
        preheader: `New ${typeLabel} reported at ${report.area}`,
        badge: (report.urgencyScore || 5) >= 8 ? "Critical Alert" : "New Report Alert",
        badgeTone: tone,
        title: `New ${typeLabel} in ${report.area}`,
        intro: `A citizen has submitted a new report that requires triage in the Flonix Admin Command Center.`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 16px;">
            ${rows}
          </table>
          ${report.description ? `<p style="margin:14px 0 0;padding:12px 14px;background:#f4f8f8;border-radius:8px;font-size:13px;line-height:1.5;color:#4e666c;">${escapeHtml(report.description)}</p>` : ""}
        `,
        ctaLabel: "Open Admin Dashboard",
        ctaPath: "/dashboard",
    });

    const text = `New ${typeLabel} reported at ${report.area} by ${report.reporterName || "Citizen"}.\nUrgency: ${report.urgencyScore || 5}/10\nOpen dashboard: ${getClientUrl()}/dashboard`;
    return {
        subject: `[Admin Alert] New ${typeLabel} — ${report.area} (${report.urgencyScore || 5}/10)`,
        html,
        text,
    };
}

export function adminMonthlySummaryTemplate({ monthLabel, stats, tankerStats, topAreas = [] }) {
    const total = stats.total || 0;
    const resolutionPct = total > 0 ? Math.round((stats.fixed / total) * 100) : 0;

    const statTile = (label, value, color, bg) => `
      <td width="50%" style="padding:5px;">
        <div style="background:${bg};border:1px solid #e2eaea;border-radius:12px;padding:14px 16px;text-align:left;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#76888d;">${escapeHtml(label)}</div>
          <div style="margin-top:4px;font-size:26px;font-weight:800;letter-spacing:-0.03em;color:${color};">${value}</div>
        </div>
      </td>`;

    const areasHtml = topAreas.length
        ? `<div style="margin-top:18px;">
            <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#76888d;margin-bottom:8px;">Top Reported Areas</div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 14px;">
              ${topAreas.map((a) => detailRow(a.area, `${a.count} ${a.count === 1 ? "report" : "reports"}`)).join("")}
            </table>
          </div>`
        : "";

    const html = baseLayout({
        preheader: `${monthLabel} Report Summary: ${total} total, ${stats.fixed} fixed, ${stats.rejected} rejected.`,
        badge: "Monthly Digest",
        badgeTone: "teal",
        title: `${monthLabel} Water Operations Summary`,
        intro: `Here is your automated Flonix / Paani Alert monthly snapshot covering citizen reports, verification outcomes, and water tanker dispatches.`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-inline:-5px;">
            <tr>
              ${statTile("Total Reports", total, "#142f36", "#f8fbfb")}
              ${statTile("Fixed & Verified", stats.fixed, "#2f7a5a", "#ecf7f1")}
            </tr>
            <tr>
              ${statTile("New / Pending", stats.newCount, "#286a9e", "#eef6fc")}
              ${statTile("In Progress", stats.inProgress, "#9f6a16", "#fef6e8")}
            </tr>
            <tr>
              ${statTile("Rejected", stats.rejected, "#b84448", "#fdf0f0")}
              ${statTile("Resolution Rate", `${resolutionPct}%`, "#1f7a8c", "#e7f3f5")}
            </tr>
          </table>

          <!-- Progress bar -->
          <div style="margin:18px 0 6px;display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#4e666c;">
            <span>Monthly Resolution Progress: ${resolutionPct}% (${stats.fixed} of ${total} fixed)</span>
          </div>
          <div style="width:100%;height:10px;border-radius:999px;background:#e7f0f1;overflow:hidden;">
            <div style="width:${resolutionPct}%;height:100%;background:linear-gradient(90deg,#1f7a8c,#3f9872);border-radius:999px;"></div>
          </div>

          <!-- Tanker Snapshot -->
          <div style="margin-top:18px;">
            <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#76888d;margin-bottom:8px;">Water Tanker Dispatches</div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fbfb;border:1px solid #e2eaea;border-radius:12px;padding:6px 14px;">
              ${detailRow("Total Tanker Requests", tankerStats.total)}
              ${detailRow("Queued", tankerStats.queued)}
              ${detailRow("Dispatched", tankerStats.dispatched)}
              ${detailRow("Delivered", tankerStats.delivered)}
            </table>
          </div>

          ${areasHtml}
        `,
        ctaLabel: "Open Command Center",
        ctaPath: "/dashboard",
    });

    const text = `${monthLabel} Summary — Paani Alert\n\nTotal Reports: ${total}\nNew/Pending: ${stats.newCount}\nIn Progress: ${stats.inProgress}\nFixed: ${stats.fixed}\nRejected: ${stats.rejected}\nResolution Rate: ${resolutionPct}%\n\nTankers — Total: ${tankerStats.total}, Queued: ${tankerStats.queued}, Dispatched: ${tankerStats.dispatched}, Delivered: ${tankerStats.delivered}`;
    return {
        subject: `[Paani Alert] ${monthLabel} Monthly Report Summary (${total} Reports)`,
        html,
        text,
    };
}
