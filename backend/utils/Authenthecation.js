const jwt = require("jsonwebtoken")
const dotenv = require("dotenv")
dotenv.config()
const crypto = require("crypto")

const generateAccessToken = (userData) => {
    const permissions =
        userData.permissions instanceof Map
            ? Object.fromEntries(userData.permissions.entries())
            : userData.permissions && typeof userData.permissions === "object"
            ? userData.permissions
            : {};

    return jwt.sign({
        userId: userData.generateUniqueId,
        userName: userData.name,
        roleType: userData.roleType,
        permissions,
        // Backward-compatible legacy permission object
        permission: {
            create_P: Boolean(permissions.createUser ?? userData.create_P),
            uploadFile_P: Boolean(permissions.uploadFile ?? userData.uploadFile_P),
            download_P: Boolean(permissions.download ?? userData.download_P),
            delete_P: Boolean(permissions.deleteUser ?? userData.delete_P),
        },
    },
        process.env.SECRET_ACCESS_TOKEN,
        { expiresIn: "15m" },
    )
}

const generateRefreshToken = () => {
    console.log("crypt", crypto.randomBytes(40).toString("hex"))
    return crypto.randomBytes(64).toString("hex");
}

const verifyAccessToken = (token) => {
    return jwt.verify(token, process.env.SECRET_ACCESS_TOKEN)

}

const decodeToken = async (req, res) => {
    try {
        console.log("user",req.user)
        return res.status(200).json({
            success: true,
            userData: req.user   // middleware already did the job
        });
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}

module.exports = { generateAccessToken, generateRefreshToken, verifyAccessToken, decodeToken }