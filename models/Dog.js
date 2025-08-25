const mongoose = require('mongoose');

const dogSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  gender: {
    type: String,
    required: true
  },
  spayed_neutured: {
    type: Boolean,
    required: true
  },
  description: {
    type: String,
  },
  status: {
    type: String,
    enum: ['available', 'adopted', 'pending'],
    default: 'available',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true
  },
  adoptedBy: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User"
  },
  thankYouMessage: {
    type: String
  }
}, {timestamps: true})

module.exports = mongoose.model("Dog", dogSchema)