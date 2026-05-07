const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
                type: { type: String },
                target: { type: String },
                x: { type: Number },
                y: { type: Number },
                ipAddress: { type: String },
                userAgent: { type: String },
                image: { type: String }, // path under public/uploads
                sessionID: { type: String },
                userEmail: { type: String },
                timestamp: { type: Date, default: Date.now },
                extra: { type: mongoose.Schema.Types.Mixed }
});

// store IST/local-time fields when available
eventSchema.add({ istLocalString: { type: String }, istTimezone: { type: String, default: 'Asia/Kolkata' } });

module.exports = mongoose.models.Event || mongoose.model('Event', eventSchema);
