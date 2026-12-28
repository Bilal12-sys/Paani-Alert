import mongoose from "mongoose";

const tankerRequestSchema = new mongoose.Schema(
    {
        requesterName: {
            type: String,
            required: [true, "Requester name is required"],
            trim: true,
        },
        area: {
            type: String,
            required: [true, "Karachi area is required"],
            trim: true,
        },
        address: {
            type: String,
            required: [true, "House/street address is required"],
            trim: true,
        },
        tankerSize: {
            type: String,
            enum: ["1000 gal", "2000 gal", "3000 gal"],
            required: [true, "Tanker size must be 1000 gal, 2000 gal, or 3000 gal"],
        },
        status: {
            type: String,
            enum: ["queued", "dispatched", "delivered"],
            default: "queued",
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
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

tankerRequestSchema.index({ status: 1, createdAt: 1 });

export const TankerRequest = mongoose.model("TankerRequest", tankerRequestSchema);
