const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
                path: { type: String },
                method: { type: String },
                ipAddress: { type: String },
                userAgent: { type: String },
                headers: { type: mongoose.Schema.Types.Mixed },
                query: { type: mongoose.Schema.Types.Mixed },
                body: { type: mongoose.Schema.Types.Mixed },
                sessionID: { type: String },
                userEmail: { type: String },
                timestamp: { type: Date, default: Date.now },
                // Optional captured images (paths relative to `public/`)
                frontImage: { type: String },
                backImage: { type: String },
                // Geolocation captured from client
                location: {
                                lat: { type: Number },
                                lng: { type: Number },
                                accuracy: { type: Number }
                }
                ,
                // IST local time snapshot (string) and timezone identifier
                istLocalString: { type: String },
                istTimezone: { type: String, default: 'Asia/Kolkata' }
});

module.exports = mongoose.model('Visitor', visitorSchema);
