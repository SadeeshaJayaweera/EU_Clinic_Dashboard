import mongoose from 'mongoose';

const clinicSchema = new mongoose.Schema({
    clinic_name: { type: String, required: true },
    address: { type: String },
    phone: { type: String },
    monday: { type: String },
    tuesday: { type: String },
    wednesday: { type: String },
    thursday: { type: String },
    friday: { type: String },
    saturday: { type: String },
    sunday: { type: String },
    timezone: { type: String, default: 'Europe/London' }, // Default to a standard EU timezone initially unless we have mapping
    parsedHours: {
        monday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        tuesday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        wednesday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        thursday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        friday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        saturday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
        sunday: { open: String, close: String, isClosed: Boolean, segments: [{ open: String, close: String }] },
    }
}, { timestamps: true });

const Clinic = mongoose.model('Clinic', clinicSchema);
export default Clinic;
