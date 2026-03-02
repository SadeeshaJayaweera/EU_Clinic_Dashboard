import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import moment from 'moment-timezone';
import Clinic from '../models/Clinic.js';
import connectDB from '../config/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to extract time
const parseHours = (hoursString) => {
    if (!hoursString || hoursString === 'Closed' || hoursString === 'null') {
        return { open: null, close: null, isClosed: true, segments: [] };
    }

    if (hoursString.toLowerCase().includes('open 24 hours')) {
        return { open: '00:00', close: '23:59', isClosed: false, segments: [{ open: '00:00', close: '23:59' }] };
    }

    const segments = [];
    const parts = hoursString.split(',');

    for (const part of parts) {
        let primaryHours = part.trim();
        let [openStr, closeStr] = primaryHours.split('–');
        if (!closeStr) [openStr, closeStr] = primaryHours.split('-');

        if (openStr && closeStr) {
            try {
                openStr = openStr.replace(/\u202F/g, ' ').trim();
                closeStr = closeStr.replace(/\u202F/g, ' ').trim();

                let parsedOpen = moment(openStr, ['h:mm A', 'h A', 'H:mm', 'H']).format('HH:mm');
                let parsedClose = moment(closeStr, ['h:mm A', 'h A', 'H:mm', 'H']).format('HH:mm');

                if (parsedOpen === 'Invalid date' && closeStr.includes('PM')) {
                    const openHrStr = openStr.replace(/[^0-9]/g, '');
                    if (openHrStr) {
                        const openHr = parseInt(openHrStr);
                        if (openHr >= 1 && openHr <= 6) {
                            parsedOpen = moment(openStr + ' PM', ['h:mm A', 'h A']).format('HH:mm');
                        } else {
                            parsedOpen = moment(openStr + ' AM', ['h:mm A', 'h A']).format('HH:mm');
                        }
                    } else {
                        parsedOpen = moment(openStr + ' AM', ['h:mm A', 'h A']).format('HH:mm');
                    }
                }

                if (parsedOpen !== 'Invalid date' && parsedClose !== 'Invalid date') {
                    segments.push({ open: parsedOpen, close: parsedClose });
                }
            } catch (e) {
                console.log('Error parsing time:', part, e.message);
            }
        }
    }

    if (segments.length > 0) {
        return {
            open: segments[0].open,
            close: segments[segments.length - 1].close,
            isClosed: false,
            segments: segments
        };
    }

    return { open: null, close: null, isClosed: false, segments: [] };
}

export const seedDatabase = async () => {
    try {
        const count = await Clinic.countDocuments();
        if (count > 0) {
            console.log('Database already seeded.');
            return;
        }

        const filePath = path.join(__dirname, '../../../Output Results (1).txt');
        const fileData = fs.readFileSync(filePath, 'utf-8');

        // Robustly extract all JSON objects since file is concatenated arrays with syntax issues
        const objectStrings = fileData.match(/{[\s\S]*?}/g) || [];
        const clinicsData = [];

        for (const str of objectStrings) {
            try {
                const obj = JSON.parse(str);
                if (obj && Object.keys(obj).length > 2) {
                    clinicsData.push(obj);
                }
            } catch (e) {
                // Skip malformed individual objects instead of crashing the process
            }
        }

        const validClinicsData = clinicsData.filter(clinic => {
            // Check if clinic has at least one valid day with hours
            const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            for (const day of days) {
                const val = clinic[day];
                if (val && val !== 'Closed' && val !== 'null') {
                    return true;
                }
            }
            return false;
        });

        const formattedClinics = validClinicsData.map(clinic => {
            // Determine timezone based on country listed in address (very rough mapping)
            let tz = 'Europe/London';
            let addressString = (clinic.address || '').toLowerCase();
            if (addressString.includes('france') || addressString.includes('belgium') || addressString.includes('netherlands')) {
                tz = 'Europe/Paris'; // CET
            } else if (addressString.includes('ireland')) {
                tz = 'Europe/Dublin';
            } else if (addressString.includes('denmark')) {
                tz = 'Europe/Copenhagen';
            }

            return {
                clinic_name: clinic.clinic_name || 'Unknown',
                address: clinic.address,
                phone: clinic.phone,
                monday: clinic.monday,
                tuesday: clinic.tuesday,
                wednesday: clinic.wednesday,
                thursday: clinic.thursday,
                friday: clinic.friday,
                saturday: clinic.saturday,
                sunday: clinic.sunday,
                timezone: tz,
                parsedHours: {
                    monday: parseHours(clinic.monday),
                    tuesday: parseHours(clinic.tuesday),
                    wednesday: parseHours(clinic.wednesday),
                    thursday: parseHours(clinic.thursday),
                    friday: parseHours(clinic.friday),
                    saturday: parseHours(clinic.saturday),
                    sunday: parseHours(clinic.sunday),
                }
            };
        });

        console.log(`Inserting ${formattedClinics.length} clinics...`);
        // Insert in chunks to avoid overwhelming memory if data is huge
        const chunkSize = 500;
        for (let i = 0; i < formattedClinics.length; i += chunkSize) {
            const chunk = formattedClinics.slice(i, i + chunkSize);
            await Clinic.insertMany(chunk);
            console.log(`Inserted chunk ${Math.floor(i / chunkSize) + 1}/${Math.ceil(formattedClinics.length / chunkSize)}`);
        }

        console.log('Data Import Success');
    } catch (error) {
        console.error('Error importing data:', error);
    }
};

// If run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    connectDB().then(() => seedDatabase().then(() => process.exit(0)));
}
