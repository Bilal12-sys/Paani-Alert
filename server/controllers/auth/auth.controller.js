import bcrypt from "bcrypt";
import { User } from "../../models/users/User.js";
import { signToken } from "../../middlewares/auth/auth.middleware.js";
import { loginSchema, registerSchema, updateProfileSchema } from "../../helper/validation.helper.js";

function isConfiguredAdminEmail(email) {
    const raw = process.env.ADMIN_EMAIL || "";
    const admins = raw
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
    return admins.includes(email);
}

function toPublicUser(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        avatarUrl: user.avatarUrl || "",
    };
}

/**
 * POST /api/auth/register
 * Always creates a citizen account with a hashed password.
 */
export async function register(req, res) {
    const { error, value } = registerSchema.validate(req.body || {}, {
        abortEarly: false,
        stripUnknown: true,
    });

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: error.details[0].message,
        });
    }

    const email = value.email.toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) {
        return res.status(409).json({
            success: false,
            status: 409,
            message: "An account with this email already exists.",
        });
    }

    const role = isConfiguredAdminEmail(email) ? "admin" : "citizen";

    const hashedPassword = await bcrypt.hash(value.password, 10);
    const user = await User.create({
        name: value.name,
        email,
        password: hashedPassword,
        role,
        phone: value.phone || "",
        avatarUrl: value.avatarUrl || "",
    });

    const token = signToken(user);

    return res.status(201).json({
        success: true,
        status: 201,
        message: "Account created successfully.",
        data: { token, user: toPublicUser(user) },
    });
}

/**
 * POST /api/auth/login
 */
export async function login(req, res) {
    const { error, value } = loginSchema.validate(req.body || {}, {
        abortEarly: false,
        stripUnknown: true,
    });

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: error.details[0].message,
        });
    }

    const email = value.email.toLowerCase();
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        return res.status(401).json({
            success: false,
            status: 401,
            message: "Invalid email or password.",
        });
    }

    const matches = await bcrypt.compare(value.password, user.password);
    if (!matches) {
        return res.status(401).json({
            success: false,
            status: 401,
            message: "Invalid email or password.",
        });
    }

    const token = signToken(user);

    return res.status(200).json({
        success: true,
        status: 200,
        message: "Signed in successfully.",
        data: { token, user: toPublicUser(user) },
    });
}

/**
 * GET /api/auth/me
 */
export async function getMe(req, res) {
    return res.status(200).json({
        success: true,
        status: 200,
        data: { user: toPublicUser(req.user) },
    });
}

/**
 * PATCH /api/auth/me
 * Updates only the currently authenticated user's own profile fields.
 */
export async function updateMe(req, res) {
    const { error, value } = updateProfileSchema.validate(req.body || {}, {
        abortEarly: false,
        stripUnknown: true,
    });

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: error.details[0].message,
        });
    }

    const updated = await User.findByIdAndUpdate(
        req.user._id,
        { $set: value },
        { new: true, runValidators: true }
    );

    return res.status(200).json({
        success: true,
        status: 200,
        message: "Profile updated.",
        data: { user: toPublicUser(updated) },
    });
}
