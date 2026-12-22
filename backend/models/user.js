const mongoose = require("mongoose");

const pincodeSchema = new mongoose.Schema({
    code: { type: String },
    clientIds: { type: [String] }
})

const districtSchema = new mongoose.Schema({
    districtName: { type: String },
    totalDistCnt: { type: Number, default: 0 },
    pincodes: [pincodeSchema],
})

const stateSchema = new mongoose.Schema({
    stateName: { type: String },
    totalCnt: { type: Number, default: 0 },
    districts: [districtSchema]
})
const productSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "assignProductModel" },
    productName: { type: String },
    permission: {
        update_P: { type: Boolean, default: false },
        delete_P: { type: Boolean, default: false },
        edit_P: { type: Boolean, default: false },
        view_P: { type: Boolean, default: false },
    },
    region: [stateSchema],
})

const UserSchema = new mongoose.Schema({
    roleName: String,
    roleType: { type: String, enum: ["Superadmin", "Admin", "Executive"] },
    name: String,
    mobile: String,
    division: { type: Array },
    email: String,
    assignProduct: { type: Array },
    generateUniqueId: { type: String, unique: true },
    createdBy: { type: String, default: null },
    updatedBy: { type: String, default: null },
    deactivatedBy: { type: String, default: null },
    deactivatedAt: { type: Date, default: null },
    // Flexible global module permissions (zero migration needed when adding new keys)
    permissions: {
        type: Map,
        of: Boolean,
        default: {},
    },
    // Legacy permission flags kept temporarily for backward compatibility
    create_P: { type: Boolean, default: false },
    update_P: { type: Boolean, default: false },
    delete_P: { type: Boolean, default: false },
    edit_P: { type: Boolean, default: false },
    view_P: { type: Boolean, default: false },
    uploadFile_P: { type: Boolean, default: false },
    download_P: { type: Boolean, default: false },
    userID: String,
    password: String,
    // 1 = Active, 0 = Deactive (UTC timestamps handled automatically by Mongoose)
    status: { type: Number, enum: [0, 1], default: 1, index: true },
    isActive: { type: String, enum: ["Active", "Deactive"], default: "Active" },
    refreshToken: String,
}, { timestamps: true });

const userHistorSchema = new mongoose.Schema({
    userHistory: { type: Object },
})

const UserModel = mongoose.model("UserModel", UserSchema);
const userHistorModel = mongoose.model("userHistorModel", userHistorSchema);

module.exports = { UserModel, userHistorModel }; 
