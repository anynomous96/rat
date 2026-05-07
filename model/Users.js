const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true }, // Passport requires this
  email: { type: String, unique: true, required: true },
  pass: { type: String },
  // Track IPs and user agents seen for this user
  ipAddresses: { type: [String], default: [] },
  userAgents: { type: [String], default: [] },
  // References to Visitor events for more detailed activity history
  activities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Visitor' }],
  // References to arbitrary user Events (clicks, screenshots)
  events: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  lastSeen: { type: Date },
  // Do not define `password` here. `passport-local-mongoose` will
  // add and manage the password fields (hash & salt) for you.
});

// userSchema.plugin(passportLocalMongoose); // Adds username/password authentication
userSchema.plugin(passportLocalMongoose, { usernameField: 'email' });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
