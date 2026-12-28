import mongoose from "mongoose";

const emailStatsSchema = new mongoose.Schema(
    {
        monthKey: {
            type: String, // Format: "YYYY-MM"
            required: true,
            unique: true,
        },
        rejectedReports: {
            type: Number,
            default: 0,
        },
    },
    { versionKey: false }
);

export const EmailStats = mongoose.model("EmailStats", emailStatsSchema);
