import nodemailer from "nodemailer";
import chalk from "chalk";
import { EmailStats } from "../../models/email/EmailStats.js";
import { Report } from "../../models/reports/Report.js";
import { TankerRequest } from "../../models/tankers/TankerRequest.js";
import { User } from "../../models/users/User.js";
import {
    adminMonthlySummaryTemplate,
    adminNewReportTemplate,
    reportRejectedTemplate,
    reportStatusTemplate,
    reportSubmittedTemplate,
    tankerPlacedTemplate,
    tankerStatusTemplate,
} from "./emailTemplates.js";

let cachedTransporter = null;
let warnedUnconfigured = false;

function getCurrentMonthKey(date = new Date()) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
}

function getTransporter() {
    if (cachedTransporter) return cachedTransporter;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!user || !pass) {
        if (!warnedUnconfigured) {
            warnedUnconfigured = true;
            console.log(
                chalk.yellow("[Email] SMTP_USER / SMTP_PASS not configured in server/.env — email sending skipped safely.")
            );
        }
        return null;
    }

    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    cachedTransporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
    });

    return cachedTransporter;
}

export function isEmailConfigured() {
    return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMailSafe({ to, subject, html, text }) {
    if (!to) return false;
    const transporter = getTransporter();
    if (!transporter) return false;

    const from = process.env.SMTP_FROM || `"Flonix · Paani Alert" <${process.env.SMTP_USER}>`;
    try {
        await transporter.sendMail({ from, to, subject, html, text });
        return true;
    } catch (error) {
        console.error(chalk.red(`[Email] Failed to send "${subject}" to ${to}: ${error.message}`));
        return false;
    }
}

async function resolveAdminRecipients() {
    const list = new Set();
    if (process.env.ADMIN_EMAIL) {
        process.env.ADMIN_EMAIL.split(",").forEach((e) => {
            const clean = e.trim();
            if (clean) list.add(clean);
        });
    }
    try {
        const admins = await User.find({ role: "admin" }).select("email").lean();
        admins.forEach((a) => {
            if (a.email) list.add(a.email);
        });
    } catch {
        // ignore lookup failure
    }
    return [...list];
}

export async function incrementRejectedCount(date = new Date()) {
    const monthKey = getCurrentMonthKey(date);
    try {
        await EmailStats.findOneAndUpdate(
            { monthKey },
            { $inc: { rejectedReports: 1 } },
            { upsert: true, new: true }
        );
    } catch (error) {
        console.error(chalk.red(`[EmailStats] Failed to increment rejected count: ${error.message}`));
    }
}

export function notifyReportSubmitted({ user, report }) {
    if (user?.email) {
        const mail = reportSubmittedTemplate({ userName: user.name, report });
        void sendMailSafe({ to: user.email, ...mail });
    }
    void resolveAdminRecipients().then((admins) => {
        if (!admins.length) return;
        const adminMail = adminNewReportTemplate({ report });
        void sendMailSafe({ to: admins.join(","), ...adminMail });
    });
}

export async function notifyReportStatusChange({ report }) {
    if (!report?.reporterId) return;
    try {
        const user = await User.findById(report.reporterId).select("name email").lean();
        if (!user?.email) return;
        const mail = reportStatusTemplate({ userName: user.name, report });
        void sendMailSafe({ to: user.email, ...mail });
    } catch (error) {
        console.error(chalk.red(`[Email] notifyReportStatusChange error: ${error.message}`));
    }
}

export async function notifyReportRejected({ report }) {
    await incrementRejectedCount(new Date());
    if (!report?.reporterId) return;
    try {
        const user = await User.findById(report.reporterId).select("name email").lean();
        if (!user?.email) return;
        const mail = reportRejectedTemplate({ userName: user.name, report });
        void sendMailSafe({ to: user.email, ...mail });
    } catch (error) {
        console.error(chalk.red(`[Email] notifyReportRejected error: ${error.message}`));
    }
}

export function notifyTankerPlaced({ user, tanker, queuePosition }) {
    if (!user?.email) return;
    const mail = tankerPlacedTemplate({ userName: user.name, tanker, queuePosition });
    void sendMailSafe({ to: user.email, ...mail });
}

export async function notifyTankerStatusChange({ tanker }) {
    if (!tanker?.userId) return;
    try {
        const user = await User.findById(tanker.userId).select("name email").lean();
        if (!user?.email) return;
        const mail = tankerStatusTemplate({ userName: user.name, tanker });
        void sendMailSafe({ to: user.email, ...mail });
    } catch (error) {
        console.error(chalk.red(`[Email] notifyTankerStatusChange error: ${error.message}`));
    }
}

export async function buildMonthlySummaryData({ year, month } = {}) {
    const now = new Date();
    const targetYear = Number(year) || now.getUTCFullYear();
    const targetMonth = Number(month) || now.getUTCMonth() + 1; // 1-12
    const start = new Date(Date.UTC(targetYear, targetMonth - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0));
    const monthKey = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
    const monthLabel = start.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });

    const [reports, tankers, statsDoc] = await Promise.all([
        Report.find({ createdAt: { $gte: start, $lt: end } }).lean(),
        TankerRequest.find({ createdAt: { $gte: start, $lt: end } }).lean(),
        EmailStats.findOne({ monthKey }).lean(),
    ]);

    const newCount = reports.filter((r) => r.status === "new").length;
    const inProgress = reports.filter((r) => r.status === "in_progress").length;
    const fixed = reports.filter((r) => r.status === "fixed").length;
    const rejected = statsDoc?.rejectedReports || 0;

    const areaMap = new Map();
    reports.forEach((r) => {
        const key = r.area || "Unknown";
        areaMap.set(key, (areaMap.get(key) || 0) + 1);
    });
    const topAreas = [...areaMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([area, count]) => ({ area, count }));

    return {
        monthKey,
        monthLabel,
        stats: {
            total: reports.length + rejected,
            activeStored: reports.length,
            newCount,
            inProgress,
            fixed,
            rejected,
        },
        tankerStats: {
            total: tankers.length,
            queued: tankers.filter((t) => t.status === "queued").length,
            dispatched: tankers.filter((t) => t.status === "dispatched").length,
            delivered: tankers.filter((t) => t.status === "delivered").length,
        },
        topAreas,
    };
}

export async function sendMonthlyAdminDigest({ year, month, recipient } = {}) {
    const summary = await buildMonthlySummaryData({ year, month });
    const recipients = recipient ? [recipient] : await resolveAdminRecipients();
    if (!recipients.length) {
        return { sent: false, reason: "No admin email recipients found.", summary };
    }

    const mail = adminMonthlySummaryTemplate(summary);
    const sent = await sendMailSafe({ to: recipients.join(","), ...mail });
    return {
        sent,
        configured: isEmailConfigured(),
        recipients,
        summary,
    };
}
