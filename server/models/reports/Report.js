import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Report title is required"],
            trim: true,
        },
        type: {
            type: String,
            enum: ["leak", "flood"],
            required: [true, "Issue type must be 'leak' or 'flood'"],
        },
        area: {
            type: String,
            required: [true, "Karachi area is required"],
            trim: true,
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        lat: {
            type: Number,
            default: 24.8607, // Karachi default center
        },
        lng: {
            type: Number,
            default: 67.0011, // Karachi default center
        },
        photoUrl: {
            type: String, // Cloudinary URL or base64 data URI
            default: "",
        },
        status: {
            type: String,
            enum: ["new", "in_progress", "fixed"],
            default: "new",
        },
        urgencyScore: {
            type: Number,
            min: 1,
            max: 10,
            default: 5,
        },
        urgencyLevel: {
            type: String,
            enum: ["Low", "Medium", "High", "Critical", "Pending Review"],
            default: "Pending Review",
        },
        issueDetected: {
            type: String,
            trim: true,
            default: "",
        },
        aiReason: {
            type: String,
            trim: true,
            default: "",
        },
        recommendedAction: {
            type: String,
            trim: true,
            default: "",
        },
        aiSource: {
            type: String,
            enum: ["gemini", "fallback"],
            default: "fallback",
        },
        reporterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        reporterName: {
            type: String,
            trim: true,
            default: "",
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        versionKey: false,
    }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ urgencyScore: -1, createdAt: -1 });

export const Report = mongoose.model("Report", reportSchema);
